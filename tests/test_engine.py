"""Engine tests (no Home Assistant needed beyond imports)."""

from datetime import datetime
import math
from zoneinfo import ZoneInfo

from custom_components.local_weather_station.engine import aqi, meteo
from custom_components.local_weather_station.engine.forecaster import Forecaster, NowState
from custom_components.local_weather_station.engine.history import HOUR, History
from custom_components.local_weather_station.engine.learner import Learner
from custom_components.local_weather_station.engine.zambretti import zambretti

TZ = ZoneInfo("Europe/Moscow")


def test_meteo_formulas():
    assert round(meteo.dew_point(20, 50), 1) == 9.3
    assert round(meteo.sea_level_pressure(1000, 10, 150), 1) == 1018.2
    assert meteo.pressure_trend(-2) == "falling"
    assert meteo.pressure_trend(0.2) == "steady"


def test_zambretti_extremes():
    assert zambretti(1035, 0.0, 7).letter == "A"
    assert zambretti(975, -5.0, 1).letter == "Z"
    assert zambretti(1000, -3.0, 12).precip_chance >= 0.7


def test_aqi():
    assert aqi.eu_level(18, 45) == "moderate"
    assert aqi.us_aqi(12.0, 40) == (56, "pm25")
    assert aqi.us_aqi(None, None) is None


def test_forecast_without_history():
    now = datetime(2026, 12, 15, 14, 0, tzinfo=TZ).timestamp()
    state = NowState(temp=-3, rh=88, slp=1006, dp3=-2.2)
    result = Forecaster(None).run(state, now, TZ, zambretti(1006, -2.2, 12), lambda ts: True)
    assert len(result.hourly) == 168
    assert 1 <= len(result.daily) <= 7
    assert result.hourly[0].condition in {"snowy", "snowy-rainy", "cloudy"}


def test_forecast_with_history_follows_diurnal_cycle():
    now = datetime(2026, 7, 15, 6, 0, tzinfo=TZ).timestamp()
    start = int(now) // HOUR * HOUR - 40 * 24 * HOUR
    raw = {
        "temp": [],
        "rh": [],
        "pressure": [],
    }
    for i in range(40 * 24):
        ts = start + i * HOUR
        hour = datetime.fromtimestamp(ts, TZ).hour
        raw["temp"].append((ts, 18 + 6 * math.sin(2 * math.pi * (hour - 9) / 24)))
        raw["rh"].append((ts, 70 - 15 * math.sin(2 * math.pi * (hour - 9) / 24)))
        raw["pressure"].append((ts, 1000.0))
    history = History.build(raw, TZ, 150, False)
    state = NowState(temp=13, rh=84, slp=1018, dp3=0.0)
    result = Forecaster(history).run(state, now, TZ, zambretti(1018, 0.0, 7), lambda ts: True)
    temps = [h.temp for h in result.hourly[:24]]
    assert max(temps) - min(temps) > 8  # follows the learned day/night cycle
    assert result.daily[1].temp_max > result.daily[1].temp_min + 8


def test_learner_corrects_bias_and_roundtrips():
    learner = Learner()
    base = 1_800_000_000 // HOUR * HOUR
    for k in range(60):
        learner.record(base + k * HOUR, {1: {"temp": (5.0, 5.0)}})
        learner.verify(base + (k + 1) * HOUR, {"temp": 3.0})
    assert 1.2 < learner.bias("temp", 1) < 2.0
    assert Learner.from_dict(learner.as_dict()).bias("temp", 1) == learner.bias("temp", 1)
    assert Learner.from_dict({"garbage": 1}).bias("temp", 1) == 0.0
