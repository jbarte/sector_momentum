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
