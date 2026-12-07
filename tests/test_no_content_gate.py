"""The content gate is gone (2026-12-07): signed out, the dashboard is the same
board as signed in. Account features (holdings, stops, alerts, book lock) still
need a session, and nothing else does.
"""
from pathlib import Path

_ROOT = Path(__file__).parent.parent
_DASH = _ROOT / "dashboard"


def _sources():
    for pattern in ("*.py", "assets/*.js", "templates/*.j2", "templates/css/*.j2"):
        for path in _DASH.glob(pattern):
            if not path.name.endswith(".min.js"):
                yield path


def test_nothing_gates_or_delays_the_board():
    banned = ("gate-modal", "lag-banner", "badges_gated", "BADGES_GATED",
              "LAG_DAYS", "lag_banner_date", "guest_dismissed")
    found = [(p.name, word) for p in _sources() for word in banned
             if word in p.read_text(encoding="utf-8")]
    assert not found, found


def test_signing_in_does_not_swap_in_a_second_board():
    """One render path: the built rows are what everyone reads."""
    auth = (_DASH / "assets" / "auth.js").read_text(encoding="utf-8")
    assert "v_recent_scores" not in auth
    assert "leaderboard" not in auth


def test_account_features_still_wait_for_a_session():
    positions = (_DASH / "assets" / "positions.js").read_text(encoding="utf-8")
    assert "onAuthStateChange" in positions
    assert 'if (!signedIn || loadFailed) return "unknown";' in positions


def test_hold_filter_is_offered_only_with_known_holdings():
    """Signed out no row can be "hold", so the chip would only empty the table."""
    page = (_DASH / "templates" / "index.html.j2").read_text(encoding="utf-8")
    assert 'data-filter-value="hold" aria-pressed="false" hidden>' in page
    assert "holdChip.hidden = holdings !== 'ready';" in page


def test_returning_from_a_past_scan_redecorates_the_rows():
    js = (_DASH / "assets" / "scan-history.js").read_text(encoding="utf-8")
    restore = js.split("window.restoreLatest = function () {", 1)[1].split("\n  };", 1)[0]
    assert "window.SMPositions.refreshLockUI()" in restore


def test_badges_are_cleared_while_holdings_load():
    js = (_DASH / "assets" / "positions.js").read_text(encoding="utf-8")
    started = js.split("loadHoldings().then(decorateAll);", 1)[1].split("} else", 1)[0]
    assert "announce();" in started
