"""The Enter/Hold/Exit badge: baked for everyone, and action-aware.

The label depends on the band AND on whether the reader holds the theme. That
rule lives in rescore.js (one writer), so it is exercised here under Node rather
than re-implemented in Python.
"""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest
from tests.page_source import index_source

_PROJECT_ROOT = Path(__file__).parent.parent
_TPL_DIR = _PROJECT_ROOT / "dashboard" / "templates"
_RESCORE_JS = _PROJECT_ROOT / "dashboard" / "assets" / "rescore.js"


# ---------------------------------------------------------------------------
# The baked page
# ---------------------------------------------------------------------------

def _rows():
    """Two rows spanning both badge bands under the default horizon."""
    return [
        {"key": "THEME|Uranium", "theme_id": "THEME-Uranium", "region": "THEME",
         "sector": "Uranium", "ticker": "URA", "rank": 1, "setup": "entry",
         "composite": "1.2", "composite_bar": "", "level_change_bars": "",
         "delta_rank": "—", "arrow": "", "arrow_class": "",
         "trajectory_label": "→", "trajectory_state": "flat",
         "trajectory_word": "flat", "breakdown_html": "",
         "_raw_composite": 1.2, "_raw_change": 0.5, "_raw_level": 1.0},
        {"key": "THEME|Shipping", "theme_id": "THEME-Shipping", "region": "THEME",
         "sector": "Shipping", "ticker": "BOAT", "rank": 17, "setup": "exit",
         "composite": "-1.1", "composite_bar": "", "level_change_bars": "",
         "delta_rank": "—", "arrow": "", "arrow_class": "",
         "trajectory_label": "→", "trajectory_state": "flat",
         "trajectory_word": "flat", "breakdown_html": "",
         "_raw_composite": -1.1, "_raw_change": -0.4, "_raw_level": -1.0},
    ]


def _render_index(**overrides) -> str:
    from tests.test_dashboard_js import _horizon_ctx
    from jinja2 import Environment, FileSystemLoader
    from dashboard.build import register_asset_url

    env = Environment(loader=FileSystemLoader(str(_TPL_DIR)), keep_trailing_newline=True)
    register_asset_url(env)
    env.filters["js_json"] = lambda v: v.replace("</", r"<\/") if isinstance(v, str) else v
    ctx = dict(
        scan_date="2026-08-10", leaderboard_rows=_rows(), cohort_list=[],
        cohorts_json=json.dumps([]), cohort_charts_json=json.dumps({}),
        sentiment_scatter_json=json.dumps({"data": [], "layout": {}}),
        scan_history_json=json.dumps({"scans": [], "scores": {}}),
        signals_list=[], plotly_bundle="assets/plotly.min.js",
        backtest_json=json.dumps({}), backtest_metrics=[], has_backtest=False,
        rotation_json=json.dumps([]), has_rotations=False, has_any_rows=True,
        **_horizon_ctx(),
    )
    ctx.update(overrides)
    return env.get_template("index.html.j2").render(**ctx)


def _leaderboard_row_tags(html: str) -> list[str]:
    return re.findall(r"<tr class=\"leaderboard-row\"[^>]*>", html)


def test_the_build_bakes_the_badge_with_or_without_sign_in():
    """Signed out is the same board: an auth-configured build bakes the badges a
    local one does. applyHorizonBadges() then rewrites them from holdings -- see
    test_unknown_holdings_falls_back_to_the_band_not_to_silence."""
    for auth in (None, {"url": "https://x.supabase.co", "key": "k"}):
        html = _render_index(auth=auth, auth_config_json="{}")
        assert '<span class="setup-badge entry">▲ Enter</span>' in html
        assert '<span class="setup-badge exit">▼ Exit</span>' in html
        tags = _leaderboard_row_tags(html)
        assert any('data-setup="entry"' in t for t in tags)
        assert any('data-setup="exit"' in t for t in tags)


def test_only_the_badge_pass_writes_badge_markup():
    """Four code paths used to emit their own badge span and had already drifted.
    Everything else must delegate rather than grow another copy."""
    for path in sorted((_PROJECT_ROOT / "dashboard" / "assets").glob("*.js")):
        # board-band.js holds applyHorizonBadges() itself.
        if path.name.endswith(".min.js") or path.name == "board-band.js":
            continue
        assert not re.search(r"""(class=\\?["']|className\s*=\s*["'])setup-badge""", path.read_text()), \
            f"{path.name} renders its own badge again — use applyHorizonBadges()"


# ---------------------------------------------------------------------------
# Action-awareness — the label rule, exercised in the language it lives in
# ---------------------------------------------------------------------------

pytestmark_node = pytest.mark.skipif(
    shutil.which("node") is None, reason="node not available")


_TEST_UNIVERSE = 20  # matches tests/test_horizons.py's convention


def _badge(rank, top_n, buffer, is_held, universe=_TEST_UNIVERSE):
    buffer_frac = buffer / universe
    script = f"""
      const api = require({json.dumps(str(_RESCORE_JS))});
      const h = {{top_n: {top_n}, buffer_frac: {buffer_frac}}};
      process.stdout.write(JSON.stringify(
        api.badgeForRank({json.dumps(rank)}, h, {json.dumps(is_held)}, {universe})));
    """
    out = subprocess.run(["node", "-e", script], capture_output=True, text=True,
                         check=True).stdout
    return json.loads(out)


