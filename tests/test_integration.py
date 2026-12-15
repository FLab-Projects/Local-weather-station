"""End-to-end tests inside a real Home Assistant instance."""

from datetime import timedelta
import math

from homeassistant.components.recorder.models import StatisticMeanType
from homeassistant.components.recorder.statistics import async_import_statistics
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.components.recorder.common import (
    async_wait_recording_done,
)

from custom_components.local_weather_station.const import DOMAIN

SOURCES = {
    "temperature": ("sensor.ws_temperature", "°C", "temperature", "temperature"),
    "humidity": ("sensor.ws_humidity", "%", "humidity", None),
    "pressure": ("sensor.ws_pressure", "mmHg", "atmospheric_pressure", "pressure"),
    "pm25": ("sensor.ws_pm25", "µg/m³", "pm25", None),
}


def _set_states(hass: HomeAssistant, temp=-4.0, rh=86.0, p_mmhg=752.0, pm25=14.0) -> None:
    values = {"temperature": temp, "humidity": rh, "pressure": p_mmhg, "pm25": pm25}
    for key, (entity_id, unit, device_class, _) in SOURCES.items():
        hass.states.async_set(
            entity_id,
            str(values[key]),
            {
                "unit_of_measurement": unit,
                "device_class": device_class,
                "state_class": "measurement",
            },
        )


async def _import_history(hass: HomeAssistant, days: int = 60) -> None:
    end = dt_util.utcnow().replace(minute=0, second=0, microsecond=0) - timedelta(hours=1)
    start = end - timedelta(days=days)
    for key, (entity_id, unit, _, unit_class) in SOURCES.items():
        rows = []
        t = start
        i = 0
        while t <= end:
            hour = dt_util.as_local(t).hour
            synoptic = 6 * math.sin(2 * math.pi * i / (5.5 * 24))
            value = {
                "temperature": -3 + 3 * math.sin(2 * math.pi * (hour - 9) / 24) - 0.3 * synoptic,
                "humidity": 85 - 8 * math.sin(2 * math.pi * (hour - 9) / 24) - synoptic,
                "pressure": (1013 + synoptic - 18) * 0.750062,  # station pressure in mmHg
                "pm25": 12 + 0.5 * synoptic,
            }[key]
            rows.append({"start": t, "mean": value, "min": value, "max": value})
            t += timedelta(hours=1)
            i += 1
        async_import_statistics(
            hass,
            {
                "mean_type": StatisticMeanType.ARITHMETIC,
                "has_sum": False,
                "name": None,
                "source": "recorder",
                "statistic_id": entity_id,
                "unit_class": unit_class,
                "unit_of_measurement": unit,
            },
            rows,
        )
    await async_wait_recording_done(hass)


async def _start_flow(hass: HomeAssistant, name: str, filtered: bool = True):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "user"
    return await hass.config_entries.flow.async_configure(
        result["flow_id"], {"name": name, "filter_device_class": filtered}
    )


