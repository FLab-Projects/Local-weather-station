"""Constants for the Local Weather Station integration."""

from __future__ import annotations

from datetime import timedelta
from typing import Final

try:  # Home Assistant 2026.x+: concentrations moved to UnitOfDensity
    from homeassistant.const import UnitOfDensity

    MICROGRAMS_PER_CUBIC_METER: Final = UnitOfDensity.MICROGRAMS_PER_CUBIC_METER
except ImportError:  # older releases (the old constant is deprecated from 2026.x)
    from homeassistant.const import CONCENTRATION_MICROGRAMS_PER_CUBIC_METER

    MICROGRAMS_PER_CUBIC_METER: Final = CONCENTRATION_MICROGRAMS_PER_CUBIC_METER

DOMAIN: Final = "local_weather_station"
DEFAULT_NAME: Final = "Local Weather Station"
MANUFACTURER: Final = "f1x6r"

# Source sensors
CONF_TEMPERATURE: Final = "temperature"
CONF_HUMIDITY: Final = "humidity"
CONF_PRESSURE: Final = "pressure"
CONF_TEMPERATURE_DAILY_MEAN: Final = "temperature_daily_mean"
CONF_PM1: Final = "pm1"
CONF_PM25: Final = "pm25"
CONF_PM10: Final = "pm10"
CONF_WIND_SPEED: Final = "wind_speed"
CONF_WIND_BEARING: Final = "wind_bearing"
CONF_PRECIPITATION: Final = "precipitation"

REQUIRED_SOURCES: Final = (CONF_TEMPERATURE, CONF_HUMIDITY, CONF_PRESSURE)
OPTIONAL_SOURCES: Final = (
    CONF_TEMPERATURE_DAILY_MEAN,
    CONF_PM1,
    CONF_PM25,
    CONF_PM10,
    CONF_WIND_SPEED,
    CONF_WIND_BEARING,
    CONF_PRECIPITATION,
)
SOURCE_KEYS: Final = REQUIRED_SOURCES + OPTIONAL_SOURCES

# Settings
CONF_ALTITUDE: Final = "altitude"
CONF_PRESSURE_IS_SEA_LEVEL: Final = "pressure_is_sea_level"
CONF_HISTORY_DAYS: Final = "history_days"
CONF_SELF_CORRECTION: Final = "self_correction"

DEFAULT_HISTORY_DAYS: Final = 1095
MIN_HISTORY_DAYS: Final = 7
MAX_HISTORY_DAYS: Final = 3650

UPDATE_INTERVAL: Final = timedelta(minutes=10)
FORECAST_INTERVAL: Final = timedelta(minutes=15)
MODEL_REBUILD_INTERVAL: Final = timedelta(hours=6)
PRESSURE_BUFFER_HOURS: Final = 13

STORAGE_VERSION: Final = 1

DOCS_URL: Final = "https://github.com/FLab-Projects/Local-weather-station"

VERSION: Final = "0.6.1"
STATIC_URL: Final = "/local_weather_station"
CARD_URL: Final = f"{STATIC_URL}/local-weather-card.js"
PANEL_URL_PATH: Final = "local-weather"
PANEL_WEBCOMPONENT: Final = "local-weather-panel"
PANEL_MODULE: Final = "local-weather-panel.js"
RESTART_ISSUE: Final = "restart_required"
