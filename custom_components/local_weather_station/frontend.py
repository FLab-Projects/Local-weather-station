"""The frontend: the weather card and badge on every dashboard, and the sidebar app.

Everything in frontend/ is plain JavaScript without a build step, served from
one static path. The modules import each other by relative URLs, so they are
served without long-lived cache headers (browsers revalidate them by ETag);
the entry points carry a hash of all files so an update is picked up at once.
"""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path

from homeassistant.core import CoreState, HomeAssistant
from homeassistant.helpers import issue_registry as ir
from homeassistant.loader import async_get_integration

from .const import (
    CARD_URL,
    DOMAIN,
    PANEL_MODULE,
    PANEL_URL_PATH,
    PANEL_WEBCOMPONENT,
    RESTART_ISSUE,
    STATIC_URL,
)

_LOGGER = logging.getLogger(__name__)

FRONTEND_DIR = Path(__file__).parent / "frontend"


def _frontend_hash() -> str:
    digest = hashlib.sha256()
    for path in sorted(FRONTEND_DIR.glob("*.js")):
        digest.update(path.read_bytes())
    return digest.hexdigest()[:12]


async def async_setup_frontend(hass: HomeAssistant) -> None:
    """Serve the frontend files, load the card everywhere and add the sidebar app."""
    if getattr(hass, "http", None) is None:
        return  # no web server (some test setups)
    from homeassistant.components.http import StaticPathConfig

    try:
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL, str(FRONTEND_DIR), cache_headers=False)]
        )
    except RuntimeError:
        return  # already registered (the integration was reloaded)
    if "frontend" not in hass.config.components:
        _LOGGER.debug("Frontend not loaded; add %s as a dashboard resource manually", CARD_URL)
        return
    from homeassistant.components import panel_custom
    from homeassistant.components.frontend import add_extra_js_url

    version = await hass.async_add_executor_job(_frontend_hash)
    integration = await async_get_integration(hass, DOMAIN)
    add_extra_js_url(hass, f"{CARD_URL}?v={version}")
    russian = (hass.config.language or "").startswith("ru")
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_WEBCOMPONENT,
        sidebar_title="Погода" if russian else "Weather",
        sidebar_icon="mdi:weather-partly-cloudy",
        module_url=f"{STATIC_URL}/{PANEL_MODULE}?v={version}",
        require_admin=False,
        config={"version": str(integration.version or ""), "asset_version": version},
    )
    async_restart_hint(hass)


def async_restart_hint(hass: HomeAssistant) -> None:
    """Suggest one restart when the frontend was registered while Home Assistant ran.

    Dashboards that are already open (and the card and badge pickers) only learn
    about new frontend modules on a full load, so the first setup without a
    restart may not show the card. Set up during start-up, it is there at once.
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
