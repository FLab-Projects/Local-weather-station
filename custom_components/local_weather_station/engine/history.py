"""Hourly history of the station, climatology and analog search.

Everything here works on plain lists and is meant to run in an executor thread.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, tzinfo
import heapq
import math

from .meteo import sea_level_pressure

HOUR = 3600

# Variables kept in the hourly history.
VARS: tuple[str, ...] = ("temp", "rh", "slp", "wet", "pm1", "pm25", "pm10")

CLIM_WINDOW_DAYS = 30  # half-width of the seasonal window
CLIM_SIGMA_DAYS = 10.0
_CLIM_WEIGHTS = [math.exp(-0.5 * (d / CLIM_SIGMA_DAYS) ** 2) for d in range(CLIM_WINDOW_DAYS + 1)]

ANALOG_COUNT = 25
ANALOG_HORIZON = 72
ANALOG_MAX_DISTANCE = 3.0
ANALOG_MIN_SEPARATION = 12  # hours between two selected analogs (independent events)

# Feature scales: a difference of one scale unit counts as distance 1.
_SCALE_SLP = 8.0
_SCALE_DP3 = 1.5
_SCALE_DP12 = 4.0
_SCALE_RH = 12.0
_SCALE_TEMP = 4.0
_SCALE_DOY = 20.0


def _circ_days(a: int, b: int) -> int:
    diff = abs(a - b)
    return min(diff, 365 - diff)


@dataclass(slots=True)
class ClimPoint:
    """Climatological expectation for one local (day-of-year, hour)."""

    values: dict[str, float | None]

    def get(self, var: str) -> float | None:
        return self.values.get(var)


@dataclass(slots=True)
class AnalogResult:
    count: int
    # Per horizon h (index h-1): weighted mean change / wet frequency, None if too few analogs.
    d_temp: list[float | None]
    d_rh: list[float | None]
    d_slp: list[float | None]
    wet: list[float | None]
    temp_spread_24h: float | None
    timestamps: list[float] = field(default_factory=list)


@dataclass(slots=True)
class NowFeatures:
    temp: float
    rh: float
    slp: float
    dp3: float | None
    dp12: float | None


class History:
    """Contiguous hourly arrays built from Home Assistant long-term statistics."""

    def __init__(self, ts0: int, count: int, tz: tzinfo) -> None:
        self.ts0 = ts0
        self.count = count
        self.tz = tz
        self.data: dict[str, list[float | None]] = {v: [None] * count for v in VARS}
        self.hour: list[int] = [0] * count
        self.doy: list[int] = [0] * count
        self.by_hour: list[list[int]] = [[] for _ in range(24)]
        self.wet_source = "none"
        self._clim_cache: dict[tuple[int, int], ClimPoint] = {}
        self._hour_means: list[dict[str, float | None]] = []

    # ------------------------------------------------------------------ build
    @classmethod
    def build(
        cls,
        raw: dict[str, list[tuple[float, float | None]]],
        tz: tzinfo,
        altitude_m: float,
        pressure_is_sea_level: bool,
    ) -> History:
        """Build from raw hourly series.

        raw keys: temp, rh, pressure (station or sea level), rain_rate (mean mm/h),
        rain_total (cumulative mm), pm1, pm25, pm10. Each value: list of (hour_start_ts, value).
        """
        starts = [int(ts) for series in raw.values() for ts, _ in series]
        if not starts:
            return cls(0, 0, tz)
        ts0 = min(starts) // HOUR * HOUR
        ts_end = max(starts) // HOUR * HOUR
        count = (ts_end - ts0) // HOUR + 1
        hist = cls(ts0, count, tz)

        def fill(target: list[float | None], series) -> None:
            for ts, value in series:
                if value is None or (isinstance(value, float) and math.isnan(value)):
                    continue
                idx = (int(ts) // HOUR * HOUR - ts0) // HOUR
                if 0 <= idx < count:
                    target[idx] = float(value)

        for key, var in (
            ("temp", "temp"),
            ("rh", "rh"),
            ("pm1", "pm1"),
            ("pm25", "pm25"),
            ("pm10", "pm10"),
        ):
            if key in raw:
                fill(hist.data[var], raw[key])

        pressure: list[float | None] = [None] * count
        if "pressure" in raw:
            fill(pressure, raw["pressure"])
        slp = hist.data["slp"]
        temps = hist.data["temp"]
        for i, value in enumerate(pressure):
            if value is None:
                continue
            if pressure_is_sea_level:
                slp[i] = value
            else:
                temp = temps[i] if temps[i] is not None else 10.0
                slp[i] = sea_level_pressure(value, temp, altitude_m)

        wet = hist.data["wet"]
        if raw.get("rain_total"):
            totals: list[float | None] = [None] * count
            fill(totals, raw["rain_total"])
            for i in range(1, count):
                if totals[i] is not None and totals[i - 1] is not None:
                    # Negative steps are meter resets; treat as no rain.
                    wet[i] = 1.0 if (totals[i] - totals[i - 1]) > 0.1 else 0.0
            hist.wet_source = "rain_sensor"
        elif raw.get("rain_rate"):
            rates: list[float | None] = [None] * count
            fill(rates, raw["rain_rate"])
            for i, value in enumerate(rates):
                if value is not None:
                    wet[i] = 1.0 if value > 0.05 else 0.0
            hist.wet_source = "rain_sensor"
        else:
            # Humidity proxy: near-saturated air that is either saturated or under falling pressure.
            rh = hist.data["rh"]
            for i in range(count):
                if rh[i] is None:
                    continue
                d3 = hist.change(slp, i, 3)
                wet[i] = (
                    1.0 if rh[i] >= 97 or (rh[i] >= 93 and d3 is not None and d3 <= -0.3) else 0.0
                )
            hist.wet_source = "humidity_proxy"

        for i in range(count):
            local = datetime.fromtimestamp(ts0 + i * HOUR, tz)
            hist.hour[i] = local.hour
            hist.doy[i] = min(local.timetuple().tm_yday, 365) - 1
            hist.by_hour[local.hour].append(i)
        hist._compute_hour_means()
        return hist

    def _compute_hour_means(self) -> None:
        means: list[dict[str, float | None]] = []
        for hour in range(24):
            row: dict[str, float | None] = {}
            for var in VARS:
                vals = [
                    self.data[var][i] for i in self.by_hour[hour] if self.data[var][i] is not None
                ]
                row[var] = sum(vals) / len(vals) if vals else None
            means.append(row)
        self._hour_means = means

    # ---------------------------------------------------------------- helpers
    @staticmethod
    def change(arr: list[float | None], i: int, hours: int) -> float | None:
        j = i - hours
        if j < 0 or arr[i] is None or arr[j] is None:
            return None
        return arr[i] - arr[j]

    def index_of(self, ts: float) -> int | None:
        idx = (int(ts) // HOUR * HOUR - self.ts0) // HOUR
        return idx if 0 <= idx < self.count else None

    def value_at(self, var: str, ts: float) -> float | None:
        idx = self.index_of(ts)
        return None if idx is None else self.data[var][idx]

    @property
    def days_of_data(self) -> float:
        temps = self.data["temp"]
        return sum(1 for v in temps if v is not None) / 24.0

    def has(self, var: str) -> bool:
        return any(v is not None for v in self.data[var])

    # ----------------------------------------------------------- climatology
    def climatology(self, ts: float) -> ClimPoint:
        """Expected values for the local hour/season of ``ts``.

        A Gaussian-weighted (σ = 10 days) mean over every year of history, using the same
        local hour (neighbouring hours weigh half). With a short history it degrades
        gracefully into "what the last weeks looked like at this hour".
        """
        local = datetime.fromtimestamp(ts, self.tz)
        key = (min(local.timetuple().tm_yday, 365) - 1, local.hour)
        cached = self._clim_cache.get(key)
        if cached is not None:
            return cached
        doy, hour = key
        sums = dict.fromkeys(VARS, 0.0)
        weights = dict.fromkeys(VARS, 0.0)
        data = self.data
        for dh, hour_weight in ((0, 1.0), (-1, 0.5), (1, 0.5)):
            for i in self.by_hour[(hour + dh) % 24]:
                dist = _circ_days(self.doy[i], doy)
                if dist > CLIM_WINDOW_DAYS:
                    continue
                w = hour_weight * _CLIM_WEIGHTS[dist]
                for var in VARS:
                    value = data[var][i]
                    if value is not None:
                        sums[var] += w * value
                        weights[var] += w
        values: dict[str, float | None] = {}
        fallback = self._hour_means[hour] if self._hour_means else {}
        for var in VARS:
            if weights[var] >= 0.5:
                values[var] = sums[var] / weights[var]
            else:
                values[var] = fallback.get(var)
        point = ClimPoint(values)
        self._clim_cache[key] = point
        return point

    # --------------------------------------------------------------- analogs
    def find_analogs(self, now_ts: float, now: NowFeatures) -> AnalogResult | None:
        """Find past situations that looked like now and see what happened next."""
        if self.count < 48:
            return None
        local = datetime.fromtimestamp(now_ts, self.tz)
        now_hour = local.hour
        now_doy = min(local.timetuple().tm_yday, 365) - 1
        slp = self.data["slp"]
        temp = self.data["temp"]
        rh = self.data["rh"]
        newest_allowed = self.count - 7  # need at least a few hours of "future"

        heap: list[tuple[float, int]] = []
        for dh in (0, -1, 1):
            for i in self.by_hour[(now_hour + dh) % 24]:
                if i < 12 or i > newest_allowed:
                    continue
                p, t, h = slp[i], temp[i], rh[i]
                if p is None or t is None or h is None:
                    continue
                dist_days = _circ_days(self.doy[i], now_doy)
                if dist_days > CLIM_WINDOW_DAYS:
                    continue
                d2 = (
                    ((p - now.slp) / _SCALE_SLP) ** 2
                    + ((h - now.rh) / _SCALE_RH) ** 2
                    + ((t - now.temp) / _SCALE_TEMP) ** 2
                    + (dist_days / _SCALE_DOY) ** 2
                    + (0.5 * dh) ** 2
                )
                if now.dp3 is not None:
                    c3 = self.change(slp, i, 3)
                    if c3 is None:
                        continue
                    d2 += ((c3 - now.dp3) / _SCALE_DP3) ** 2
                if now.dp12 is not None:
                    c12 = self.change(slp, i, 12)
                    if c12 is not None:
                        d2 += ((c12 - now.dp12) / _SCALE_DP12) ** 2
                if d2 <= ANALOG_MAX_DISTANCE**2:
                    heap.append((d2, i))
        if not heap:
            return None

        chosen: list[tuple[float, int]] = []
        for d2, i in heapq.nsmallest(ANALOG_COUNT * 8, heap):
            if all(abs(i - j) >= ANALOG_MIN_SEPARATION for _, j in chosen):
                chosen.append((d2, i))
                if len(chosen) >= ANALOG_COUNT:
                    break

        weights = [(1.0 / (0.3 + math.sqrt(d2)), i) for d2, i in chosen]
        d_temp: list[float | None] = []
        d_rh: list[float | None] = []
        d_slp: list[float | None] = []
        wet_freq: list[float | None] = []
        wet = self.data["wet"]
        spread24 = None
        for h in range(1, ANALOG_HORIZON + 1):
            acc = {"t": [0.0, 0.0, 0], "r": [0.0, 0.0, 0], "p": [0.0, 0.0, 0], "w": [0.0, 0.0, 0]}
            samples_t: list[tuple[float, float]] = []
            for w, i in weights:
                j = i + h
                if j >= self.count:
                    continue
                for key, arr in (("t", temp), ("r", rh), ("p", slp)):
                    if arr[j] is not None and arr[i] is not None:
                        delta = arr[j] - arr[i]
                        acc[key][0] += w * delta
                        acc[key][1] += w
                        acc[key][2] += 1
                        if key == "t" and h == 24:
                            samples_t.append((w, delta))
                if wet[j] is not None:
                    acc["w"][0] += w * wet[j]
                    acc["w"][1] += w
                    acc["w"][2] += 1
            for key, out in (("t", d_temp), ("r", d_rh), ("p", d_slp), ("w", wet_freq)):
                total, wsum, n = acc[key]
                out.append(total / wsum if n >= 5 and wsum > 0 else None)
            if h == 24 and len(samples_t) >= 5:
                wsum = sum(w for w, _ in samples_t)
                mean = sum(w * d for w, d in samples_t) / wsum
                spread24 = math.sqrt(sum(w * (d - mean) ** 2 for w, d in samples_t) / wsum)

        return AnalogResult(
            count=len(chosen),
            d_temp=d_temp,
            d_rh=d_rh,
            d_slp=d_slp,
            wet=wet_freq,
            temp_spread_24h=spread24,
            timestamps=[self.ts0 + i * HOUR for _, i in chosen],
        )