async def _setup(hass: HomeAssistant):
    _set_states(hass)
    await _import_history(hass)
    result = await _start_flow(hass, "Local Weather Station")
    assert result["step_id"] == "sources"
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "temperature": "sensor.ws_temperature",
            "humidity": "sensor.ws_humidity",
            "pressure": "sensor.ws_pressure",
            "pm25": "sensor.ws_pm25",
        },
    )
    assert result["step_id"] == "settings"
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"altitude": 150, "pressure_is_sea_level": False, "history_days": 365}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    return result["result"]


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_full_setup(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED

    weather = hass.states.get("weather.local_weather_station")
    assert weather is not None
    assert weather.state not in ("unavailable", "unknown")
    assert 1000 < weather.attributes["pressure"] < 1030  # mmHg station → hPa sea level
    assert weather.attributes["model_status"] == "ready"

    response = await hass.services.async_call(
        "weather",
        "get_forecasts",
        {"entity_id": "weather.local_weather_station", "type": "daily"},
        blocking=True,
        return_response=True,
    )
    daily = response["weather.local_weather_station"]["forecast"]
    assert 6 <= len(daily) <= 7
    assert all(d["templow"] <= d["temperature"] for d in daily)
    response = await hass.services.async_call(
        "weather",
        "get_forecasts",
        {"entity_id": "weather.local_weather_station", "type": "hourly"},
        blocking=True,
        return_response=True,
    )
    assert len(response["weather.local_weather_station"]["forecast"]) == 168

    assert hass.states.get("sensor.local_weather_station_model_status").state == "ready"
    assert float(hass.states.get("sensor.local_weather_station_history_depth").state) >= 59
    assert hass.states.get("sensor.local_weather_station_air_quality_eu").state == "fair"
    assert hass.states.get("sensor.local_weather_station_pm2_5_forecast_24_h").state not in (
        "unknown",
        "unavailable",
    )
    assert hass.states.get("sensor.local_weather_station_barometric_forecast").state != "unknown"

    # Live settings: no reload, coordinator keeps state
    coordinator = entry.runtime_data
    await hass.services.async_call(
        "number",
        "set_value",
        {"entity_id": "number.local_weather_station_altitude", "value": 300},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert entry.runtime_data is coordinator
    assert entry.options["altitude"] == 300
    assert hass.states.get("number.local_weather_station_altitude").state == "300.0"

    await hass.services.async_call(
        "switch",
        "turn_off",
        {"entity_id": "switch.local_weather_station_self_correction"},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert entry.options["self_correction"] is False

    await hass.services.async_call(
        "button",
        "press",
        {"entity_id": "button.local_weather_station_rebuild_model"},
        blocking=True,
    )
    await hass.services.async_call(
        "button",
        "press",
        {"entity_id": "button.local_weather_station_reset_learning"},
        blocking=True,
    )
    await hass.async_block_till_done()

    # Sensor value change flows through
    _set_states(hass, temp=-10.0)
    await hass.async_block_till_done()
    await coordinator.async_refresh()
    assert hass.states.get("weather.local_weather_station").attributes["temperature"] == -10.0

    # Options flow: changing sources reloads
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.MENU
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "sources_all"}
    )
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "sources"
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "temperature": "sensor.ws_temperature",
            "humidity": "sensor.ws_humidity",
            "pressure": "sensor.ws_pressure",
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    assert entry.runtime_data is not coordinator
    # PM sensors were removed from the station, so their entities are gone too
    assert hass.states.get("sensor.local_weather_station_air_quality_eu") is None
    assert hass.states.get("sensor.local_weather_station_dew_point") is not None

    # Settings via the options menu
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "settings"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "altitude": 200,
            "pressure_is_sea_level": False,
            "history_days": 400,
            "self_correction": True,
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert entry.options["history_days"] == 400
    assert entry.options["self_correction"] is True

    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.NOT_LOADED


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_duplicate_and_missing_entity(hass: HomeAssistant) -> None:
    await _setup(hass)
    result = await _start_flow(hass, "x")
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "temperature": "sensor.ws_temperature",
            "humidity": "sensor.ws_humidity",
            "pressure": "sensor.ws_pressure",
        },
    )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "already_configured"


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_works_without_history(hass: HomeAssistant) -> None:
    _set_states(hass)
    result = await _start_flow(hass, "Fresh")
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "temperature": "sensor.ws_temperature",
            "humidity": "sensor.ws_humidity",
            "pressure": "sensor.ws_pressure",
        },
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"altitude": 150, "pressure_is_sea_level": False, "history_days": 30}
    )
    await hass.async_block_till_done()
    state = hass.states.get("weather.fresh")
    assert state is not None
    assert state.state not in ("unavailable", "unknown")
    assert hass.states.get("sensor.fresh_model_status").state == "no_statistics"


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_self_learning_over_time(hass: HomeAssistant, freezer) -> None:
    from pytest_homeassistant_custom_component.common import async_fire_time_changed

    entry = await _setup(hass)
    coordinator = entry.runtime_data
    for step in range(30):
        freezer.tick(timedelta(hours=1))
        # The station is consistently 2 °C colder than "normal"
        _set_states(hass, temp=-6.0 + 0.1 * (step % 3))
        async_fire_time_changed(hass)
        await hass.async_block_till_done()
        await coordinator.async_refresh()
    assert coordinator.learner.samples("temp", 1) >= 25
    assert coordinator.learner.samples("temp", 24) >= 3
    error = hass.states.get("sensor.local_weather_station_temperature_error_24_h")
    assert error is not None
    assert error.state not in ("unknown", "unavailable")
    # learned state survives a reload
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.learner.samples("temp", 1) >= 25


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_validation_errors(hass: HomeAssistant) -> None:
    _set_states(hass)
    hass.states.async_set("sensor.wrong_unit", "20", {"unit_of_measurement": "°C"})
    hass.states.async_set("sensor.text", "sunny", {})
    result = await _start_flow(hass, "x")
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "temperature": "sensor.ws_temperature",
            "humidity": "sensor.wrong_unit",
            "pressure": "sensor.text",
        },
    )
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"humidity": "invalid_unit", "pressure": "not_numeric"}
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "temperature": "sensor.ws_temperature",
            "humidity": "sensor.ws_humidity",
            "pressure": "sensor.ws_temperature",
        },
    )
    assert result["errors"]["pressure"] == "duplicate_entity"


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_generic_sensors_and_repair_issue(hass: HomeAssistant) -> None:
    """Template/MQTT-style sensors: no device class, no state class, imperial units."""
    from homeassistant.helpers import issue_registry as ir
    from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM

    hass.config.units = US_CUSTOMARY_SYSTEM
    hass.states.async_set("sensor.t", "28.4", {"unit_of_measurement": "°F"})
    hass.states.async_set("sensor.h", "80", {"unit_of_measurement": "%"})
    hass.states.async_set("sensor.p", "29.70", {"unit_of_measurement": "inHg"})
    hass.states.async_set(
        "sensor.rain", "0.02", {"unit_of_measurement": "in", "state_class": "total_increasing"}
    )
    hass.states.async_set("sensor.wind_dir", "NNE", {})
    result = await _start_flow(hass, "Backyard", filtered=False)
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "temperature": "sensor.t",
            "humidity": "sensor.h",
            "pressure": "sensor.p",
            "precipitation": "sensor.rain",
            "wind_bearing": "sensor.wind_dir",
        },
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"altitude": 50, "pressure_is_sea_level": True, "history_days": 30}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    entry = result["result"]

    weather = hass.states.get("weather.backyard")
    assert weather.state not in ("unknown", "unavailable")
    assert weather.attributes["temperature_unit"] == "°F"
    assert round(weather.attributes["temperature"]) == 28
    assert weather.attributes["wind_bearing"] == 22.5
    assert entry.runtime_data.data.sea_level_pressure == pytest.approx(1005.8, abs=0.2)
    assert (
        hass.states.get("sensor.backyard_pressure_change_3_h").attributes["unit_of_measurement"]
        == "inHg"
    )
    assert (
        hass.states.get("sensor.backyard_temperature_error_24_h").attributes["unit_of_measurement"]
        == "°F"
    )

    issue = ir.async_get(hass).async_get_issue(DOMAIN, f"no_state_class_{entry.entry_id}")
    assert issue is not None
    assert "sensor.t" in issue.translation_placeholders["entities"]
    assert "sensor.rain" not in issue.translation_placeholders["entities"]

    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert ir.async_get(hass).async_get_issue(DOMAIN, f"no_state_class_{entry.entry_id}") is None


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_card_is_served(hass: HomeAssistant, hass_client) -> None:
    """The bundled Lovelace card is served by Home Assistant's web server."""
    from homeassistant.setup import async_setup_component

    from custom_components.local_weather_station.const import CARD_URL

    assert await async_setup_component(hass, "http", {})
    assert await async_setup_component(hass, DOMAIN, {})
    client = await hass_client()
    response = await client.get(CARD_URL)
    assert response.status == 200
    body = await response.text()
    assert 'customElements.define("local-weather-card"' in body
    # a second setup (e.g. after a reload) must not fail on the already registered path
    from custom_components.local_weather_station.frontend import (
        async_setup_frontend as _async_register_card,
    )

    await _async_register_card(hass)


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_restart_hint_and_fix_flow(hass: HomeAssistant) -> None:
    """Set up live: a Repairs issue offers one restart; at start-up it is cleared."""
    from homeassistant.core import CoreState
    from homeassistant.helpers import issue_registry as ir
    from pytest_homeassistant_custom_component.common import async_mock_service

    from custom_components.local_weather_station.const import RESTART_ISSUE
    from custom_components.local_weather_station.frontend import (
        async_restart_hint as _async_restart_hint,
    )
    from custom_components.local_weather_station.repairs import async_create_fix_flow

    registry = ir.async_get(hass)
    _async_restart_hint(hass)  # the test instance is running, like a live setup
    issue = registry.async_get_issue(DOMAIN, RESTART_ISSUE)
    assert issue is not None
    assert issue.is_fixable

    restarts = async_mock_service(hass, "homeassistant", "restart")
    flow = await async_create_fix_flow(hass, RESTART_ISSUE, None)
    flow.hass = hass
    result = await flow.async_step_init()
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "confirm"
    result = await flow.async_step_confirm({})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert len(restarts) == 1

    hass.set_state(CoreState.starting)
    _async_restart_hint(hass)
    assert registry.async_get_issue(DOMAIN, RESTART_ISSUE) is None
    hass.set_state(CoreState.running)


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_websocket_api(hass: HomeAssistant, hass_ws_client) -> None:
    """The sidebar app lists stations and gets the detail data over WebSocket."""
    entry = await _setup(hass)
    client = await hass_ws_client(hass)

    await client.send_json_auto_id({"type": f"{DOMAIN}/stations"})
    msg = await client.receive_json()
    assert msg["success"]
    stations = msg["result"]["stations"]
    assert stations == [
        {
            "entry_id": entry.entry_id,
            "title": entry.title,
            "weather_entity": "weather.local_weather_station",
        }
    ]

    await client.send_json_auto_id({"type": f"{DOMAIN}/details", "entry_id": entry.entry_id})
    msg = await client.receive_json()
    assert msg["success"], msg
    details = msg["result"]
    assert details["weather_entity"] == "weather.local_weather_station"
    observed = details["observed"]
    assert 40 <= len(observed) <= 50
    assert observed[-1]["now"] is True
    past = observed[0]
    # station pressure in mmHg comes back as sea-level hPa, °C stays °C
    assert 990 < past["pressure"] < 1040
    assert -10 < past["temperature"] < 5
    assert past["dew_point"] < past["temperature"]
    assert [row["ts"] for row in observed] == sorted(row["ts"] for row in observed)
    assert len(details["normals"]) == 8
    assert details["normals"][0]["high"] >= details["normals"][0]["low"]
    assert details["pm_forecast"]
    assert "pm25" in details["pm_forecast"][0]
    assert details["model"]["history_days"] > 50
    assert details["barometer"]["zambretti"]
    assert details["air"]["eu"]
    assert details["sources"]["pm"] is True
    assert set(details["learning"]) >= {"temperature", "humidity", "pressure"}

    await client.send_json_auto_id({"type": f"{DOMAIN}/details", "entry_id": "nope"})
    msg = await client.receive_json()
    assert not msg["success"]
    assert msg["error"]["code"] == "not_found"


