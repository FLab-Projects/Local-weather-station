"""Local Weather Station — a fully local forecast built from your own weather station.

With ❤️ by f1x6r
SPDX-License-Identifier: BSD-3-Clause
"""

from __future__ import annotations

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv, issue_registry as ir
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN
from .coordinator import LWSConfigEntry, LWSCoordinator
from .frontend import async_setup_frontend
from .websocket import async_setup_websocket

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

PLATFORMS: list[Platform] = [
    Platform.WEATHER,
    Platform.SENSOR,
    Platform.NUMBER,
    Platform.SWITCH,
    Platform.BUTTON,
]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up the frontend (card, badge, sidebar app) and the WebSocket API."""
    async_setup_websocket(hass)
    await async_setup_frontend(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: LWSConfigEntry) -> bool:
    """Set up the integration from a config entry."""
    coordinator = LWSCoordinator(hass, entry)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: LWSConfigEntry) -> bool:
    """Unload a config entry."""
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        await entry.runtime_data.async_shutdown()
    return unloaded


async def _async_update_listener(hass: HomeAssistant, entry: LWSConfigEntry) -> None:
    """Apply changed options: reload when sources changed, otherwise update live."""
    coordinator = entry.runtime_data
    if coordinator.sources_changed():
        await hass.config_entries.async_reload(entry.entry_id)
    else:
        await coordinator.async_apply_settings()


async def async_remove_entry(hass: HomeAssistant, entry: LWSConfigEntry) -> None:
    """Clean up repair issues of a removed station."""
    ir.async_delete_issue(hass, DOMAIN, f"no_state_class_{entry.entry_id}")
