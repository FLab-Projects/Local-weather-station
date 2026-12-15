"""Data coordinator: reads the station, keeps the model fresh and builds the forecast."""

from __future__ import annotations

from collections import deque
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from functools import partial
import logging
import time
from typing import Any

from homeassistant.components.recorder import get_instance
from homeassistant.components.recorder.history import state_changes_during_period
from homeassistant.components.recorder.statistics import statistics_during_period
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import (
    ATTR_UNIT_OF_MEASUREMENT,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
    SUN_EVENT_SUNRISE,
    SUN_EVENT_SUNSET,
    UnitOfLength,
    UnitOfPressure,
    UnitOfSpeed,
    UnitOfTemperature,
    UnitOfVolumetricFlux,
)
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    State,
    callback,
)
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.storage import Store
from homeassistant.helpers.sun import get_astral_event_date, is_up
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import (
    DistanceConverter,
    PressureConverter,
    SpeedConverter,
    TemperatureConverter,
)

from .const import (
    CONF_ALTITUDE,
    CONF_HISTORY_DAYS,
    CONF_HUMIDITY,
    CONF_PM1,
    CONF_PM10,
    CONF_PM25,
    CONF_PRECIPITATION,
    CONF_PRESSURE,
    CONF_PRESSURE_IS_SEA_LEVEL,
    CONF_SELF_CORRECTION,
    CONF_TEMPERATURE,
    CONF_TEMPERATURE_DAILY_MEAN,
    CONF_WIND_BEARING,
    CONF_WIND_SPEED,
    DEFAULT_HISTORY_DAYS,
    DOCS_URL,
    DOMAIN,
    FORECAST_INTERVAL,
    MODEL_REBUILD_INTERVAL,
    PRESSURE_BUFFER_HOURS,
    SOURCE_KEYS,
    STORAGE_VERSION,
    UPDATE_INTERVAL,
)
from .engine.aqi import eu_level, us_aqi
from .engine.forecaster import Forecaster, ForecastResult, NowState
from .engine.history import History
from .engine.learner import LEARN_VARS, VERIFY_HORIZONS, Learner
from .engine.meteo import (
    absolute_humidity,
    apparent_temperature,
    dew_point,
    linear_slope_per_hour,
    pressure_trend,
    sea_level_pressure,
)
from .engine.zambretti import ZambrettiResult, zambretti

_LOGGER = logging.getLogger(__name__)

DETAIL_HOURS = 48  # recent observations shown by the sidebar app

type LWSConfigEntry = ConfigEntry[LWSCoordinator]

_CARDINALS = {
    name: idx * 22.5
    for idx, name in enumerate(
        (
            "N",
            "NNE",
            "NE",
            "ENE",
            "E",
            "ESE",
            "SE",
            "SSE",
            "S",
            "SSW",
            "SW",
            "WSW",
            "W",
            "WNW",
            "NW",
            "NNW",
        )
    )
}
_CARDINALS_RU = {
    "С": 0,
    "ССВ": 22.5,
    "СВ": 45,
    "ВСВ": 67.5,
    "В": 90,
    "ВЮВ": 112.5,
    "ЮВ": 135,
    "ЮЮВ": 157.5,
    "Ю": 180,
    "ЮЮЗ": 202.5,
    "ЮЗ": 225,
    "ЗЮЗ": 247.5,
    "З": 270,
    "ЗСЗ": 292.5,
    "СЗ": 315,
    "ССЗ": 337.5,
}


@dataclass(slots=True)
class LWSData:
    """Everything the entities show."""

    temperature: float | None = None
    humidity: float | None = None
    station_pressure: float | None = None
    sea_level_pressure: float | None = None
    temperature_daily_mean: float | None = None
    dew_point: float | None = None
    apparent_temperature: float | None = None
    absolute_humidity: float | None = None
    pressure_change_3h: float | None = None
    pressure_trend: str | None = None
    wind_speed: float | None = None
    wind_bearing: float | None = None
    raining: bool | None = None
    pm1: float | None = None
    pm25: float | None = None
    pm10: float | None = None
    aqi_eu: str | None = None
    aqi_us: int | None = None
    aqi_us_pollutant: str | None = None
    zambretti: ZambrettiResult | None = None
    condition: str | None = None
    forecast: ForecastResult | None = None
    model_status: str = "building"
    history_days: float = 0.0
    errors_24h: dict[str, float | None] | None = None
    verified_24h: int = 0


