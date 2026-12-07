"""The review panel: one prominent carrier for cadence and book state.

Replaces the inline "Next review:" chip, whose own CSS comment concedes it was
"deliberately as quiet as .horizon-note". It was quiet enough to be missed
entirely for weeks, which is the failure this panel exists to fix.
"""
import re
from pathlib import Path

from tests.page_source import index_source

_ROOT = Path(__file__).parent.parent
_TPL = _ROOT / "dashboard/templates/index.html.j2"
_PANEL = _ROOT / "dashboard/templates/_review_panel.html.j2"


def test_panel_template_exists_and_is_included():
    assert _PANEL.exists(), "the review panel template was not created"
    assert '{% include "_review_panel.html.j2" %}' in index_source(), (
        "the panel exists but is never included, so it renders nowhere"
    )


def test_inline_chip_is_removed_not_left_alongside():
    """Two carriers for one fact is how the reader learns to ignore both."""
    text = index_source()
    assert 'id="review-status"' not in text, (
        "the old inline chip is still present -- it must be replaced by the "
        "panel, not left competing with it"
    )


def test_panel_states_the_consequence_not_only_the_date():
    """Root cause (1): the chip named a date and never said what it meant.

    The panel template itself (_PANEL) is an empty shell -- every region is
    filled client-side by renderReviewPanel() in index.html.j2 (_TPL), so
    that's where the real "no action" string lives and where this must be
    pinned to actually catch a regression.
    """
    js = index_source()
    assert "No action until then." in js, (
        "the panel never states 'no action until then' -- naming a date alone "
        "is what already failed"
    )


def test_panel_has_all_four_states():
    js = index_source()
    for marker in ("rp-headline", "rp-actions", "rp-count"):
        assert marker in js, f"panel is missing its {marker} region"
    assert "renderReviewPanel" in js, "no render function for the panel"


def test_panel_explains_an_unbuyable_blocked_slot():
    """Otherwise the panel instructs a buy the reader cannot execute."""
    js = index_source()
    assert "blocked" in js and "Slot stays empty" in js, (
        "the panel does not handle selectBook's `blocked` list, so an "
        "unbuyable candidate would either be named as a buy or vanish silently"
    )


def test_panel_names_the_no_changes_state_explicitly():
    """A common state; an unexplained empty panel reads as a bug."""
    assert "No changes — your book already matches." in index_source() + _PANEL.read_text()


def test_panel_handles_an_exhausted_review_calendar():
    """review_dates bakes only 6 dates from build time. CI rebuilds daily so
    this should not fire in production, but without the guard a long-unbuilt
    page renders "Next review · " with an empty date -- which reads as broken
    rather than stale. Flagged in the spec's Risks section."""
    assert "Review calendar is out of date" in index_source(), (
        "no guard for an exhausted review calendar"
    )


def test_name_of_falls_back_to_theme_id():
    """nameOf(key) had the identical bug as applyHorizonBadges()'s surplus
    lookup: a data-theme-key-only querySelector that silently fails on rows
    auth.js's renderLatestRows() rebuilt client-side (those rows carry
    data-theme-id, not data-theme-key -- the signed-in path, the only path
    where a book (and therefore Sell/Buy actions) exists at all). Its own
    fallback was to display the raw internal key string instead of the theme
    name. Both this and the surplus lookup now share one helper."""
    js = index_source()
    assert "_leaderboardRowForKey(key)" in js, (
        "nameOf() does not call the shared row-lookup helper -- it is still "
        "a raw data-theme-key-only querySelector, so a signed-in reader's "
        "Sell/Buy list shows raw internal keys instead of theme names"
    )
    name_of_start = js.index("var nameOf = function (key) {")
    name_of_end = js.index("};", name_of_start)
    name_of_body = js[name_of_start:name_of_end]
    assert 'querySelector(\'.leaderboard-row[data-theme-key="\' + key + \'"]\')' not in name_of_body, (
        "nameOf() still has the raw single-selector query inline"
    )


def test_book_count_is_drawn_as_dots_beside_the_text_not_instead_of_it():
    """Polish PR 3: "Book: 4 / 4" gains a dot per slot. The text element keeps
    its id, class and content (tests and screen readers read it), and the dots
    are decoration: aria-hidden, so the count is announced once, not twice."""
    panel = _PANEL.read_text()
    assert re.search(r'<span class="rp-dots" id="rp-dots" aria-hidden="true"></span>', panel)
    assert 'id="rp-count"' in panel, "the text carrier must stay"
    # dots first, text second, in one wrapper so the footer's space-between
    # does not pull them apart
    assert re.search(r'class="rp-book">\s*<span class="rp-dots".*?</span>\s*<span class="rp-count"',
                     panel, re.S)
    js = index_source()
    assert "bookDots" in js, "renderReviewPanel never draws the dots"


def test_dot_states_are_styled_with_tokens_not_literals():
    css = (_ROOT / "dashboard/templates/css/_tables.css.j2").read_text()
    for cls, token in ((".rp-dot.held", "--brand-strong"), (".rp-dot.free", "--zero-line"),
                       (".rp-dot.over", "--down")):
        m = re.search(re.escape(cls) + r"\s*\{([^}]*)\}", css)
        assert m, f"{cls} rule missing"
        assert f"var({token})" in m.group(1), (cls, m.group(1))
    assert re.search(r"\.rp-check\s*\{[^}]*var\(--ok\)", css)
