"""WebSocket commands for the sidebar app.

Read-only weather data, open to every user — like the weather entities
themselves.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
import voluptuous as vol

from .const import DOMAIN


@callback
def async_setup_websocket(hass: HomeAssistant) -> None:
    """Register the commands."""
    websocket_api.async_register_command(hass, ws_stations)
    websocket_api.async_register_command(hass, ws_details)


def _weather_entity(hass: HomeAssistant, entry_id: str) -> str | None:
    return er.async_get(hass).async_get_entity_id("weather", DOMAIN, f"{entry_id}_weather")


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/stations"})
@callback
def ws_stations(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """List the configured stations and their weather entities."""
    stations = [
        {
            "entry_id": entry.entry_id,
            "title": entry.title,
            "weather_entity": _weather_entity(hass, entry.entry_id),
        }
        for entry in hass.config_entries.async_entries(DOMAIN)
        if entry.state is ConfigEntryState.LOADED
    ]
    connection.send_result(msg["id"], {"stations": stations})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/details", vol.Required("entry_id"): str}
)
@websocket_api.async_response
async def ws_details(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Recent observations, normals, air quality forecast and learning statistics."""
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    if entry is None or entry.domain != DOMAIN or entry.state is not ConfigEntryState.LOADED:
        connection.send_error(msg["id"], "not_found", "Station not found")
        return
    details = await entry.runtime_data.async_details()
    details["weather_entity"] = _weather_entity(hass, entry.entry_id)
    connection.send_result(msg["id"], details)