@pytestmark_node
def test_badge_truth_table():
    """top_n=5, buffer=3 at universe 20 -> buy band 1-5, silent 6-8, exit from 9.

    The two rows that motivated this change are the `held` entry band (was
    "Entry" on something already owned, which reads as a buy signal) and the
    unheld exit band (was "Exit" on something never owned).
    """
    T, B = 5, 3
    assert _badge(3, T, B, False) == "entry"      # buy it
    assert _badge(3, T, B, True) == "hold"        # was "entry" — the misleading one
    assert _badge(7, T, B, True) == "hold"        # silent band, still owned
    assert _badge(7, T, B, False) is None
    assert _badge(12, T, B, True) == "exit"
    assert _badge(12, T, B, False) is None        # cannot exit what you don't own


@pytestmark_node
def test_hold_spans_the_whole_band_so_a_holding_does_not_flicker():
    """A held theme drifting across the top_n boundary keeps one label.

    Scoping "hold" to the buy band alone would drop the badge at rank 6 — a
    visible change on a move the band rule deliberately calls noise.
    """
    T, B = 5, 3
    labels = {_badge(r, T, B, True) for r in range(1, T + B + 1)}
    assert labels == {"hold"}


@pytestmark_node
def test_unranked_row_is_never_badged():
    """A held theme with no rank must not fall through to "hold"."""
    assert _badge(None, 5, 3, True) is None
    assert _badge(float("nan"), 5, 3, True) is None


@pytestmark_node
def test_exit_rank_scales_with_universe_size():
    """The property this task actually adds: Rescore.exitRank must resolve
    fresh from whatever universe size it is given, matching
    Horizon.exit_rank's Python behavior exactly."""
    script = f"""
      const api = require({json.dumps(str(_RESCORE_JS))});
      const h = {{top_n: 5, buffer_frac: 0.15}};
      process.stdout.write(JSON.stringify(
        [api.exitRank(h, 20), api.exitRank(h, 10)]));
    """
    out = subprocess.run(["node", "-e", script], capture_output=True, text=True,
                         check=True).stdout
    assert json.loads(out) == [8, 7]  # 5+round(0.15*20=3.0)=8 ; 5+round(0.15*10=1.5)=7


def test_badge_pass_carries_the_suffix_on_a_dedicated_attribute():
    """The badge span is reused across kinds (Enter -> Hold, etc.), so a
    stale suffix from a prior render must not survive onto one with none —
    `data-suffix` is set when there is a suffix and explicitly cleared when
    there isn't, rather than left to whatever the last render wrote. Only
    verifiable in a browser, so this pins the source shape instead."""
    tpl = index_source()
    body = tpl[tpl.index("function applyHorizonBadges()"):]
    body = body[:body.index("\n}")]
    assert "badge.textContent = BADGE_TEXT_EN[kind] + suffix;" in body
    assert "badge.setAttribute('data-suffix', suffix);" in body, \
        "suffix is not carried on data-suffix"
    assert "badge.removeAttribute('data-suffix');" in body, \
        "a stale data-suffix from a prior render can persist onto a badge with no suffix"


def _badge_for(rank, state, is_held, top_n=5, buffer=3, universe=_TEST_UNIVERSE):
    buffer_frac = buffer / universe
    script = f"""
      const api = require({json.dumps(str(_RESCORE_JS))});
      const h = {{top_n: {top_n}, buffer_frac: {buffer_frac}}};
      process.stdout.write(JSON.stringify(api.badgeFor(
        {json.dumps(rank)}, h, {json.dumps(state)}, {json.dumps(is_held)}, false, {universe})));
    """
    return json.loads(subprocess.run(["node", "-e", script], capture_output=True,
                                     text=True, check=True).stdout)


@pytestmark_node
def test_unknown_holdings_falls_back_to_the_band_not_to_silence():
    """The action-aware rule needs holdings. Without them "nothing is held" is
    indistinguishable from "nothing can be exited", so applying it blind deletes
    every Exit badge — on an ungated build that means stripping badges the
    server just rendered, and for a signed-in user whose holdings read failed it
    means hiding a real sell signal.
    """
    assert _badge_for(3, "unknown", False) == "entry"
    assert _badge_for(12, "unknown", False) == "exit"     # NOT None
    assert _badge_for(7, "unknown", False) is None        # middle band, as before


@pytestmark_node
def test_loading_holdings_shows_nothing_rather_than_guessing():
    """Mid-fetch, `isHeld` answers false for everything. Badging from that would
    flash "Enter" on a theme the reader holds — the exact misread this change
    exists to remove."""
    for rank in (3, 7, 12):
        assert _badge_for(rank, "loading", False) is None


@pytestmark_node
def test_ready_holdings_uses_the_action_aware_rule():
    assert _badge_for(3, "ready", False) == "entry"
    assert _badge_for(3, "ready", True) == "hold"
    assert _badge_for(12, "ready", True) == "exit"
    assert _badge_for(12, "ready", False) is None


def test_positions_records_a_failed_holdings_read():
    """`held` fails open to an empty Set for the ★ toggles. That is fine there
    and wrong for badges, so the failure has to be recorded separately."""
    src = (_PROJECT_ROOT / "dashboard" / "assets" / "positions.js").read_text()
    assert "loadFailed = true" in src, "a failed holdings read is indistinguishable from owning nothing"
    assert "function holdingsState()" in src
    assert 'if (!signedIn || loadFailed) return "unknown";' in src


@pytestmark_node
def test_band_rule_itself_is_unchanged():
    """setupForRank still mirrors dashboard/rows.py:_compute_setup — the
    server-side consumers (alerts, badge scorecard) have no reader and must keep
    seeing the plain band."""
    script = f"""
      const api = require({json.dumps(str(_RESCORE_JS))});
      const h = {{top_n: 5, buffer_frac: 0.15}};
      process.stdout.write(JSON.stringify(
        [3, 7, 12].map(r => api.setupForRank(r, h, 20))));
    """
    out = subprocess.run(["node", "-e", script], capture_output=True, text=True,
                         check=True).stdout
    assert json.loads(out) == ["entry", None, "exit"]
