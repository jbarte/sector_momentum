"""The Sentiment page's empty state must explain itself.

The page is baked at the LAGGED scan and has no client-side path to refresh
that data. It *does* load auth.js — `sentiment.html.j2` includes
`_footer.html.j2`, which pulls in supabase-client, auth, positions and
alert-prefs under `{% if auth %}` — so sign-in works here and the page is NOT
byte-identical for every reader. (An earlier version of this docstring claimed
it never loaded auth.js at all; corrected in review.) What makes signing in
inert for the sentiment data specifically is that `upgradeLeaderboard()`
returns early without a `#leaderboard-table tbody`, and nothing else re-fetches
`sentiment_signals`. The empty state itself is a build-time Jinja branch, so
that element genuinely cannot change per reader.

Net effect for the reader is what the copy claims: signing in moves the
leaderboard to today's scan and leaves this page a week behind — the state hit
on 2026-08-22, a live-looking board beside an empty sentiment tab.

Worse, on desktop the page shows no scan date anywhere: `.mobile-scan-meta` is
display:none above the mobile breakpoint, and the lag banner is index-only. So
the copy could say "the snapshot shown here" while the page never said which
snapshot that was.
"""
import re
from pathlib import Path

import pytest
from jinja2 import Environment, FileSystemLoader
from dashboard.build import register_asset_url

ROOT = Path(__file__).parent.parent
TPL_DIR = ROOT / "dashboard" / "templates"
SENTIMENT_TPL = (TPL_DIR / "sentiment.html.j2").read_text()


def _render(**overrides) -> str:
    env = Environment(loader=FileSystemLoader(str(TPL_DIR)))
    register_asset_url(env)
    env.filters["js_json"] = (
        lambda v: v.replace("</", r"<\/") if isinstance(v, str) else v
    )
    ctx = dict(
        sentiment_available=False,
        auth="supabase-config",
        # Matches _build_rows_common's real format (dashboard/rows.py), not a
        # plausible-looking ISO string — both slice to the same 10 chars today,
        # which is exactly how a fixture drifts from production unnoticed.
        scan_date="2026-08-15 06:00 UTC",
        active_scan_id=162,
        lag_days=7,
        active_segment="sentiment",
        plotly_bundle="p.js",
        chart_dark_json="{}",
        horizons_json="[]",
        horizon_default_json="{}",
        round_trip_bps=10,
        sentiment_signal_rows=[],
    )
    ctx.update(overrides)
    return env.get_template("sentiment.html.j2").render(**ctx)


def _empty_state(html: str) -> str:
    """The empty-state block only. Bounded by its own title text so the scan
    can't drift into the chart branch or the page chrome."""
    assert "No news sentiment for this snapshot" in html, "empty state did not render"
    return html.split("No news sentiment for this snapshot", 1)[1].split("</div>", 1)[0]


def test_empty_state_makes_no_lag_or_sign_in_claim():
    """With auth unconfigured, `lag_active` is False (build.py) and the page
    renders the LATEST scan. Telling that reader the view is pinned a week back
    and that signing in won't help would be two lies in one sentence."""
    block = _empty_state(_render(auth=None)).lower()
    assert "sign" not in block, (
        "an ungated build has no sign-in and no lag, but the copy still "
        "talks about signing in"
    )
    assert "lag" not in block and "behind" not in block, (
        "an ungated build shows the latest scan; claiming a lag is false there"
    )