class LWSCoordinator(DataUpdateCoordinator[LWSData]):
    """Coordinates one station."""

    config_entry: LWSConfigEntry

    def __init__(self, hass: HomeAssistant, entry: LWSConfigEntry) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=f"{DOMAIN} {entry.title}",
            update_interval=UPDATE_INTERVAL,
            always_update=True,
        )
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, f"{DOMAIN}.{entry.entry_id}"
        )
        self.learner = Learner()
        self.history: History | None = None
        self._history_built: float | None = None
        self._rebuild_requested = False
        self._model_status = "building"
        self._pressure_samples: deque[tuple[float, float]] = deque(maxlen=4000)
        self._rain_samples: deque[tuple[float, float]] = deque(maxlen=500)
        self._forecast: ForecastResult | None = None
        self._forecast_time: float = 0.0
        self._last_issue_hour: int | None = None
        self._last_verified_hour: int | None = None
        self._force_forecast = False
        self._unsubs: list[CALLBACK_TYPE] = []
        self._sources_snapshot = self._sources()

    # ---------------------------------------------------------------- config
    @property
    def config(self) -> dict[str, Any]:
        return {**self.config_entry.data, **self.config_entry.options}

    def _sources(self) -> dict[str, str]:
        cfg = self.config
        return {key: cfg[key] for key in SOURCE_KEYS if cfg.get(key)}

    def sources_changed(self) -> bool:
        return self._sources() != self._sources_snapshot

    def has_source(self, key: str) -> bool:
        return key in self._sources_snapshot

    @property
    def altitude(self) -> float:
        value = self.config.get(CONF_ALTITUDE)
        return float(value if value is not None else self.hass.config.elevation or 0)

    @property
    def pressure_is_sea_level(self) -> bool:
        return bool(self.config.get(CONF_PRESSURE_IS_SEA_LEVEL, False))

    @property
    def history_days(self) -> int:
        return int(self.config.get(CONF_HISTORY_DAYS, DEFAULT_HISTORY_DAYS))

    @property
    def self_correction(self) -> bool:
        return bool(self.config.get(CONF_SELF_CORRECTION, True))

    async def async_set_option(self, key: str, value: Any) -> None:
        """Persist a setting changed from a number/switch entity."""
        self.hass.config_entries.async_update_entry(
            self.config_entry, options={**self.config_entry.options, key: value}
        )

    async def async_apply_settings(self) -> None:
        """Settings changed without touching sources: rebuild and recompute."""
        self._rebuild_requested = True
        self._force_forecast = True
        await self.async_request_refresh()

    async def async_rebuild_model(self) -> None:
        self._rebuild_requested = True
        self._force_forecast = True
        await self.async_refresh()

    async def async_reset_learning(self) -> None:
        self.learner.reset()
        self._last_issue_hour = None
        self._force_forecast = True
        await self._store.async_save(self._data_to_store())
        await self.async_refresh()

    # ------------------------------------------------------------- lifecycle
    async def _async_setup(self) -> None:
        stored = await self._store.async_load()
        self.learner = Learner.from_dict((stored or {}).get("learner"))
        await self._async_seed_buffers()
        self._unsubs.append(
            async_track_state_change_event(
                self.hass, list(self._sources_snapshot.values()), self._async_on_source_change
            )
        )

    async def async_shutdown(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        await self._store.async_save(self._data_to_store())
        await super().async_shutdown()

    def _data_to_store(self) -> dict[str, Any]:
        return {"learner": self.learner.as_dict()}

    @callback
    def _async_on_source_change(self, event: Event[EventStateChangedData]) -> None:
        new_state = event.data["new_state"]
        entity_id = event.data["entity_id"]
        if new_state is not None:
            if entity_id == self._sources_snapshot.get(CONF_PRESSURE):
                self._add_pressure_sample(new_state, time.time())
            elif entity_id == self._sources_snapshot.get(CONF_PRECIPITATION):
                value = _rain_mm(new_state)
                if value is not None:
                    self._rain_samples.append((time.time(), value))
        self.config_entry.async_create_task(self.hass, self.async_request_refresh())

    # ------------------------------------------------------------- readings
    def _read(self, key: str, converter=None, unit: str | None = None) -> float | None:
        entity_id = self._sources_snapshot.get(key)
        if not entity_id:
            return None
        return _state_value(self.hass.states.get(entity_id), converter, unit)

    def _read_bearing(self) -> float | None:
        entity_id = self._sources_snapshot.get(CONF_WIND_BEARING)
        state = self.hass.states.get(entity_id) if entity_id else None
        if state is None or state.state in (STATE_UNKNOWN, STATE_UNAVAILABLE):
            return None
        value = _as_float(state.state)
        if value is not None:
            return value % 360
        text = state.state.strip().upper()
        return _CARDINALS.get(text, _CARDINALS_RU.get(text))

    def _station_to_slp(self, station_hpa: float, temp: float | None) -> float:
        if self.pressure_is_sea_level:
            return station_hpa
        return sea_level_pressure(station_hpa, temp if temp is not None else 10.0, self.altitude)

    def _add_pressure_sample(self, state: State, ts: float) -> None:
        value = _state_value(state, PressureConverter, UnitOfPressure.HPA)
        if value is None:
            return
        temp = self._read(CONF_TEMPERATURE, TemperatureConverter, UnitOfTemperature.CELSIUS)
        if self._pressure_samples and ts - self._pressure_samples[-1][0] < 60:
            self._pressure_samples.pop()
        self._pressure_samples.append((ts, self._station_to_slp(value, temp)))

    def _tendency(self, hours: int, now_ts: float) -> float | None:
        window = [(t, v) for t, v in self._pressure_samples if now_ts - t <= hours * 3600]
        if len(window) < 4 or window[-1][0] - window[0][0] < 0.6 * hours * 3600:
            return None
        slope = linear_slope_per_hour(window)
        return None if slope is None else slope * hours

    def _raining(self, now_ts: float) -> bool | None:
        entity_id = self._sources_snapshot.get(CONF_PRECIPITATION)
        state = self.hass.states.get(entity_id) if entity_id else None
        value = _rain_mm(state)
        if state is None or value is None:
            return None
        if state.attributes.get("state_class") in ("total", "total_increasing"):
            older = [v for t, v in self._rain_samples if now_ts - t >= 3000]
            if not older:
                return None
            return value - older[-1] > 0.1
        return value > 0.05

    async def _async_seed_buffers(self) -> None:
        """Pre-fill the pressure buffer from the recorder so the tendency works at once."""
        start = dt_util.utcnow() - timedelta(hours=PRESSURE_BUFFER_HOURS)
        for key, target in ((CONF_PRESSURE, "pressure"), (CONF_PRECIPITATION, "rain")):
            entity_id = self._sources_snapshot.get(key)
            if not entity_id:
                continue
            try:
                states = await get_instance(self.hass).async_add_executor_job(
                    partial(state_changes_during_period, self.hass, start, None, entity_id)
                )
            except Exception:
                _LOGGER.debug("Could not read recorder history for %s", entity_id, exc_info=True)
                continue
            for state in states.get(entity_id, []):
                ts = state.last_updated.timestamp()
                if target == "pressure":
                    self._add_pressure_sample(state, ts)
                elif (value := _rain_mm(state)) is not None:
                    self._rain_samples.append((ts, value))

    # ---------------------------------------------------------------- model
    async def _async_fetch_statistics(
        self, start: datetime
    ) -> tuple[dict[str, list[tuple[float, float | None]]], list[str]]:
        """Hourly long-term statistics of every source since ``start`` (metric units)."""
        sources = {
            "temp": self._sources_snapshot.get(CONF_TEMPERATURE),
            "rh": self._sources_snapshot.get(CONF_HUMIDITY),
            "pressure": self._sources_snapshot.get(CONF_PRESSURE),
            "rain": self._sources_snapshot.get(CONF_PRECIPITATION),
            "pm1": self._sources_snapshot.get(CONF_PM1),
            "pm25": self._sources_snapshot.get(CONF_PM25),
            "pm10": self._sources_snapshot.get(CONF_PM10),
        }
        units = {
            TemperatureConverter.UNIT_CLASS: UnitOfTemperature.CELSIUS,
            PressureConverter.UNIT_CLASS: UnitOfPressure.HPA,
            DistanceConverter.UNIT_CLASS: UnitOfLength.MILLIMETERS,
            SpeedConverter.UNIT_CLASS: UnitOfVolumetricFlux.MILLIMETERS_PER_HOUR,
        }
        recorder = get_instance(self.hass)
        raw: dict[str, list[tuple[float, float | None]]] = {}
        missing: list[str] = []
        for key, entity_id in sources.items():
            if not entity_id:
                continue
            rows = await recorder.async_add_executor_job(
                statistics_during_period,
                self.hass,
                start,
                None,
                {entity_id},
                "hour",
                units,
                {"mean", "sum"},
            )
            series = rows.get(entity_id, [])
            if not series:
                missing.append(entity_id)
                continue
            if key == "rain":
                if any(row.get("sum") is not None for row in series):
                    raw["rain_total"] = [(_row_ts(row), row.get("sum")) for row in series]
                else:
                    raw["rain_rate"] = [(_row_ts(row), row.get("mean")) for row in series]
            else:
                raw[key] = [(_row_ts(row), row.get("mean")) for row in series]
        return raw, missing

    async def _async_build_history(self) -> None:
        """Rebuild the hourly history from long-term statistics."""
        start = dt_util.utcnow() - timedelta(days=self.history_days)
        raw, missing = await self._async_fetch_statistics(start)

        no_state_class = [
            entity_id
            for entity_id in missing
            if (state := self.hass.states.get(entity_id)) is not None
            and not state.attributes.get("state_class")
        ]
        issue_id = f"no_state_class_{self.config_entry.entry_id}"
        if no_state_class:
            _LOGGER.warning(
                "Sensors %s have no state_class, so Home Assistant keeps no long-term statistics "
                "for them and the forecast cannot learn from their history",
                ", ".join(no_state_class),
            )
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                issue_id,
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key="no_state_class",
                translation_placeholders={
                    "station": self.config_entry.title,
                    "entities": ", ".join(no_state_class),
                },
                learn_more_url=f"{DOCS_URL}#requirements",
            )
        else:
            ir.async_delete_issue(self.hass, DOMAIN, issue_id)
            if missing:
                _LOGGER.info(
                    "No long-term statistics yet for %s; they appear after the first full hour",
                    ", ".join(missing),
                )
        tz = dt_util.get_default_time_zone()
        history = await self.hass.async_add_executor_job(
            History.build, raw, tz, self.altitude, self.pressure_is_sea_level
        )
        self.history = history if history.count else None
        self._history_built = time.time()
        self._rebuild_requested = False
        if self.history is None or self.history.days_of_data < 1:
            self._model_status = "no_statistics"
        elif self.history.days_of_data < 30:
            self._model_status = "learning"
        else:
            self._model_status = "ready"
        _LOGGER.debug(
            "Model rebuilt: %.1f days of data, wet source %s",
            self.history.days_of_data if self.history else 0,
            self.history.wet_source if self.history else "none",
        )

    def _daylight_fn(self, now: datetime) -> Callable[[float], bool]:
        """Sunrise/sunset table for the forecast period, evaluated once in the event loop."""
        tz = dt_util.get_default_time_zone()
        today = now.astimezone(tz).date()
        table: dict[date, tuple[float, float] | bool] = {}
        for offset in range(-1, 10):
            day = today + timedelta(days=offset)
            sunrise = get_astral_event_date(self.hass, SUN_EVENT_SUNRISE, day)
            sunset = get_astral_event_date(self.hass, SUN_EVENT_SUNSET, day)
            if sunrise and sunset:
                table[day] = (sunrise.timestamp(), sunset.timestamp())
            else:  # polar day or night
                noon = datetime(day.year, day.month, day.day, 12, tzinfo=tz)
                table[day] = is_up(self.hass, noon)

        def is_daytime(ts: float) -> bool:
            entry = table.get(datetime.fromtimestamp(ts, tz).date())
            if entry is None:
                return 7 <= datetime.fromtimestamp(ts, tz).hour < 19
            if isinstance(entry, bool):
                return entry
            return entry[0] <= ts < entry[1]

        return is_daytime

    # --------------------------------------------------------------- update
    async def _async_update_data(self) -> LWSData:
        now = dt_util.utcnow()
        now_ts = now.timestamp()
        tz = dt_util.get_default_time_zone()

        temp = self._read(CONF_TEMPERATURE, TemperatureConverter, UnitOfTemperature.CELSIUS)
        rh = self._read(CONF_HUMIDITY)
        station = self._read(CONF_PRESSURE, PressureConverter, UnitOfPressure.HPA)
        if temp is None and rh is None and station is None and self.data is None:
            raise UpdateFailed(
                "The station's temperature, humidity and pressure are all unavailable"
            )

        if (
            (self.history is None and self._history_built is None)
            or self._rebuild_requested
            or (
                self._history_built is not None
                and now_ts - self._history_built >= MODEL_REBUILD_INTERVAL.total_seconds()
            )
        ):
            try:
                await self._async_build_history()
            except Exception:
                _LOGGER.exception("Failed to rebuild the forecast model from statistics")
                self._history_built = now_ts
                self._rebuild_requested = False
            self._force_forecast = True

        data = LWSData(
            temperature=temp,
            humidity=rh,
            station_pressure=station,
            temperature_daily_mean=self._read(
                CONF_TEMPERATURE_DAILY_MEAN, TemperatureConverter, UnitOfTemperature.CELSIUS
            ),
            wind_speed=self._read(CONF_WIND_SPEED, SpeedConverter, UnitOfSpeed.METERS_PER_SECOND),
            wind_bearing=self._read_bearing(),
            raining=self._raining(now_ts),
            pm1=self._read(CONF_PM1),
            pm25=self._read(CONF_PM25),
            pm10=self._read(CONF_PM10),
            model_status=self._model_status,
            history_days=round(self.history.days_of_data, 1) if self.history else 0.0,
        )

        if station is not None:
            data.sea_level_pressure = round(self._station_to_slp(station, temp), 1)
            if not self._pressure_samples or now_ts - self._pressure_samples[-1][0] > 300:
                self._pressure_samples.append((now_ts, data.sea_level_pressure))
            change = self._tendency(3, now_ts)
            data.pressure_change_3h = None if change is None else round(change, 1)
            data.pressure_trend = pressure_trend(change)
        if temp is not None and rh is not None:
            data.dew_point = round(dew_point(temp, rh), 1)
            data.apparent_temperature = round(apparent_temperature(temp, rh, data.wind_speed), 1)
            data.absolute_humidity = round(absolute_humidity(temp, rh), 2)
        data.aqi_eu = eu_level(data.pm25, data.pm10)
        if (us := us_aqi(data.pm25, data.pm10)) is not None:
            data.aqi_us, data.aqi_us_pollutant = us

        hour_ts = int(now_ts) // 3600 * 3600
        store_dirty = False
        if (
            self._last_verified_hour != hour_ts
            and temp is not None
            and rh is not None
            and data.sea_level_pressure is not None
        ):
            self.learner.verify(hour_ts, {"temp": temp, "rh": rh, "slp": data.sea_level_pressure})
            self._last_verified_hour = hour_ts
            store_dirty = True

        if temp is not None and rh is not None and data.sea_level_pressure is not None:
            local = now.astimezone(tz)
            data.zambretti = zambretti(
                data.sea_level_pressure,
                data.pressure_change_3h,
                local.month,
                (self.hass.config.latitude or 0) < 0,
                data.wind_bearing,
            )
            due = (
                self._forecast is None
                or self._force_forecast
                or now_ts - self._forecast_time >= FORECAST_INTERVAL.total_seconds()
                or int(self._forecast_time) // 3600 != int(now_ts) // 3600
            )
            if due:
                await self._async_make_forecast(data, now, tz)
            if self._forecast is not None and self._last_issue_hour != hour_ts:
                self.learner.record(hour_ts, self._verification_payload(self._forecast, hour_ts))
                self._last_issue_hour = hour_ts
                store_dirty = True

        data.forecast = self._forecast
        if self._forecast is not None:
            data.condition = self._forecast.current_condition
        data.errors_24h = {var: self.learner.mae(var, 24) for var in LEARN_VARS}
        data.verified_24h = self.learner.samples("temp", 24)
        if store_dirty:
            self._store.async_delay_save(self._data_to_store, 120)
        return data

    async def _async_make_forecast(self, data: LWSData, now: datetime, tz) -> None:
        state = NowState(
            temp=data.temperature,
            rh=data.humidity,
            slp=data.sea_level_pressure,
            dp3=data.pressure_change_3h,
            dp12=self._tendency(12, now.timestamp()),
            temp_daily_mean=data.temperature_daily_mean,
            wind_speed=data.wind_speed,
            wind_bearing=data.wind_bearing,
            raining=data.raining,
            pm1=data.pm1,
            pm25=data.pm25,
            pm10=data.pm10,
        )
        bias_table: dict[tuple[str, int], float] = {}
        if self.self_correction:
            bias_table = {
                (var, lead): self.learner.bias(var, lead)
                for var in LEARN_VARS
                for lead in range(1, 169)
            }

        def bias(var: str, lead: int) -> float:
            return bias_table.get((var, lead), 0.0)

        forecaster = Forecaster(self.history)
        self._forecast = await self.hass.async_add_executor_job(
            partial(
                forecaster.run,
                state,
                now.timestamp(),
                tz,
                data.zambretti,
                self._daylight_fn(now),
                bias,
            )
        )
        self._forecast_time = now.timestamp()
        self._force_forecast = False

    # ---------------------------------------------------------------- details
    async def async_details(self) -> dict[str, Any]:
        """What the sidebar app shows beyond the weather entity (metric units).

        Recent hours come straight from the statistics (not from the cached
        model), so today's chart always ends at the last full hour.
        """
        tz = dt_util.get_default_time_zone()
        now = dt_util.utcnow()
        raw, _ = await self._async_fetch_statistics(now - timedelta(hours=DETAIL_HOURS))
        recent = await self.hass.async_add_executor_job(
            History.build, raw, tz, self.altitude, self.pressure_is_sea_level
        )
        normals = await self.hass.async_add_executor_job(self._normals, now.timestamp(), tz)
        data = self.data
        forecast = data.forecast if data else None

        def rnd(value: float | None, digits: int = 1) -> float | None:
            return None if value is None else round(value, digits)

        observed: list[dict[str, Any]] = []
        for i in range(recent.count):
            temp, rh = recent.data["temp"][i], recent.data["rh"][i]
            observed.append(
                {
                    "ts": recent.ts0 + i * 3600,
                    "temperature": rnd(temp),
                    "humidity": rnd(rh, 0),
                    "pressure": rnd(recent.data["slp"][i]),
                    "dew_point": rnd(dew_point(temp, rh))
                    if temp is not None and rh is not None
                    else None,
                    "pm1": rnd(recent.data["pm1"][i]),
                    "pm25": rnd(recent.data["pm25"][i]),
                    "pm10": rnd(recent.data["pm10"][i]),
                    "wet": recent.data["wet"][i] if recent.wet_source == "rain_sensor" else None,
                }
            )
        if data is not None and data.temperature is not None:
            observed.append(
                {
                    "ts": now.timestamp(),
                    "now": True,
                    "temperature": rnd(data.temperature),
                    "humidity": rnd(data.humidity, 0),
                    "pressure": data.sea_level_pressure,
                    "dew_point": data.dew_point,
                    "pm1": rnd(data.pm1),
                    "pm25": rnd(data.pm25),
                    "pm10": rnd(data.pm10),
                    "wet": data.raining,
                }
            )

        learning = {
            name: {
                str(lead): {
                    "mae": rnd(self.learner.mae(var, lead), 2),
                    "mae_raw": rnd(self.learner.mae(var, lead, raw=True), 2),
                    "samples": self.learner.samples(var, lead),
                }
                for lead in VERIFY_HORIZONS
            }
            for var, name in (("temp", "temperature"), ("rh", "humidity"), ("slp", "pressure"))
        }
        return {
            "entry_id": self.config_entry.entry_id,
            "title": self.config_entry.title,
            "units": {"temperature": UnitOfTemperature.CELSIUS, "pressure": UnitOfPressure.HPA},
            "observed": observed,
            "normals": normals,
            "pm_forecast": [
                {"ts": h.ts, "pm1": h.pm1, "pm25": h.pm25, "pm10": h.pm10}
                for h in (forecast.hourly if forecast else [])
                if h.pm25 is not None or h.pm10 is not None
            ],
            "learning": learning,
            "self_correction": self.self_correction,
            "model": {
                "status": self._model_status,
                "history_days": round(self.history.days_of_data, 1) if self.history else 0.0,
                "analogs": forecast.analogs if forecast else 0,
                "analog_spread_24h": rnd(forecast.analog_spread_24h) if forecast else None,
                "confidence_24h": forecast.confidence_24h if forecast else None,
                "precipitation_source": self.history.wet_source if self.history else "none",
            },
            "barometer": {
                "zambretti": data.zambretti.key if data and data.zambretti else None,
                "letter": data.zambretti.letter if data and data.zambretti else None,
                "trend": data.pressure_trend if data else None,
                "change_3h": data.pressure_change_3h if data else None,
                "precipitation_chance_12h": round(forecast.p_wet_12h * 100) if forecast else None,
            },
            "air": {"eu": data.aqi_eu, "us": data.aqi_us, "us_pollutant": data.aqi_us_pollutant}
            if data
            else None,
            "sources": {
                "precipitation": self.has_source(CONF_PRECIPITATION),
                "pm": self.has_source(CONF_PM25) or self.has_source(CONF_PM10),
                "wind": self.has_source(CONF_WIND_SPEED),
                "daily_mean": self.has_source(CONF_TEMPERATURE_DAILY_MEAN),
            },
        }

    def _normals(self, now_ts: float, tz) -> list[dict[str, Any]]:
        """The station's own climatological high/low for today and the next week."""
        history = self.history
        if history is None:
            return []
        today = datetime.fromtimestamp(now_ts, tz).date()
        normals: list[dict[str, Any]] = []
        for offset in range(8):
            day = today + timedelta(days=offset)
            midnight = datetime(day.year, day.month, day.day, tzinfo=tz)
            temps: list[float] = []
            humidity: list[float] = []
            for hour in range(24):
                point = history.climatology((midnight + timedelta(hours=hour)).timestamp())
                if (temp := point.get("temp")) is not None:
                    temps.append(temp)
                if (rh := point.get("rh")) is not None:
                    humidity.append(rh)
            if temps:
                normals.append(
                    {
                        "date": day.isoformat(),
                        "high": round(max(temps), 1),
                        "low": round(min(temps), 1),
                        "humidity": round(sum(humidity) / len(humidity)) if humidity else None,
                    }
                )
        return normals

    @staticmethod
    def _verification_payload(
        forecast: ForecastResult, hour_ts: int
    ) -> dict[int, dict[str, tuple[float, float]]]:
        payload: dict[int, dict[str, tuple[float, float]]] = {}
        by_ts = {int(h.ts): h for h in forecast.hourly}
        for lead in VERIFY_HORIZONS:
            hour = by_ts.get(hour_ts + lead * 3600)
            if hour is None:
                continue
            payload[lead] = {
                "temp": (hour.raw["temp"], hour.temp),
                "rh": (hour.raw["rh"], float(hour.rh)),
                "slp": (hour.raw["slp"], hour.slp),
            }
        return payload


