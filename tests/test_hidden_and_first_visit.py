"""Two things a signed-in reader saw (2026-12-07):

1. "Sign in" stayed on screen after signing in. auth.js sets `hidden` on it, but
   `.pill-button { display: inline-flex }` beat the browser's own [hidden] rule.
2. The walkthrough reopened on every reload. It was only remembered when "Got it" on
   the last card was clicked, not when closed with the X, Escape or a click outside.
"""
import re
import shutil
import subprocess
from pathlib import Path

import pytest

_ROOT = Path(__file__).parent.parent
_CSS = _ROOT / "dashboard" / "templates" / "css"
_DECK_JS = (_ROOT / "dashboard" / "assets" / "beginner-deck.js").read_text()
_needs_node = pytest.mark.skipif(shutil.which("node") is None, reason="node not available")


# --- hidden means hidden ---------------------------------------------------------------

def test_one_global_rule_makes_hidden_beat_any_class_that_sets_display():
    foundation = (_CSS / "_foundation.css.j2").read_text()
    assert re.search(r"^\[hidden\]\s*\{\s*display:\s*none\s*!important;\s*\}", foundation, re.M)


def test_every_deliberate_exception_is_important_enough_to_still_work():
    """The global rule is !important, so a rule that means to keep a hidden element in
    the layout (the walkthrough's stacked cards and its Back button) must be too, or it
    silently stops working."""
    css = "\n".join(p.read_text() for p in _CSS.glob("*.j2"))
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    exceptions = []
    for selector, body in re.findall(r"([^{}]*\[hidden\][^{}]*)\{([^}]*)\}", css):
        if selector.strip().endswith("*") or ":not([hidden])" in selector:
            continue
        shown = re.search(r"display:\s*(?!none)([a-z-]+)(\s*!important)?", body)
        if shown:
            exceptions.append(selector.strip())
            assert shown.group(2), f"{selector.strip()}: loses to the global [hidden] rule"
    assert sorted(exceptions) == ["#beginner-deck-back[hidden]", ".beginner-deck-card[hidden]"]


def test_the_sign_in_button_is_one_of_the_elements_this_protects():
    """If this stops being true the two tests above may be guarding nothing."""
    chrome = (_CSS / "_chrome.css.j2").read_text()
    assert re.search(r"\.pill-button \{[^}]*display: inline-flex;", chrome)
    auth = (_ROOT / "dashboard" / "assets" / "auth.js").read_text()
    assert "signinBtn.hidden = signedIn;" in auth


# --- the walkthrough is shown once ----------------------------------------------------

def _run(gate: str, modal: bool = True, dismissed: bool = False) -> str:
    script = f"""
    var storage = {{ deck_dismissed: {"'1'" if dismissed else 'null'} }};
    global.localStorage = {{
      getItem: function(k) {{ return storage[k] || null; }},
      setItem: function(k, v) {{ storage[k] = v; }},
    }};
    var gate = {gate};
    global.document = {{
      getElementById: function(id) {{ return id === "gate-modal" ? gate : null; }},
      querySelectorAll: function() {{ return []; }},
      addEventListener: function() {{}},
    }};
    var opened = 0;
    global.window = {{}};
    if ({str(modal).lower()}) {{
      window.SMBeginnerDeckModal = {{ open: function() {{ opened++; }}, close: function() {{}} }};
    }}
    {_DECK_JS}
    BeginnerDeck.maybeAutoShow();
    BeginnerDeck.maybeAutoShow();     // a reload: same storage, decide again
    console.log(JSON.stringify([opened, storage.deck_dismissed]));
    """
    return subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True).stdout.strip()


@_needs_node
def test_the_walkthrough_shows_itself_once_however_it_is_closed():
    assert _run("null") == '[1,"1"]'


@_needs_node
def test_it_is_not_counted_as_seen_while_the_sign_in_gate_covers_the_page():
    assert _run("{ hidden: false }") == "[0,null]"


@_needs_node
def test_it_is_not_counted_as_seen_when_there_was_no_dialog_to_open():
    assert _run("null", modal=False) == "[0,null]"


@_needs_node
def test_a_reader_who_has_seen_it_is_not_shown_it_again():
    assert _run("null", dismissed=True) == '[0,"1"]'


@_needs_node
def test_a_slow_sign_in_does_not_get_the_walkthrough_opened_under_the_gate():
    """The 2s fallback is for an auth.js that cannot run. When it is merely slow, the
    deck must wait: the gate would open on top of it, one Escape would close both,
    and the deck would already count as seen."""
    script = f"""
    var gate = {{ hidden: true }}, storage = {{}}, listeners = {{}}, opened = 0;
    global.localStorage = {{
      getItem: function (k) {{ return storage[k] || null; }},
      setItem: function (k, v) {{ storage[k] = v; }},
    }};
    global.document = {{
      getElementById: function (id) {{
        return id === "gate-modal" ? gate : (id === "auth-root" ? {{}} : null);
      }},
      querySelectorAll: function () {{ return []; }},
      addEventListener: function (type, fn) {{ (listeners[type] = listeners[type] || []).push(fn); }},
      removeEventListener: function () {{}},
    }};
    function MutationObserver() {{ this.observe = function () {{}}; this.disconnect = function () {{}}; }}
    global.MutationObserver = MutationObserver;
    global.window = {{
      SMSupabase: {{}},
      SMBeginnerDeckModal: {{ open: function () {{ opened++; }}, close: function () {{}} }},
      setTimeout: setTimeout, clearTimeout: clearTimeout,
    }};
    {_DECK_JS}
    setTimeout(function () {{
      var early = [opened, storage.deck_dismissed || null];
      // auth.js finally renders, for a signed-in reader: the gate stays closed
      (listeners["sm:auth-changed"] || []).slice().forEach(function (fn) {{ fn(); }});
      setTimeout(function () {{ console.log(JSON.stringify([early, opened])); }}, 50);
    }}, 2200);
    """
    res = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True, timeout=15)
    assert res.stdout.strip() == "[[0,null],1]", res.stdout

