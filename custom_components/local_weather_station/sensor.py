"""Derived and forecast sensors."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import (
    CONCENTRATION_MICROGRAMS_PER_CUBIC_METER,
    PERCENTAGE,
    EntityCategory,
    UnitOfPressure,
    UnitOfTemperature,
    UnitOfTime,
)
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import CONF_PM10, CONF_PM25
from .coordinator import LWSConfigEntry, LWSCoordinator, LWSData
from .engine.aqi import EU_LEVELS
from .engine.meteo import PRESSURE_TREND_STATES
from .engine.zambretti import FORECAST_KEYS
from .entity import LWSEntity

MODEL_STATES = ["building", "no_statistics", "learning", "ready"]

# Errors are temperature *differences*: 1 °C of error is 1.8 °F, not 33.8 °F.
_TEMPERATURE_DELTA = getattr(SensorDeviceClass, "TEMPERATURE_DELTA", None)


@dataclass(frozen=True, kw_only=True)
class LWSSensorDescription(SensorEntityDescription):
    value_fn: Callable[[LWSData], Any]
    attrs_fn: Callable[[LWSData], dict[str, Any]] | None = None
    requires: tuple[str, ...] = ()  # at least one of these sources must be configured


def _pm25_next_24h(data: LWSData) -> float | None:
    if data.forecast is None:
        return None
    values = [h.pm25 for h in data.forecast.hourly[:24] if h.pm25 is not None]
    return round(sum(values) / len(values), 1) if values else None


def _pm_forecast_attrs(data: LWSData) -> dict[str, Any]:
    if data.forecast is None:
        return {}
    return {
        "forecast": [
            {
                "datetime": datetime.fromtimestamp(h.ts, UTC).isoformat(),
                "pm1": h.pm1,
                "pm25": h.pm25,
                "pm10": h.pm10,
            }
            for h in data.forecast.hourly
            if h.pm25 is not None or h.pm10 is not None
        ]
    }


def _error(var: str) -> Callable[[LWSData], float | None]:
    def value(data: LWSData) -> float | None:
        errors = data.errors_24h or {}
        result = errors.get(var)
        return None if result is None else round(result, 2)

    return value


SENSORS: tuple[LWSSensorDescription, ...] = (
    LWSSensorDescription(
        key="dew_point",
        device_class=SensorDeviceClass.TEMPERATURE,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        state_class=SensorStateClass.MEASUREMENT,
        suggested_display_precision=1,
        value_fn=lambda d: d.dew_point,
    ),
    LWSSensorDescription(
        key="apparent_temperature",
        device_class=SensorDeviceClass.TEMPERATURE,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        state_class=SensorStateClass.MEASUREMENT,
        suggested_display_precision=1,
        value_fn=lambda d: d.apparent_temperature,
    ),
    LWSSensorDescription(
        key="absolute_humidity",
        native_unit_of_measurement="g/m³",
        state_class=SensorStateClass.MEASUREMENT,
        suggested_display_precision=1,
        value_fn=lambda d: d.absolute_humidity,
    ),
    LWSSensorDescription(
        key="sea_level_pressure",
        device_class=SensorDeviceClass.ATMOSPHERIC_PRESSURE,
        native_unit_of_measurement=UnitOfPressure.HPA,
        state_class=SensorStateClass.MEASUREMENT,
        suggested_display_precision=1,
        value_fn=lambda d: d.sea_level_pressure,
    ),
    LWSSensorDescription(
        key="pressure_change_3h",
        device_class=SensorDeviceClass.ATMOSPHERIC_PRESSURE,
        native_unit_of_measurement=UnitOfPressure.HPA,
        state_class=SensorStateClass.MEASUREMENT,
        suggested_display_precision=1,
        value_fn=lambda d: d.pressure_change_3h,
    ),
    LWSSensorDescription(
        key="pressure_trend",
        device_class=SensorDeviceClass.ENUM,
        options=list(PRESSURE_TREND_STATES),
        value_fn=lambda d: d.pressure_trend,
    ),
    LWSSensorDescription(
        key="zambretti",
        device_class=SensorDeviceClass.ENUM,
        options=list(FORECAST_KEYS),
        value_fn=lambda d: d.zambretti.key if d.zambretti else None,
        attrs_fn=lambda d: (
            {"letter": d.zambretti.letter, "trend": d.zambretti.trend} if d.zambretti else {}
        ),
    ),
    LWSSensorDescription(
        key="precipitation_chance",
        native_unit_of_measurement=PERCENTAGE,
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: round(d.forecast.p_wet_12h * 100) if d.forecast else None,
    ),
    LWSSensorDescription(
        key="forecast_confidence",
        native_unit_of_measurement=PERCENTAGE,
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: d.forecast.confidence_24h if d.forecast else None,
        attrs_fn=lambda d: (
            {
                "analogs": d.forecast.analogs,
                "analog_spread_24h": d.forecast.analog_spread_24h,
                "precipitation_source": d.forecast.wet_source,
            }
            if d.forecast
            else {}
        ),
    ),
    LWSSensorDescription(
        key="aqi_eu",
        device_class=SensorDeviceClass.ENUM,
        options=list(EU_LEVELS),
        value_fn=lambda d: d.aqi_eu,
        requires=(CONF_PM25, CONF_PM10),
    ),
    LWSSensorDescription(
        key="aqi_us",
        device_class=SensorDeviceClass.AQI,
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: d.aqi_us,
        attrs_fn=lambda d: {"dominant_pollutant": d.aqi_us_pollutant} if d.aqi_us_pollutant else {},
        requires=(CONF_PM25, CONF_PM10),
    ),
    LWSSensorDescription(
        key="pm25_forecast",
        device_class=SensorDeviceClass.PM25,
        native_unit_of_measurement=CONCENTRATION_MICROGRAMS_PER_CUBIC_METER,
        suggested_display_precision=1,
        value_fn=_pm25_next_24h,
        attrs_fn=_pm_forecast_attrs,
        requires=(CONF_PM25,),
    ),
    LWSSensorDescription(
        key="model_status",
        device_class=SensorDeviceClass.ENUM,
        options=MODEL_STATES,
        entity_category=EntityCategory.DIAGNOSTIC,
        value_fn=lambda d: d.model_status,
    ),
    LWSSensorDescription(
        key="history_depth",
        device_class=SensorDeviceClass.DURATION,
        native_unit_of_measurement=UnitOfTime.DAYS,
        suggested_display_precision=0,
        entity_category=EntityCategory.DIAGNOSTIC,
        value_fn=lambda d: d.history_days,
    ),
    LWSSensorDescription(
        key="temperature_error_24h",
        device_class=_TEMPERATURE_DELTA,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        state_class=SensorStateClass.MEASUREMENT,
        suggested_display_precision=1,
        entity_category=EntityCategory.DIAGNOSTIC,
        value_fn=_error("temp"),
        attrs_fn=lambda d: {"verified_forecasts": d.verified_24h},
    ),
    LWSSensorDescription(
        key="humidity_error_24h",
        native_unit_of_measurement=PERCENTAGE,
        state_class=SensorStateClass.MEASUREMENT,
        suggested_display_precision=1,
        entity_category=EntityCategory.DIAGNOSTIC,
        value_fn=_error("rh"),
    ),
    LWSSensorDescription(
        key="pressure_error_24h",
        device_class=SensorDeviceClass.ATMOSPHERIC_PRESSURE,
        native_unit_of_measurement=UnitOfPressure.HPA,
        state_class=SensorStateClass.MEASUREMENT,
        suggested_display_precision=1,
        entity_category=EntityCategory.DIAGNOSTIC,
        value_fn=_error("slp"),
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LWSConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    coordinator = entry.runtime_data
    active = [
        description
        for description in SENSORS
        if not description.requires or any(coordinator.has_source(k) for k in description.requires)
    ]
    # Remove sensors left over from sources the user has since removed (e.g. PM sensors).
    registry = er.async_get(hass)
    active_ids = {f"{entry.entry_id}_{d.key}" for d in active}
    known_ids = {f"{entry.entry_id}_{d.key}" for d in SENSORS}
    for reg_entry in er.async_entries_for_config_entry(registry, entry.entry_id):
        if reg_entry.domain == "sensor" and reg_entry.unique_id in known_ids - active_ids:
            registry.async_remove(reg_entry.entity_id)
    async_add_entities(LWSSensor(coordinator, description) for description in active)


class LWSSensor(LWSEntity, SensorEntity):
    entity_description: LWSSensorDescription

    def __init__(self, coordinator: LWSCoordinator, description: LWSSensorDescription) -> None:
        super().__init__(coordinator, description.key)
        self.entity_description = description
        if _TEMPERATURE_DELTA is not None and description.device_class == _TEMPERATURE_DELTA:
            self._attr_suggested_unit_of_measurement = (
                coordinator.hass.config.units.temperature_unit
            )

    @property
    def native_value(self) -> Any:
        return self.entity_description.value_fn(self.coordinator.data)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        if self.entity_description.attrs_fn is None:
            return None
        return self.entity_description.attrs_fn(self.coordinator.data)
