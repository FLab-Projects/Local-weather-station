"""Zambretti forecaster (Negretti & Zambra, 1915).

A barometer-based short-range (~6-12 h) forecast using sea-level pressure,
its 3-hour tendency, the season and (optionally) the wind direction.
This follows the widely used "beteljuice" digital implementation of the dial.
"""

from __future__ import annotations

from dataclasses import dataclass
import math

# The 26 dial windows A..Z, from best to worst weather.
FORECAST_KEYS: tuple[str, ...] = (
    "settled_fine",  # A
    "fine_weather",  # B
    "becoming_fine",  # C
    "fine_becoming_less_settled",  # D
    "fine_possible_showers",  # E
    "fairly_fine_improving",  # F
    "fairly_fine_showers_early",  # G
    "fairly_fine_showery_later",  # H
    "showery_early_improving",  # I
    "changeable_mending",  # J
    "fairly_fine_showers_likely",  # K
    "unsettled_clearing_later",  # L
    "unsettled_probably_improving",  # M
    "showery_bright_intervals",  # N
    "showery_becoming_less_settled",  # O
    "changeable_some_rain",  # P
    "unsettled_short_fine_intervals",  # Q
    "unsettled_rain_later",  # R
    "unsettled_some_rain",  # S
    "mostly_very_unsettled",  # T
    "occasional_rain_worsening",  # U
    "rain_at_times_very_unsettled",  # V
    "rain_at_frequent_intervals",  # W
    "rain_very_unsettled",  # X
    "stormy_may_improve",  # Y
    "stormy_much_rain",  # Z
)

# Rough chance of precipitation in the next ~12 h for each window.
PRECIP_CHANCE: tuple[float, ...] = (
    0.05,
    0.05,
    0.10,
    0.15,
    0.25,
    0.15,
    0.30,
    0.35,
    0.40,
    0.35,
    0.45,
    0.45,
    0.45,
    0.55,
    0.60,
    0.60,
    0.55,
    0.60,
    0.65,
    0.70,
    0.75,
    0.80,
    0.85,
    0.90,
    0.85,
    0.90,
)

# Sky for each window when no precipitation is falling.
SKY: tuple[str, ...] = (
    "sunny",
    "sunny",
    "sunny",
    "partlycloudy",
    "partlycloudy",
    "partlycloudy",
    "partlycloudy",
    "partlycloudy",
    "cloudy",
    "cloudy",
    "partlycloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
    "cloudy",
)

STORMY = frozenset({24, 25})

# Index into FORECAST_KEYS for each of the 22 pressure bands (low → high pressure).
_RISE = (25, 25, 25, 24, 24, 19, 16, 12, 11, 9, 8, 6, 5, 2, 1, 1, 0, 0, 0, 0, 0, 0)
_STEADY = (25, 25, 25, 25, 25, 25, 23, 23, 22, 18, 15, 13, 10, 4, 1, 1, 0, 0, 0, 0, 0, 0)
_FALL = (25, 25, 25, 25, 25, 25, 25, 25, 23, 23, 21, 20, 17, 14, 7, 3, 1, 1, 1, 0, 0, 0)

_BARO_BOTTOM = 950.0
_BARO_TOP = 1050.0
_RANGE = _BARO_TOP - _BARO_BOTTOM

# Wind correction in % of the dial range, for 16 compass points starting at N (northern hemisphere).
_WIND_ADJ = (6, 5, 5, 2, -0.5, -2, -5, -8.5, -12, -10, -6, -4.5, -3, -0.5, 1.5, 3)

TREND_THRESHOLD = 1.6  # hPa / 3 h


@dataclass(frozen=True, slots=True)
class ZambrettiResult:
    index: int
    trend: str  # rising | steady | falling

    @property
    def key(self) -> str:
        return FORECAST_KEYS[self.index]

    @property
    def letter(self) -> str:
        return chr(ord("A") + self.index)

    @property
    def precip_chance(self) -> float:
        return PRECIP_CHANCE[self.index]

    @property
    def sky(self) -> str:
        return SKY[self.index]

    @property
    def stormy(self) -> bool:
        return self.index in STORMY


def zambretti(
    slp_hpa: float,
    change_3h: float | None,
    month: int,
    southern_hemisphere: bool = False,
    wind_bearing: float | None = None,
) -> ZambrettiResult:
    """Return the Zambretti forecast for the given barometric situation."""
    if change_3h is None or abs(change_3h) < TREND_THRESHOLD:
        trend = "steady"
    elif change_3h > 0:
        trend = "rising"
    else:
        trend = "falling"

    summer = 4 <= month <= 9
    if southern_hemisphere:
        summer = not summer

    pressure = slp_hpa
    if wind_bearing is not None and not math.isnan(wind_bearing):
        bearing = wind_bearing % 360
        if southern_hemisphere:
            bearing = (bearing + 180) % 360
        point = int((bearing + 11.25) // 22.5) % 16
        pressure += _WIND_ADJ[point] / 100.0 * _RANGE

    if trend == "rising" and summer:
        pressure += 7 / 100.0 * _RANGE
    elif trend == "falling" and not summer:
        pressure -= 7 / 100.0 * _RANGE

    pressure = min(max(pressure, _BARO_BOTTOM), _BARO_TOP - 0.01)
    band = int((pressure - _BARO_BOTTOM) / (_RANGE / 22.0))
    band = min(max(band, 0), 21)

    table = {"rising": _RISE, "falling": _FALL}.get(trend, _STEADY)
    return ZambrettiResult(index=table[band], trend=trend)
