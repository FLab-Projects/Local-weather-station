"""Diagnostics download: configuration, model state and learned corrections."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant

from .coordinator import LWSConfigEntry


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: LWSConfigEntry
) -> dict[str, Any]:
    coordinator = entry.runtime_data
    data = coordinator.data
    history = coordinator.history
    forecast = data.forecast if data else None
    return {
        "config": coordinator.config,
        "model": {
            "status": data.model_status if data else None,
            "history_days": history.days_of_data if history else 0,
            "precipitation_source": history.wet_source if history else None,
            "variables": {var: history.has(var) for var in history.data} if history else {},
        },
        "current": {
            "temperature": data.temperature,
            "humidity": data.humidity,
            "sea_level_pressure": data.sea_level_pressure,
            "pressure_change_3h": data.pressure_change_3h,
            "zambretti": data.zambretti.key if data.zambretti else None,
            "condition": data.condition,
        }
        if data
        else None,
        "forecast": {
            "analogs": forecast.analogs,
            "analog_spread_24h": forecast.analog_spread_24h,
            "confidence_24h": forecast.confidence_24h,
            "daily": [
                {
                    "day": d.day.isoformat(),
                    "min": d.temp_min,
                    "max": d.temp_max,
                    "condition": d.condition,
                    "p_wet": d.p_wet,
                }
                for d in forecast.daily
            ],
        }
        if forecast
        else None,
        "learner": coordinator.learner.stats,
    }
