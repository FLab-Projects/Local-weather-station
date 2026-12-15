"""Turns the current observation and the station history into a 7-day forecast.

Layers, from short to long range:
  * 0–24 h  — Zambretti barometric forecast for precipitation, pressure tendency extrapolation;
  * 0–72 h  — analog ensemble: what followed similar situations in this station's past;
  * 0–168 h — persistence of the current anomaly, relaxing towards the station's own
              climatology for that date and hour.
Finally the learned per-lead-time bias (self-verification) is removed.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
import math

from .history import HOUR, AnalogResult, History, NowFeatures
from .meteo import apparent_temperature, dew_point
from .zambretti import ZambrettiResult

HORIZON_HOURS = 168
PM_HORIZON_HOURS = 48

TAU_TEMP_DAILY = 60.0  # h, decay of the daily-mean temperature anomaly
TAU_TEMP_INSTANT = 6.0  # h, decay of the part of the anomaly that is just "this hour"
TAU_RH = 18.0
TAU_SLP = 36.0
TAU_TREND = 6.0  # h, how long the current pressure tendency is extrapolated
TAU_PM = 12.0

DEFAULT_WET_CLIMATE = 0.2


@dataclass(slots=True)
class NowState:
    temp: float
    rh: float
    slp: float
    dp3: float | None = None
    dp12: float | None = None
    temp_daily_mean: float | None = None
    wind_speed: float | None = None
    wind_bearing: float | None = None
    raining: bool | None = None
    pm1: float | None = None
    pm25: float | None = None
    pm10: float | None = None


@dataclass(slots=True)
class HourForecast:
    ts: float
    lead: int
    temp: float
    rh: float
    slp: float
    dew_point: float
    apparent: float
    p_wet: float
    condition: str
    confidence: int
    pm1: float | None = None
    pm25: float | None = None
    pm10: float | None = None
    raw: dict[str, float] = field(default_factory=dict)


@dataclass(slots=True)
class DayForecast:
    day: date
    ts: float  # local midnight as UTC timestamp
    temp_max: float
    temp_min: float
    rh: float
    slp: float
    p_wet: float
    condition: str
    confidence: int


@dataclass(slots=True)
class ForecastResult:
    issued: float
    hourly: list[HourForecast]
    daily: list[DayForecast]
    current_condition: str
    p_wet_12h: float
    confidence_24h: int
    analogs: int
    analog_spread_24h: float | None
    history_days: float
    wet_source: str


def precip_condition(temp: float, p_wet: float, stormy: bool) -> str:
    if temp <= 0.5:
        return "snowy"
    if temp < 2.5:
        return "snowy-rainy"
    if stormy and temp >= 10:
        return "lightning-rainy"
    if p_wet >= 0.85:
        return "pouring"
    return "rainy"


def condition_for(
    temp: float, rh: float, slp: float, p_wet: float, is_day: bool, stormy: bool = False
) -> str:
    """Map forecast quantities to a Home Assistant weather condition."""
    if p_wet >= 0.5:
        return precip_condition(temp, p_wet, stormy)
    if rh >= 97 and temp - dew_point(temp, rh) <= 1.0:
        return "fog"
    if p_wet >= 0.3 or rh >= 90:
        return "cloudy"
    if p_wet >= 0.15 or rh >= 80 or slp < 1012:
        return "partlycloudy"
    return "sunny" if is_day else "clear-night"


def _at_lead(values: list[float | None] | None, lead: int) -> float | None:
    """Analog-ensemble value for a lead time (1-based), None beyond the analog horizon."""
    if not values or lead > len(values):
        return None
    return values[lead - 1]


def _clamp(value: float, low: float, high: float) -> float:
    return min(high, max(low, value))


class Forecaster:
    """Stateless forecast builder (safe to run in an executor)."""

    def __init__(self, history: History | None) -> None:
        self.history = history if history is not None and history.count else None

    # ------------------------------------------------------------ utilities
    def _clim(self, ts: float, var: str, fallback: float | None) -> float | None:
        if self.history is None:
            return fallback
        value = self.history.climatology(ts).get(var)
        return fallback if value is None else value

    def _daily_temp_anomaly(self, now_ts: float, state: NowState, tz) -> float:
        """Anomaly of the day as a whole (less noisy than the instant one)."""
        inst = state.temp - self._clim(now_ts, "temp", state.temp)
        hist = self.history
        if hist is None:
            return inst
        if state.temp_daily_mean is not None:
            local = datetime.fromtimestamp(now_ts, tz)
            midnight = local.replace(hour=0, minute=0, second=0, microsecond=0)
            clim = [
                self._clim((midnight + timedelta(hours=k)).timestamp(), "temp", None)
                for k in range(24)
            ]
            clim = [c for c in clim if c is not None]
            if clim:
                return state.temp_daily_mean - sum(clim) / len(clim)
        anomalies = []
        last = hist.count - 1
        for i in range(max(0, last - 23), last + 1):
            value = hist.data["temp"][i]
            if value is None:
                continue
            ts = hist.ts0 + i * HOUR
            if now_ts - ts > 30 * HOUR:
                continue
            clim_value = self._clim(ts, "temp", None)
            if clim_value is not None:
                anomalies.append(value - clim_value)
        if len(anomalies) >= 6:
            return sum(anomalies) / len(anomalies)
        return inst

    # ----------------------------------------------------------------- main
    def run(
        self,
        state: NowState,
        now_ts: float,
        tz,
        zambretti: ZambrettiResult,
        is_daytime: Callable[[float], bool],
        bias: Callable[[str, int], float] | None = None,
        analogs: AnalogResult | None = None,
    ) -> ForecastResult:
        hist = self.history
        if analogs is None and hist is not None:
            analogs = hist.find_analogs(
                now_ts, NowFeatures(state.temp, state.rh, state.slp, state.dp3, state.dp12)
            )
        n_analogs = analogs.count if analogs else 0
        history_days = hist.days_of_data if hist else 0.0

        c_temp_now = self._clim(now_ts, "temp", state.temp)
        c_rh_now = self._clim(now_ts, "rh", state.rh)
        c_slp_now = self._clim(now_ts, "slp", state.slp)
        a_inst = state.temp - c_temp_now
        a_day = self._daily_temp_anomaly(now_ts, state, tz)
        a_rh = state.rh - c_rh_now
        a_slp = state.slp - c_slp_now
        rate = (state.dp3 / 3.0) if state.dp3 is not None else 0.0
        rate = _clamp(rate, -2.0, 2.0)

        w0 = min(0.7, n_analogs / 35.0) if analogs else 0.0
        quality = min(1.0, n_analogs / 20.0) * min(1.0, history_days / 180.0)
        conf_scale = 24.0 + 36.0 * quality

        pm_now = {"pm1": state.pm1, "pm25": state.pm25, "pm10": state.pm10}
        pm_clim_now = {k: self._clim(now_ts, k, None) for k in pm_now}

        base_ts = int(now_ts) // HOUR * HOUR
        hourly: list[HourForecast] = []
        for lead in range(1, HORIZON_HOURS + 1):
            ts = base_ts + lead * HOUR
            w = w0 if lead <= 12 else w0 * max(0.0, 1.0 - (lead - 12) / 60.0)

            # Temperature
            temp = self._clim(ts, "temp", state.temp) + (
                a_day * math.exp(-lead / TAU_TEMP_DAILY)
                + (a_inst - a_day) * math.exp(-lead / TAU_TEMP_INSTANT)
            )
            d_t = _at_lead(analogs.d_temp if analogs else None, lead)
            if d_t is not None and w > 0:
                temp = w * (state.temp + d_t) + (1 - w) * temp

            # Humidity
            rh = self._clim(ts, "rh", state.rh) + a_rh * math.exp(-lead / TAU_RH)
            d_r = _at_lead(analogs.d_rh if analogs else None, lead)
            if d_r is not None and w > 0:
                rh = w * (state.rh + d_r) + (1 - w) * rh

            # Pressure
            slp = (
                self._clim(ts, "slp", state.slp)
                + a_slp * math.exp(-lead / TAU_SLP)
                + rate * TAU_TREND * (1 - math.exp(-lead / TAU_TREND))
            )
            d_p = _at_lead(analogs.d_slp if analogs else None, lead)
            if d_p is not None and w > 0:
                slp = w * (state.slp + d_p) + (1 - w) * slp

            # Precipitation chance
            wet_clim = self._clim(ts, "wet", DEFAULT_WET_CLIMATE)
            p_base = wet_clim
            an_wet = _at_lead(analogs.wet if analogs else None, lead)
            if an_wet is not None and w > 0:
                ww = min(0.85, w * 1.2)
                p_base = ww * an_wet + (1 - ww) * wet_clim
            if lead <= 6:
                wz = 0.6
            elif lead < 24:
                wz = 0.6 * (24 - lead) / 18.0
            else:
                wz = 0.0
            p_wet = _clamp(wz * zambretti.precip_chance + (1 - wz) * p_base, 0.0, 1.0)

            raw = {"temp": temp, "rh": _clamp(rh, 1.0, 100.0), "slp": slp}
            if bias is not None:
                temp -= bias("temp", lead)
                rh -= bias("rh", lead)
                slp -= bias("slp", lead)
            rh = _clamp(rh, 1.0, 100.0)

            stormy = zambretti.stormy and lead <= 12
            condition = condition_for(temp, rh, slp, p_wet, is_daytime(ts), stormy)
            confidence = round(max(5.0, 95.0 * math.exp(-lead / conf_scale)))

            pm_values: dict[str, float | None] = {}
            for key, now_value in pm_now.items():
                if now_value is None or lead > PM_HORIZON_HOURS:
                    pm_values[key] = None
                    continue
                c_now = pm_clim_now[key]
                c_then = self._clim(ts, key, None)
                if c_now is None or c_then is None:
                    pm_values[key] = round(now_value, 1)
                else:
                    value = c_then + (now_value - c_now) * math.exp(-lead / TAU_PM)
                    pm_values[key] = round(max(0.0, value), 1)

            hourly.append(
                HourForecast(
                    ts=ts,
                    lead=lead,
                    temp=round(temp, 1),
                    rh=round(rh),
                    slp=round(slp, 1),
                    dew_point=round(dew_point(temp, rh), 1),
                    apparent=round(apparent_temperature(temp, rh), 1),
                    p_wet=round(p_wet, 2),
                    condition=condition,
                    confidence=confidence,
                    pm1=pm_values["pm1"],
                    pm25=pm_values["pm25"],
                    pm10=pm_values["pm10"],
                    raw=raw,
                )
            )

        p_wet_12h = max(h.p_wet for h in hourly[:12])
        return ForecastResult(
            issued=now_ts,
            hourly=hourly,
            daily=self._daily(hourly, state, now_ts, tz, is_daytime),
            current_condition=self.current_condition(state, zambretti, is_daytime(now_ts)),
            p_wet_12h=p_wet_12h,
            confidence_24h=hourly[23].confidence,
            analogs=n_analogs,
            analog_spread_24h=analogs.temp_spread_24h if analogs else None,
            history_days=round(history_days, 1),
            wet_source=hist.wet_source if hist else "none",
        )

    # ----------------------------------------------------------- current sky
    @staticmethod
    def current_condition(state: NowState, zambretti: ZambrettiResult, is_day: bool) -> str:
        humidity_factor = _clamp((state.rh - 60.0) / 35.0, 0.0, 1.0)
        p_now = zambretti.precip_chance * (0.5 + 0.5 * humidity_factor)
        if state.raining:
            p_now = max(p_now, 0.9)
        elif state.raining is False:
            p_now = min(p_now, 0.45)
        return condition_for(state.temp, state.rh, state.slp, p_now, is_day, zambretti.stormy)

    # ----------------------------------------------------------------- daily
    def _daily(
        self,
        hourly: list[HourForecast],
        state: NowState,
        now_ts: float,
        tz,
        is_daytime: Callable[[float], bool],
    ) -> list[DayForecast]:
        groups: dict[date, list[HourForecast]] = {}
        for hour in hourly:
            groups.setdefault(datetime.fromtimestamp(hour.ts, tz).date(), []).append(hour)

        today = datetime.fromtimestamp(now_ts, tz).date()
        observed_today = [state.temp]
        hist = self.history
        if hist is not None:
            for i in range(max(0, hist.count - 30), hist.count):
                ts = hist.ts0 + i * HOUR
                value = hist.data["temp"][i]
                if value is not None and datetime.fromtimestamp(ts, tz).date() == today:
                    observed_today.append(value)

        days: list[DayForecast] = []
        for day, hours in groups.items():
            if len(days) >= 7:
                break
            temps = [h.temp for h in hours]
            if day == today:
                temps += observed_today
            day_hours = [h for h in hours if is_daytime(h.ts)] or hours
            p_max = max(h.p_wet for h in hours)
            p_day = sum(h.p_wet for h in day_hours) / len(day_hours)
            rh_day = sum(h.rh for h in day_hours) / len(day_hours)
            stormy = any(h.condition == "lightning-rainy" for h in hours)
            if p_max >= 0.55:
                wet_hours = [h for h in hours if h.p_wet >= 0.5] or hours
                wet_temp = sum(h.temp for h in wet_hours) / len(wet_hours)
                condition = precip_condition(wet_temp, p_max, stormy)
            elif p_day >= 0.3 or rh_day >= 90:
                condition = "cloudy"
            elif p_day >= 0.15 or rh_day >= 80:
                condition = "partlycloudy"
            else:
                condition = "sunny"
            midnight = datetime(day.year, day.month, day.day, tzinfo=tz)
            days.append(
                DayForecast(
                    day=day,
                    ts=midnight.timestamp(),
                    temp_max=round(max(temps), 1),
                    temp_min=round(min(temps), 1),
                    rh=round(sum(h.rh for h in hours) / len(hours)),
                    slp=round(sum(h.slp for h in hours) / len(hours), 1),
                    p_wet=round(p_max, 2),
                    condition=condition,
                    confidence=round(sum(h.confidence for h in hours) / len(hours)),
                )
            )
        return days
