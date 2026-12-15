"""Local Weather Station — a fully local forecast built from your own weather station.

With ❤️ by f1x6r
SPDX-License-Identifier: BSD-3-Clause
"""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.const import Platform
from homeassistant.core import CoreState, HomeAssistant
from homeassistant.helpers import config_validation as cv, issue_registry as ir
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .const import CARD_URL, DOMAIN, RESTART_ISSUE, VERSION
from .coordinator import LWSConfigEntry, LWSCoordinator

_LOGGER = logging.getLogger(__name__)
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

PLATFORMS: list[Platform] = [
    Platform.WEATHER,
    Platform.SENSOR,
    Platform.NUMBER,
    Platform.SWITCH,
    Platform.BUTTON,
]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the bundled Lovelace card and load it on every dashboard automatically."""
    await _async_register_card(hass)
    return True


async def _async_register_card(hass: HomeAssistant) -> None:
    if getattr(hass, "http", None) is None:
        return  # no web server (e.g. some test setups)
    from homeassistant.components.http import StaticPathConfig

    path = Path(__file__).parent / "frontend" / "local-weather-card.js"
    try:
        await hass.http.async_register_static_paths([StaticPathConfig(CARD_URL, str(path), True)])
    except RuntimeError:
        return  # already registered (integration reloaded)
    if "frontend" in hass.config.components:
        from homeassistant.components.frontend import add_extra_js_url

        # The manifest version (stamped by the release workflow) busts browser caches.
        integration = await async_get_integration(hass, DOMAIN)
        add_extra_js_url(hass, f"{CARD_URL}?v={integration.version or VERSION}")
        _async_restart_hint(hass)
    else:
        _LOGGER.debug("Frontend not loaded; add %s as a dashboard resource manually", CARD_URL)


def _async_restart_hint(hass: HomeAssistant) -> None:
    """Suggest one restart when the card was registered while Home Assistant was running.

    Dashboards that are already open (and the card picker) only learn about new
    frontend modules on a full load, so the first setup without a restart may not
    show the card. Set up during start-up, the card is there from the first page.
    """
    if hass.state is CoreState.running:
        ir.async_create_issue(
            hass,
            DOMAIN,
            RESTART_ISSUE,
            is_fixable=True,
            severity=ir.IssueSeverity.WARNING,
            translation_key=RESTART_ISSUE,
        )
    else:
        ir.async_delete_issue(hass, DOMAIN, RESTART_ISSUE)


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
