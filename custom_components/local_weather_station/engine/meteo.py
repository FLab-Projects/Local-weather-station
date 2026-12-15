"""Basic meteorological formulas.

Pure Python, no Home Assistant imports, so the engine can be tested on its own.
All temperatures are in °C, pressures in hPa, relative humidity in %.
"""

from __future__ import annotations

import math

# Magnus coefficients (Alduchov & Eskridge, 1996) — accurate to ~0.1 °C in -40..50 °C.
_MAGNUS_A = 17.625
_MAGNUS_B = 243.04


def sea_level_pressure(station_hpa: float, temp_c: float, altitude_m: float) -> float:
    """Reduce station pressure to mean sea level (hypsometric formula, ICAO lapse rate)."""
    if not altitude_m:
        return station_hpa
    lapse = 0.0065 * altitude_m
    return station_hpa * (1.0 - lapse / (temp_c + lapse + 273.15)) ** -5.257


def saturation_vapor_pressure(temp_c: float) -> float:
    """Saturation vapour pressure over water, hPa."""
    return 6.1094 * math.exp(_MAGNUS_A * temp_c / (temp_c + _MAGNUS_B))


def dew_point(temp_c: float, rh: float) -> float:
    """Dew point, °C."""
    rh = min(100.0, max(0.1, rh))
    gamma = math.log(rh / 100.0) + _MAGNUS_A * temp_c / (_MAGNUS_B + temp_c)
    return _MAGNUS_B * gamma / (_MAGNUS_A - gamma)


def absolute_humidity(temp_c: float, rh: float) -> float:
    """Absolute humidity, g/m³."""
    vapour = saturation_vapor_pressure(temp_c) * min(100.0, max(0.0, rh)) / 100.0
    return 216.7 * vapour / (temp_c + 273.15)


def apparent_temperature(temp_c: float, rh: float, wind_ms: float | None = None) -> float:
    """Apparent ("feels like") temperature in the shade, °C.

    Steadman's formula as used by the Australian Bureau of Meteorology.
    Without a wind sensor a light breeze of 1 m/s is assumed.
    """
    wind = 1.0 if wind_ms is None else max(0.0, wind_ms)
    vapour = rh / 100.0 * 6.105 * math.exp(17.27 * temp_c / (237.7 + temp_c))
    return temp_c + 0.33 * vapour - 0.70 * wind - 4.00


def linear_slope_per_hour(samples: list[tuple[float, float]]) -> float | None:
    """Least-squares slope (units per hour) of (timestamp_s, value) samples."""
    n = len(samples)
    if n < 3:
        return None
    t0 = samples[0][0]
    xs = [(t - t0) / 3600.0 for t, _ in samples]
    ys = [v for _, v in samples]
    mx = sum(xs) / n
    my = sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    if sxx <= 0:
        return None
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=False))
    return sxy / sxx


PRESSURE_TREND_STATES = ("falling_fast", "falling", "steady", "rising", "rising_fast")


def pressure_trend(change_3h: float | None) -> str | None:
    """Classify a 3-hour pressure change (hPa) the way barometers and synoptic codes do."""
    if change_3h is None:
        return None
    if change_3h <= -3.5:
        return "falling_fast"
    if change_3h <= -1.0:
        return "falling"
    if change_3h < 1.0:
        return "steady"
    if change_3h < 3.5:
        return "rising"
    return "rising_fast"