def _as_float(value: Any) -> float | None:
    try:
        result = float(value)
    except (TypeError, ValueError):
        return None
    return None if result != result else result  # NaN check


def _state_value(state: State | None, converter=None, unit: str | None = None) -> float | None:
    if state is None or state.state in (STATE_UNKNOWN, STATE_UNAVAILABLE):
        return None
    value = _as_float(state.state)
    if value is None:
        return None
    source_unit = state.attributes.get(ATTR_UNIT_OF_MEASUREMENT)
    if (
        converter is not None
        and unit
        and source_unit
        and source_unit != unit
        and source_unit in converter.VALID_UNITS
    ):
        value = converter.convert(value, source_unit, unit)
    return value


def _rain_mm(state: State | None) -> float | None:
    """Precipitation amount (mm) or intensity (mm/h), whatever unit the sensor uses."""
    if state is None or state.state in (STATE_UNKNOWN, STATE_UNAVAILABLE):
        return None
    value = _as_float(state.state)
    unit = state.attributes.get(ATTR_UNIT_OF_MEASUREMENT)
    if value is None or not unit:
        return value
    if unit in DistanceConverter.VALID_UNITS:
        return DistanceConverter.convert(value, unit, UnitOfLength.MILLIMETERS)
    if unit in SpeedConverter.VALID_UNITS:
        return SpeedConverter.convert(value, unit, UnitOfVolumetricFlux.MILLIMETERS_PER_HOUR)
    return value


def _row_ts(row: dict[str, Any]) -> float:
    start = row["start"]
    return start.timestamp() if isinstance(start, datetime) else float(start)