@pytest.mark.usefixtures("auto_enable_custom_integrations")
async def test_panel_is_registered(hass: HomeAssistant, hass_client) -> None:
    """With the frontend loaded the app gets a sidebar entry and its module is served."""
    from unittest.mock import AsyncMock, patch

    from homeassistant.setup import async_setup_component

    from custom_components.local_weather_station.const import STATIC_URL

    assert await async_setup_component(hass, "http", {})
    hass.config.components.add("frontend")
    with (
        patch(
            "homeassistant.components.panel_custom.async_register_panel", new=AsyncMock()
        ) as register,
        patch("homeassistant.components.frontend.add_extra_js_url") as add_js,
    ):
        assert await async_setup_component(hass, DOMAIN, {})
    register.assert_awaited_once()
    kwargs = register.call_args.kwargs
    assert kwargs["frontend_url_path"] == "local-weather"
    assert kwargs["webcomponent_name"] == "local-weather-panel"
    assert kwargs["require_admin"] is False
    assert kwargs["module_url"].startswith(f"{STATIC_URL}/local-weather-panel.js?v=")
    assert add_js.call_args.args[1].startswith(f"{STATIC_URL}/local-weather-card.js?v=")

    client = await hass_client()
    response = await client.get(f"{STATIC_URL}/local-weather-panel.js")
    assert response.status == 200
    assert 'customElements.define("local-weather-panel"' in await response.text()
