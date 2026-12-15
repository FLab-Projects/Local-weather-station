"""Weather entity with a fully local forecast."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from homeassistant.components.weather import (
    Forecast,
    SingleCoordinatorWeatherEntity,
    WeatherEntityFeature,
)
from homeassistant.const import UnitOfPressure, UnitOfSpeed, UnitOfTemperature
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .coordinator import LWSConfigEntry, LWSCoordinator
from .entity import station_device_info


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LWSConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    async_add_entities([LWSWeather(entry.runtime_data)])


def _iso(ts: float) -> str:
    return datetime.fromtimestamp(ts, UTC).isoformat()


class LWSWeather(SingleCoordinatorWeatherEntity[LWSCoordinator]):
    """The station as a weather entity."""

    _attr_has_entity_name = True
    _attr_name = None
    _attr_translation_key = "station"
    _attr_attribution = "Local forecast from your own weather station"
    _attr_native_temperature_unit = UnitOfTemperature.CELSIUS
    _attr_native_pressure_unit = UnitOfPressure.HPA
    _attr_native_wind_speed_unit = UnitOfSpeed.METERS_PER_SECOND
    _attr_supported_features = (
        WeatherEntityFeature.FORECAST_DAILY | WeatherEntityFeature.FORECAST_HOURLY
    )

    def __init__(self, coordinator: LWSCoordinator) -> None:
        super().__init__(coordinator)
        self._attr_unique_id = f"{coordinator.config_entry.entry_id}_weather"
        self._attr_device_info = station_device_info(coordinator)

    @property
    def available(self) -> bool:
        return super().available and self.coordinator.data.temperature is not None

    @property
    def condition(self) -> str | None:
        return self.coordinator.data.condition

    @property
    def native_temperature(self) -> float | None:
        return self.coordinator.data.temperature

    @property
    def humidity(self) -> float | None:
        return self.coordinator.data.humidity

    @property
    def native_pressure(self) -> float | None:
        return self.coordinator.data.sea_level_pressure

    @property
    def native_dew_point(self) -> float | None:
        return self.coordinator.data.dew_point

    @property
    def native_apparent_temperature(self) -> float | None:
        return self.coordinator.data.apparent_temperature

    @property
    def native_wind_speed(self) -> float | None:
        return self.coordinator.data.wind_speed

    @property
    def wind_bearing(self) -> float | None:
        return self.coordinator.data.wind_bearing

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data
        attrs: dict[str, Any] = {
            "model_status": data.model_status,
            "history_days": data.history_days,
        }
        if data.zambretti is not None:
            attrs["zambretti"] = data.zambretti.key
            attrs["zambretti_letter"] = data.zambretti.letter
        if data.forecast is not None:
            attrs["forecast_confidence"] = data.forecast.confidence_24h
            attrs["precipitation_chance"] = round(data.forecast.p_wet_12h * 100)
            attrs["analogs"] = data.forecast.analogs
        if data.pressure_trend is not None:
            attrs["pressure_trend"] = data.pressure_trend
            attrs["pressure_change_3h"] = data.pressure_change_3h
        if data.aqi_eu is not None:
            attrs["air_quality"] = data.aqi_eu
        if data.pm25 is not None:
            attrs["pm25"] = data.pm25
        return attrs

    @callback
    def _async_forecast_hourly(self) -> list[Forecast] | None:
        forecast = self.coordinator.data.forecast
        if forecast is None:
            return None
        return [
            Forecast(
                datetime=_iso(hour.ts),
                condition=hour.condition,
                native_temperature=hour.temp,
                native_apparent_temperature=hour.apparent,
                native_dew_point=hour.dew_point,
                humidity=hour.rh,
                native_pressure=hour.slp,
                precipitation_probability=round(hour.p_wet * 100),
            )
            for hour in forecast.hourly
        ]

    @callback
    def _async_forecast_daily(self) -> list[Forecast] | None:
        forecast = self.coordinator.data.forecast
        if forecast is None:
            return None
        return [
            Forecast(
                datetime=_iso(day.ts),
                condition=day.condition,
                native_temperature=day.temp_max,
                native_templow=day.temp_min,
                humidity=day.rh,
                native_pressure=day.slp,
                precipitation_probability=round(day.p_wet * 100),
            )
            for day in forecast.daily
        ]
