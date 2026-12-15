"""Air quality indices from particulate matter (µg/m³)."""

from __future__ import annotations

EU_LEVELS: tuple[str, ...] = (
    "good",
    "fair",
    "moderate",
    "poor",
    "very_poor",
    "extremely_poor",
)

# European Air Quality Index (EEA) band upper limits.
_EU_PM25 = (10, 20, 25, 50, 75)
_EU_PM10 = (20, 40, 50, 100, 150)

# US EPA AQI breakpoints (PM2.5 as revised in 2024).
_US_PM25 = (
    (0.0, 9.0, 0, 50),
    (9.1, 35.4, 51, 100),
    (35.5, 55.4, 101, 150),
    (55.5, 125.4, 151, 200),
    (125.5, 225.4, 201, 300),
    (225.5, 325.4, 301, 500),
)
_US_PM10 = (
    (0, 54, 0, 50),
    (55, 154, 51, 100),
    (155, 254, 101, 150),
    (255, 354, 151, 200),
    (355, 424, 201, 300),
    (425, 604, 301, 500),
)


def _eu_band(value: float, limits: tuple[float, ...]) -> int:
    for idx, limit in enumerate(limits):
        if value <= limit:
            return idx
    return len(limits)


def eu_level(pm25: float | None, pm10: float | None) -> str | None:
    """European AQI level; the worst pollutant decides."""
    bands = []
    if pm25 is not None:
        bands.append(_eu_band(pm25, _EU_PM25))
    if pm10 is not None:
        bands.append(_eu_band(pm10, _EU_PM10))
    if not bands:
        return None
    return EU_LEVELS[max(bands)]


def _us_sub_index(value: float, table, decimals: int) -> int:
    value = round(max(0.0, value), decimals)
    for c_lo, c_hi, i_lo, i_hi in table:
        if value <= c_hi:
            value = max(value, c_lo)
            return round((i_hi - i_lo) / (c_hi - c_lo) * (value - c_lo) + i_lo)
    return 500


def us_aqi(pm25: float | None, pm10: float | None) -> tuple[int, str] | None:
    """US AQI value and the dominant pollutant."""
    parts: list[tuple[int, str]] = []
    if pm25 is not None:
        parts.append((_us_sub_index(pm25, _US_PM25, 1), "pm25"))
    if pm10 is not None:
        parts.append((_us_sub_index(pm10, _US_PM10, 0), "pm10"))
    if not parts:
        return None
    return max(parts)
