"""Config and options flow.

Setup: name → sources (sensors of the station) → settings.
Options: a menu to change sensors (filtered or all sensors) or settings.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass
from homeassistant.config_entries import ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.const import CONF_NAME, PERCENTAGE, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import selector
from homeassistant.util.unit_conversion import (
    DistanceConverter,
    PressureConverter,
    SpeedConverter,
    TemperatureConverter,
)
import voluptuous as vol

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
    DEFAULT_NAME,
    DOMAIN,
    MAX_HISTORY_DAYS,
    MIN_HISTORY_DAYS,
    OPTIONAL_SOURCES,
    REQUIRED_SOURCES,
    SOURCE_KEYS,
)

CONF_FILTER_DEVICE_CLASS = "filter_device_class"

_DEVICE_CLASSES: dict[str, list[str] | None] = {
    CONF_TEMPERATURE: [SensorDeviceClass.TEMPERATURE],
    CONF_HUMIDITY: [SensorDeviceClass.HUMIDITY],
    CONF_PRESSURE: [SensorDeviceClass.PRESSURE, SensorDeviceClass.ATMOSPHERIC_PRESSURE],
    CONF_TEMPERATURE_DAILY_MEAN: [SensorDeviceClass.TEMPERATURE],
    CONF_PM1: [SensorDeviceClass.PM1],
    CONF_PM25: [SensorDeviceClass.PM25],
    CONF_PM10: [SensorDeviceClass.PM10],
    CONF_WIND_SPEED: [SensorDeviceClass.WIND_SPEED],
    CONF_WIND_BEARING: None,  # degrees or compass text, often without a device class
    CONF_PRECIPITATION: [
        SensorDeviceClass.PRECIPITATION,
        SensorDeviceClass.PRECIPITATION_INTENSITY,
    ],
}

_PM_UNITS = {None, "µg/m³", "μg/m³", "ug/m3", "µg/m3", "μg/m3"}

# Units each source may have (None = sensor without a unit, accepted as-is).
_VALID_UNITS: dict[str, set[str | None]] = {
    CONF_TEMPERATURE: {None, *TemperatureConverter.VALID_UNITS},
    CONF_TEMPERATURE_DAILY_MEAN: {None, *TemperatureConverter.VALID_UNITS},
    CONF_HUMIDITY: {None, PERCENTAGE},
    CONF_PRESSURE: {None, *PressureConverter.VALID_UNITS},
    CONF_WIND_SPEED: {None, *SpeedConverter.VALID_UNITS},
    CONF_PRECIPITATION: {None, *DistanceConverter.VALID_UNITS, *SpeedConverter.VALID_UNITS},
    CONF_PM1: _PM_UNITS,
    CONF_PM25: _PM_UNITS,
    CONF_PM10: _PM_UNITS,
}


def _entity_selector(key: str, filtered: bool) -> selector.EntitySelector:
    classes = _DEVICE_CLASSES.get(key) if filtered else None
    if classes:
        return selector.EntitySelector(
            {"filter": {"domain": "sensor", "device_class": [str(c) for c in classes]}}
        )
    return selector.EntitySelector({"filter": {"domain": "sensor"}})


def _sources_schema(current: dict[str, Any], filtered: bool) -> vol.Schema:
    schema: dict[Any, Any] = {}
    for key in REQUIRED_SOURCES:
        marker = vol.Required(key, default=current[key]) if current.get(key) else vol.Required(key)
        schema[marker] = _entity_selector(key, filtered)
    for key in OPTIONAL_SOURCES:
        schema[vol.Optional(key, description={"suggested_value": current.get(key)})] = (
            _entity_selector(key, filtered)
        )
    return vol.Schema(schema)


def _settings_schema(
    current: dict[str, Any], default_altitude: float, with_correction: bool
) -> vol.Schema:
    schema: dict[Any, Any] = {
        vol.Required(
            CONF_ALTITUDE, default=current.get(CONF_ALTITUDE, default_altitude)
        ): selector.NumberSelector(
            selector.NumberSelectorConfig(
                min=-500, max=6000, step=1, unit_of_measurement="m", mode="box"
            )
        ),
        vol.Required(
            CONF_PRESSURE_IS_SEA_LEVEL, default=current.get(CONF_PRESSURE_IS_SEA_LEVEL, False)
        ): selector.BooleanSelector(),
        vol.Required(
            CONF_HISTORY_DAYS, default=current.get(CONF_HISTORY_DAYS, DEFAULT_HISTORY_DAYS)
        ): selector.NumberSelector(
            selector.NumberSelectorConfig(
                min=MIN_HISTORY_DAYS,
                max=MAX_HISTORY_DAYS,
                step=1,
                unit_of_measurement="d",
                mode="box",
            )
        ),
    }
    if with_correction:
        schema[
            vol.Required(CONF_SELF_CORRECTION, default=current.get(CONF_SELF_CORRECTION, True))
        ] = selector.BooleanSelector()
    return vol.Schema(schema)


def validate_sources(hass: HomeAssistant, user_input: dict[str, Any]) -> dict[str, str]:
    """Check that the chosen entities exist, are numeric and use sensible units."""
    errors: dict[str, str] = {}
    chosen = [user_input.get(k) for k in SOURCE_KEYS if user_input.get(k)]
    for key in SOURCE_KEYS:
        entity_id = user_input.get(key)
        if not entity_id:
            continue
        if chosen.count(entity_id) > 1 and key in (CONF_TEMPERATURE, CONF_HUMIDITY, CONF_PRESSURE):
            errors[key] = "duplicate_entity"
            continue
        state = hass.states.get(entity_id)
        if state is None:
            errors[key] = "entity_not_found"
            continue
        if key == CONF_WIND_BEARING:
            continue  # numeric degrees or compass text are both fine
        if state.state not in (STATE_UNKNOWN, STATE_UNAVAILABLE):
            try:
                float(state.state)
            except ValueError:
                errors[key] = "not_numeric"
                continue
        unit = state.attributes.get("unit_of_measurement")
        valid = _VALID_UNITS.get(key)
        if valid is not None and unit not in valid:
            errors[key] = "invalid_unit"
    return errors


def _clean_settings(user_input: dict[str, Any]) -> dict[str, Any]:
    result = {
        CONF_ALTITUDE: float(user_input[CONF_ALTITUDE]),
        CONF_PRESSURE_IS_SEA_LEVEL: bool(user_input[CONF_PRESSURE_IS_SEA_LEVEL]),
        CONF_HISTORY_DAYS: int(user_input[CONF_HISTORY_DAYS]),
    }
    if CONF_SELF_CORRECTION in user_input:
        result[CONF_SELF_CORRECTION] = bool(user_input[CONF_SELF_CORRECTION])
    return result


class LWSConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up a station."""

    VERSION = 1

    def __init__(self) -> None:
        self._name = DEFAULT_NAME
        self._filtered = True
        self._sources: dict[str, Any] = {}

    @staticmethod
    @callback
    def async_get_options_flow(config_entry) -> LWSOptionsFlow:
        return LWSOptionsFlow()

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._name = user_input.get(CONF_NAME) or DEFAULT_NAME
            self._filtered = user_input.get(CONF_FILTER_DEVICE_CLASS, True)
            return await self.async_step_sources()
        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_NAME, default=DEFAULT_NAME): selector.TextSelector(),
                    vol.Required(
                        CONF_FILTER_DEVICE_CLASS, default=True
                    ): selector.BooleanSelector(),
                }
            ),
        )

    async def async_step_sources(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            errors = validate_sources(self.hass, user_input)
            if not errors:
                await self.async_set_unique_id(user_input[CONF_TEMPERATURE])
                self._abort_if_unique_id_configured()
                self._sources = {k: user_input[k] for k in SOURCE_KEYS if user_input.get(k)}
                return await self.async_step_settings()
        return self.async_show_form(
            step_id="sources",
            data_schema=_sources_schema(user_input or {}, self._filtered),
            errors=errors,
        )

    async def async_step_settings(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            options = _clean_settings(user_input)
            options[CONF_SELF_CORRECTION] = True
            return self.async_create_entry(title=self._name, data=self._sources, options=options)
        return self.async_show_form(
            step_id="settings",
            data_schema=_settings_schema(
                {}, float(self.hass.config.elevation or 0), with_correction=False
            ),
        )


class LWSOptionsFlow(OptionsFlow):
    """Change sensors or settings of an existing station."""

    def __init__(self) -> None:
        self._filtered = True

    @property
    def _current(self) -> dict[str, Any]:
        return {**self.config_entry.data, **self.config_entry.options}

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_show_menu(
            step_id="init", menu_options=["sources", "sources_all", "settings"]
        )

    async def async_step_sources_all(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        self._filtered = False
        return await self.async_step_sources()

    async def async_step_sources(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            errors = validate_sources(self.hass, user_input)
            if not errors:
                options = dict(self.config_entry.options)
                options.update({k: user_input.get(k) for k in SOURCE_KEYS})
                return self.async_create_entry(data=options)
        return self.async_show_form(
            step_id="sources",
            data_schema=_sources_schema(user_input or self._current, self._filtered),
            errors=errors,
        )

    async def async_step_settings(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            options = dict(self.config_entry.options)
            options.update(_clean_settings(user_input))
            return self.async_create_entry(data=options)
        return self.async_show_form(
            step_id="settings",
            data_schema=_settings_schema(
                self._current, float(self.hass.config.elevation or 0), with_correction=True
            ),
        )
