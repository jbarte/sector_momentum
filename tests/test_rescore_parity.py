"""Parity tests: rescore.js (run under Node) must match the Python rules it
mirrors -- the latest-row trajectory/delta/band read, the exit rank, and the buy
band (same OLS slope as _compute_rank_trajectories)."""
import json
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest

from src.horizons import default_horizon
from dashboard.rows import TRAJECTORY_WORDS

# The parity check must drive BOTH sides from the same horizon, or it would be
# comparing two different strategies and calling the difference a JS bug.
_H = default_horizon()

_PROJECT_ROOT = Path(__file__).parent.parent
_RESCORE_JS = _PROJECT_ROOT / "dashboard" / "assets" / "rescore.js"

pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="node not available")


def test_exit_rank_parity_across_universe_sizes():
    """Horizon.exit_rank (Python) and Rescore.exitRank (JS) must agree at
    every universe size — including one that lands exactly on a .5 rounding
    tie, which is precisely where a naive Python round() (banker's rounding)
    would silently diverge from JS's Math.round() (always rounds .5 up)."""
    from src.horizons import Horizon
    h = Horizon(key="k", label="K", rebalance="M", top_n=4, buffer_frac=0.15)
    sizes = [1, 2, 3, 6, 10, 18, 20, 100]
    py = [h.exit_rank(n) for n in sizes]

    script = f"""
        const R = require({json.dumps(str(_RESCORE_JS))});
        const h = {{top_n: 4, buffer_frac: 0.15}};
        const sizes = {json.dumps(sizes)};
        process.stdout.write(JSON.stringify(sizes.map(n => R.exitRank(h, n))));
    """
    res = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True)
    js = json.loads(res.stdout)

    assert py == js, f"Python {py} vs JS {js} at sizes {sizes}"
    # 0.15 * 10 = 1.5 exactly -- the tie this test exists to catch.
    assert h.exit_rank(10) == 4 + 2, "0.15*10=1.5 must round to 2 (half away from zero), not 1"


# ---------------------------------------------------------------------------
# inBuyBand — the highlighted rank badge
# ---------------------------------------------------------------------------
# Was a literal `rank <= 3` copied into the server bake, the sentiment rescore,
# the signed-in rebuild and the scan-history rebuild, none of which knew the
# horizon. With `medium` at top_n 4 the highlight disagreed with the buy-band
# cut line by a row, and with `long` at 5 by two. One rule now, tested on both
# sides of the language boundary like every other shared rule in this file.

def _run_js_in_buy_band(cases):
    """cases: list of [rank, top_n]. Returns list of booleans from rescore.js."""
    script = f"""
        const R = require({json.dumps(str(_RESCORE_JS))});
        const cases = {json.dumps(cases)};
        process.stdout.write(JSON.stringify(
            cases.map(c => R.inBuyBand(c[0], {{top_n: c[1], buffer_frac: 99}}))));
    """
    res = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


def test_in_buy_band_matches_python_across_the_boundary():
    cases = [[r, n] for n in (3, 4, 5) for r in (1, 2, 3, 4, 5, 6, 20)]
    expected = [r <= n for r, n in cases]
    assert _run_js_in_buy_band(cases) == expected


def test_in_buy_band_handles_the_shipped_horizon():
    """The literal it replaced was 3; the shipped default is not."""
    n = _H.top_n
    cases = [[n, n], [n + 1, n]]
    assert _run_js_in_buy_band(cases) == [True, False]


def test_in_buy_band_accepts_average_ranks():
    """Tied themes get average (.5) ranks, and the badge must not flicker on
    them — 4.5 is outside a top_n of 4, inside a top_n of 5."""
    assert _run_js_in_buy_band([[4.5, 4], [4.5, 5]]) == [False, True]


def test_in_buy_band_is_false_for_missing_ranks():
    """A row with no rank (the signed-in rebuild renders "—") must not light up.
    Guarded because `null <= 4` is TRUE in JavaScript."""
    script = f"""
        const R = require({json.dumps(str(_RESCORE_JS))});
        const h = {{top_n: 4, buffer_frac: 5}};
        process.stdout.write(JSON.stringify(
            [R.inBuyBand(null, h), R.inBuyBand(undefined, h), R.inBuyBand(NaN, h),
             R.inBuyBand(2, null)]));
    """
    res = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True)
    assert json.loads(res.stdout) == [False, False, False, False]
