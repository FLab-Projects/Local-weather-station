"""Self-verification: the forecaster checks its own past forecasts against what the
station actually measured and learns a systematic correction per lead time.

This is a small, local version of what weather services call Model Output Statistics.
"""

from __future__ import annotations

import itertools
from typing import Any

HOUR = 3600
VERIFY_HORIZONS: tuple[int, ...] = (1, 3, 6, 12, 24, 48, 72, 120, 168)
LEARN_VARS: tuple[str, ...] = ("temp", "rh", "slp")
EMA_ALPHA = 0.05  # ~20 verifications of memory once warmed up
MIN_SAMPLES = 12  # do not correct before this many verifications
SHRINK = 30  # bias is scaled by n / (n + SHRINK)


def _empty_stats() -> dict[str, dict[int, dict[str, Any]]]:
    return {
        var: {h: {"bias": 0.0, "mae": None, "mae_raw": None, "n": 0} for h in VERIFY_HORIZONS}
        for var in LEARN_VARS
    }


class Learner:
    """Stores issued forecasts and running error statistics."""

    def __init__(self) -> None:
        # issue hour ts -> horizon -> var -> (raw, shown)
        self.pending: dict[int, dict[int, dict[str, tuple[float, float]]]] = {}
        self.stats = _empty_stats()

    # --------------------------------------------------------------- persist
    def as_dict(self) -> dict[str, Any]:
        return {
            "pending": {
                str(ts): {
                    str(h): {v: list(pair) for v, pair in vals.items()} for h, vals in hs.items()
                }
                for ts, hs in self.pending.items()
            },
            "stats": {
                var: {str(h): dict(s) for h, s in hs.items()} for var, hs in self.stats.items()
            },
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any] | None) -> Learner:
        learner = cls()
        if not data:
            return learner
        try:
            for ts, hs in data.get("pending", {}).items():
                learner.pending[int(ts)] = {
                    int(h): {v: (float(p[0]), float(p[1])) for v, p in vals.items()}
                    for h, vals in hs.items()
                }
            for var, hs in data.get("stats", {}).items():
                if var not in learner.stats:
                    continue
                for h, s in hs.items():
                    if int(h) in learner.stats[var]:
                        learner.stats[var][int(h)].update(s)
        except (TypeError, ValueError, KeyError, IndexError):
            return cls()
        return learner

    def reset(self) -> None:
        self.pending.clear()
        self.stats = _empty_stats()

    # ----------------------------------------------------------------- learn
    def record(self, issue_ts: int, values: dict[int, dict[str, tuple[float, float]]]) -> None:
        """Remember a forecast issued at ``issue_ts`` (start of hour)."""
        if values:
            self.pending[int(issue_ts)] = values

    def verify(self, hour_ts: int, observed: dict[str, float | None]) -> int:
        """Compare all forecasts valid for ``hour_ts`` with the observation."""
        checked = 0
        for issue_ts in list(self.pending):
            entry = self.pending[issue_ts]
            lead, rest = divmod(hour_ts - issue_ts, HOUR)
            if rest == 0 and lead in entry:
                for var, (raw, shown) in entry.pop(lead).items():
                    obs = observed.get(var)
                    if obs is None:
                        continue
                    self._update(var, lead, raw - obs, shown - obs)
                    checked += 1
            if not entry or hour_ts - issue_ts > (VERIFY_HORIZONS[-1] + 2) * HOUR:
                self.pending.pop(issue_ts, None)
        return checked

    def _update(self, var: str, lead: int, err_raw: float, err_shown: float) -> None:
        stat = self.stats[var][lead]
        n = stat["n"]
        alpha = max(EMA_ALPHA, 1.0 / (n + 1))
        stat["bias"] = (1 - alpha) * stat["bias"] + alpha * err_raw
        for key, err in (("mae", abs(err_shown)), ("mae_raw", abs(err_raw))):
            prev = stat[key]
            stat[key] = abs(err) if prev is None else (1 - alpha) * prev + alpha * err
        stat["n"] = n + 1

    # ----------------------------------------------------------------- query
    def _effective_bias(self, var: str, lead: int) -> float | None:
        stat = self.stats[var][lead]
        if stat["n"] < MIN_SAMPLES:
            return None
        return stat["bias"] * stat["n"] / (stat["n"] + SHRINK)

    def bias(self, var: str, lead: int) -> float:
        """Learned bias (forecast − observed) for any lead time, linearly interpolated."""
        if var not in self.stats:
            return 0.0
        points = [
            (h, b) for h in VERIFY_HORIZONS if (b := self._effective_bias(var, h)) is not None
        ]
        if not points:
            return 0.0
        if lead <= points[0][0]:
            return points[0][1]
        if lead >= points[-1][0]:
            return points[-1][1]
        for (h0, b0), (h1, b1) in itertools.pairwise(points):
            if h0 <= lead <= h1:
                return b0 + (b1 - b0) * (lead - h0) / (h1 - h0)
        return 0.0

    def mae(self, var: str, lead: int, raw: bool = False) -> float | None:
        stat = self.stats.get(var, {}).get(lead)
        if not stat or stat["n"] < 3:
            return None
        return stat["mae_raw" if raw else "mae"]

    def samples(self, var: str, lead: int) -> int:
        return self.stats.get(var, {}).get(lead, {}).get("n", 0)
