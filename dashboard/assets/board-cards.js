// Phone layout: the leaderboard re-rendered as cards from the table's DOM.

// Mobile cards — a read-only projection of the table's live DOM state, not a
// third independently-built row format (alongside dashboard/rows.py and
// scan-history.js). It reads whatever
// .leaderboard-row / .band-cut-row elements currently exist in the table
// (already correctly sorted, filtered, banded, and badged by board-band.js and
// board-table.js) and rebuilds .leaderboard-cards to match — so cards stay in sync
// with every table interaction with no card-specific reimplementation of
// sorting, filtering, band cuts, or badges. Called from applyBandBoundaries()
// (which itself is already called by sortTable(), applyFilters(), and
// applyHorizonBadges() — verified, not assumed, before writing this) and
// directly from scan-history.js's showScan(), the one path that genuinely
// bypasses applyBandBoundaries() entirely (its rows carry no data-rank).
function _renderMobileCardsNow() {
  var container = document.getElementById('leaderboard-cards');
  var tbody = document.querySelector('#leaderboard-table tbody');
  if (!container || !tbody) return;

  // This function has always rebuilt every card from scratch
  // (container.innerHTML below), which was safe because nothing INSIDE a
  // card could previously trigger a rebuild -- only sort/filter/badge-
  // refresh did, none of which fire while a user has a card open or
  // focused. The position-toggle click delegation further down is the
  // first thing that can trigger a rebuild FROM INSIDE a card: without
  // this capture/restore, tapping the star silently collapsed every open
  // card's breakdown (every rebuilt card hardcodes aria-expanded="false")
  // and dropped keyboard/AT focus to <body> with no restoration, since the
  // focused button is destroyed and replaced mid-click. Found in code
  // review, 2026-08-24 -- confirmed independently by four of the eight
  // review angles.
  var openThemeIds = {};
  Array.prototype.forEach.call(container.querySelectorAll('.leaderboard-card.open'), function (c) {
    if (c.dataset.themeId) { openThemeIds[c.dataset.themeId] = true; }
  });
  var activeEl = document.activeElement;
  var focusThemeId = null;
  var focusWasToggle = false;
  if (activeEl && container.contains(activeEl)) {
    var activeCard = activeEl.closest('.leaderboard-card');
    if (activeCard && activeCard.dataset.themeId) {
      focusThemeId = activeCard.dataset.themeId;
      focusWasToggle = activeEl.classList.contains('position-toggle');
    }
  }

  var html = '';
  Array.prototype.forEach.call(tbody.children, function (tr) {
    if (tr.style.display === 'none') { return; }

    if (tr.classList.contains('band-cut-row')) {
      var eyebrow = tr.querySelector('.bcr-eyebrow');
      var note = tr.querySelector('.bcr-note');
      html += '<div class="card-cut-row ' + (tr.classList.contains('buy') ? 'buy' : 'exit') + '">'
        + '<span class="ccr-eyebrow">' + (eyebrow ? eyebrow.innerHTML : '') + '</span>'
        + '<span class="ccr-note">' + (note ? note.innerHTML : '') + '</span>'
        + '</div>';
      return;
    }

    if (!tr.classList.contains('leaderboard-row')) { return; }

    var rankBadge = tr.querySelector('.rank-badge');
    var themeName = tr.querySelector('.theme-name');
    var unbuyableBadge = tr.querySelector('.unbuyable-badge');
    var setupBadge = tr.querySelector('.setup-badge');
    var compositeCell = tr.querySelector('.composite-cell');
    var deltaCell = tr.querySelector('.delta-cell');
    var trendBadge = tr.querySelector('.traj-badge');
    var isInBand = tr.cells[0] && tr.cells[0].classList.contains('in-band-rail');
    // positions.js's decorateRow() inserts .position-toggle as .theme-name's
    // SIBLING inside the theme-cell <td> (nameCell.insertBefore(btn,
    // nameCell.firstChild)) -- not inside .theme-name itself -- so reading
    // themeName.innerHTML above never picks it up. Cards had no star toggle
    // and no held/warn styling at all until this was added: the star exists
    // nowhere but the (mobile-hidden) table, so a signed-in mobile reader
    // could not mark or see holdings. Found live, 2026-08-24.
    var positionBtn = tr.querySelector('.position-toggle');
    var isHeld = tr.classList.contains('position-held');
    var isWarn = tr.classList.contains('position-warn');
    // Same read as isHeld/isWarn above: applyHorizonBadges() is the single
    // writer of position-surplus (the extra holding in an over-held book),
    // toggled on the table row before this function runs. Without copying it
    // here, a mobile reader sees "Book: 5 / 4 — too many" in the panel with
    // no way to see which holding on screen is the extra one -- the table
    // that DOES carry the mark is hidden below 600px.
    var isSurplus = tr.classList.contains('position-surplus');

    // .lc-row order (LEVEL first, CHANGE second) is already pinned by
    // test_level_change_bars_python_and_js_agree — no data-lc-kind attribute
    // needed, positional indexing is as safe as that test makes it.
    var lcRows = tr.querySelectorAll('.lc-row');
    var levelVal = lcRows[0] ? lcRows[0].querySelector('.lc-val') : null;
    var changeVal = lcRows[1] ? lcRows[1].querySelector('.lc-val') : null;

    // The card embeds its OWN copy of the breakdown content, read from the
    // table's <tr class="breakdown-row" id="bd-...">, rather than reusing
    // toggleBreakdown(): that function only toggles a CSS class on the
    // table's own breakdown row, and the table is fully hidden on mobile
    // (#leaderboard-table { display: none }), so a class toggle inside it
    // has no visible effect. A card-local copy, toggled by the card's own
    // class, sidesteps that — see the click handler below.
    var themeId = tr.dataset.themeId || '';
    var bdRow = themeId ? document.getElementById('bd-' + themeId) : null;
    var bdContent = bdRow ? bdRow.querySelector('td').innerHTML : '';
    // A card is a disclosure only when it has something to disclose.
    // scan-history.js's past-scan rows are built as a bare leaderboard-row
    // <tr> carrying no data-theme-id, with no .breakdown-row sibling, so
    // bdContent is always '' on that path — the one
    // path this stage newly wired renderMobileCards() into. Advertising those
    // cards as role="button"/aria-expanded made every card on a past scan
    // announce itself as an expandable disclosure and then reveal a 0px-tall
    // empty panel. Found in review at a 375px viewport, on scan #159.
    var expandable = bdContent !== '';

    // The card itself is no longer role="button"/tabindex -- it is a plain
    // <div>, and the expand affordance is a real <button class="card-expand-
    // hit"> instead, absolutely positioned (_responsive.css.j2) to cover the
    // whole card. This replaced a real accessibility bug (BACKLOG.md,
    // 2026-08-24 review): a <div role="button"> wrapping a genuine
    // <button class="position-toggle"> (the star) is the exact nested-
    // interactive-content pattern some AT/switch-control configurations
    // (Android TalkBack/Switch Control specifically) flatten to ONE
    // activation target, making the star unreachable or ambiguously
    // announced -- correct mouse/touch behaviour (stopPropagation on the
    // star's own click handler, below) never caught this, since it is a
    // hit-testing problem, not a click-routing one.
    //
    // Tapping anywhere on the card still expands it -- same UX as before.
    // Per CSS2.1 Appendix E's paint order, a positioned element (even
    // z-index:auto, even first in the DOM, as this button is) is stacked
    // ABOVE every ordinary non-positioned sibling -- rank, theme name,
    // composite bar, badges -- so a tap anywhere over THOSE genuinely lands
    // on this invisible button and expands the card, exactly as intended.
    // The star alone escapes that: giving it `position: relative` too
    // (`.leaderboard-card .position-toggle`, _responsive.css.j2) promotes
    // it into the SAME positioned layer as this button, where ties break by
    // DOM order -- and the star sits later in the markup than this button,
    // so it paints on top and wins the exact pixels it occupies. It never
    // needed stopPropagation() for this: the two are DOM siblings, not
    // ancestor and descendant, so a click on the star was never going to
    // bubble through this button's own listener regardless.
    //
    // aria-labelledby, not aria-label: the button has no text of its own to
    // announce, and the theme name already exists as a sibling text node
    // (.card-theme, given a matching id below) -- pointing at it avoids
    // re-deriving and re-escaping the same name into an attribute value a
    // second time. No aria-controls: the desktop row's own aria-expanded
    // pattern (.leaderboard-row, above) never paired one either; adding it
    // only here would be a new, inconsistent convention rather than part of
    // this fix.
    html += '<div class="leaderboard-card'
      + (isInBand ? ' in-band' : '')
      + (isHeld ? ' position-held' : '')
      + (isWarn ? ' position-warn' : '')
      + (isSurplus ? ' position-surplus' : '')
      + '"'
      + ' data-theme-id="' + themeId + '">'
      + (expandable
          ? '<button type="button" class="card-expand-hit" aria-expanded="false" aria-labelledby="card-theme-' + themeId + '"></button>'
          : '')
      + '<div class="card-line1">'
      + (rankBadge ? '<span class="card-rank">' + rankBadge.outerHTML + '</span>' : '')
      // .outerHTML: the button carries its own attributes (aria-pressed,
      // title) that a plain re-creation would have to restate by hand and
      // could drift from decorateRow()'s own markup. It has no
      // user-supplied content (just a static ★/☆ glyph), so unlike
      // themeName below there is no escaping concern either way -- outerHTML
      // is simply the least code, not a second escaping fix.
      + (positionBtn ? positionBtn.outerHTML : '')
      // .innerHTML, not .textContent: this function re-derives cards from
      // the table's own rendered DOM, and .textContent DECODES entities
      // back to plain text ("&lt;img..." -> literal "<img..."), which then
      // gets concatenated unescaped into the new `html` string below and
      // assigned via container.innerHTML — silently undoing whatever
      // escaping the table builder (scan-history.js's escapeHtml())
      // already did, on every card. .innerHTML instead returns the SAME
      // text RE-SERIALIZED with entities intact, safe to reinject. Confirmed
      // live: that builder's escapeHtml() was verified correct
      // in isolation, yet an injected theme name still executed as HTML —
      // on the mobile card view, through this exact read-projection.
      // .theme-name holds only a single text node (the table builders never
      // nest elements inside it), so this is a pure fix, not a behavior
      // change for real data. Found in code review, 2026-08-23.
      + '<span class="card-theme"' + (expandable ? ' id="card-theme-' + themeId + '"' : '') + '>' + (themeName ? themeName.innerHTML : '') + '</span>'
      + (trendBadge ? trendBadge.outerHTML : '')
      + '</div>'
      + '<div class="card-line2">'
      + (compositeCell ? compositeCell.innerHTML : '')
      + '</div>'
      + '<div class="card-line3">'
      + (levelVal ? '<span>Level ' + levelVal.textContent + '</span>' : '')
      + (changeVal ? '<span>Change ' + changeVal.textContent + '</span>' : '')
      + (deltaCell ? '<span class="card-delta">' + deltaCell.innerHTML + '</span>' : '')
      + '</div>'
      + (unbuyableBadge || setupBadge
          ? '<div class="card-badges">'
            + (unbuyableBadge ? unbuyableBadge.outerHTML : '')
            + (setupBadge ? setupBadge.outerHTML : '')
            + '</div>'
          : '')
      + (expandable ? '<div class="card-breakdown">' + bdContent + '</div>' : '')
      + '</div>';
  });

  container.innerHTML = html;
  container.setAttribute('aria-hidden', 'false');

  // Restore what the capture above saved, now that the new cards exist.
  // Re-open by data-theme-id, not position: sort/filter can reorder cards
  // between rebuilds, so index-based restoration would reopen the wrong
  // card.
  if (Object.keys(openThemeIds).length) {
    Array.prototype.forEach.call(container.querySelectorAll('.leaderboard-card'), function (c) {
      if (c.dataset.themeId && openThemeIds[c.dataset.themeId]) {
        c.classList.add('open');
        // aria-expanded now lives on the trigger (.card-expand-hit), not the
        // card it discloses -- see the click-delegation comment below for why.
        var expandBtn = c.querySelector('.card-expand-hit');
        if (expandBtn) expandBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }
  if (focusThemeId) {
    var refocusCard = container.querySelector('.leaderboard-card[data-theme-id="' + focusThemeId + '"]');
    // The card itself is no longer focusable (no tabindex) now that it is a
    // plain <div> -- the non-toggle fallback must re-target the card's own
    // .card-expand-hit button instead, or .focus() on the div silently
    // no-ops and drops keyboard/AT focus to <body>.
    var refocusTarget = refocusCard
      && (focusWasToggle ? refocusCard.querySelector('.position-toggle') : refocusCard.querySelector('.card-expand-hit'));
    if (refocusTarget && typeof refocusTarget.focus === 'function') { refocusTarget.focus(); }
  }

  // Tapping a card toggles ITS OWN embedded breakdown copy (a card-local
  // 'open' class), independent of the table's toggleBreakdown()/'open'
  // state. The two are never visible at the same time (table hidden on
  // mobile, cards hidden on desktop), so independent state causes no
  // visible inconsistency.
  //
  // Delegated on .card-expand-hit, not the card itself: a non-expandable
  // card (see `expandable` above) never gets one rendered, so this
  // querySelectorAll simply finds nothing for it -- no handler, no dead tap
  // target. The 'open' class still lives on .leaderboard-card (CSS keys off
  // it: .leaderboard-card.open .card-breakdown), but aria-expanded moves to
  // the button that actually triggers the disclosure, which is where it
  // belongs per WAI-ARIA's disclosure pattern -- and is also the reason a
  // real <button> replaced the old role="button" div in the first place
  // (see the render comment above).
  Array.prototype.forEach.call(container.querySelectorAll('.card-expand-hit'), function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.leaderboard-card');
      if (!card) return;
      // Same accordion rule as the table's toggleBreakdown(), kept as its
      // own copy rather than shared: the two views deliberately hold
      // independent open-state (see this function's comment above), and
      // cards carry their breakdown inline instead of in a sibling row, so
      // there is no common element for one helper to operate on.
      if (!card.classList.contains('open')) {
        Array.prototype.forEach.call(
          container.querySelectorAll('.leaderboard-card.open'), function (other) {
            if (other !== card) {
              other.classList.remove('open');
              var otherBtn = other.querySelector('.card-expand-hit');
              if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
            }
          });
      }
      var open = card.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  // The card's .position-toggle button is a fresh element parsed from
  // outerHTML above -- it carries the right attributes but no listener
  // (those never survive innerHTML/outerHTML serialization). Forward the
  // tap to the corresponding TABLE row's real button rather than
  // reimplementing positions.js's held/persist/revert state machine here —
  // same "no card-specific reimplementation" rule this whole function
  // follows for sorting/filtering/badges. That real click runs the actual
  // toggle, then announce() -> sm:positions-changed -> applyHorizonBadges()
  // -> applyBandBoundaries() -> renderMobileCards() again, which rebuilds
  // this card from the now-updated table row (new glyph, position-held/
  // position-warn classes) -- so the star flip and the shading are just
  // this function re-running, not a second state machine to keep in sync.
  // No e.stopPropagation() here (removed 2026-09-12, see the render comment
  // above): it used to keep a tap on the star from also triggering the
  // card's own open/breakdown toggle, back when that toggle listener sat on
  // .leaderboard-card itself -- an ANCESTOR of this button, so the click
  // would otherwise have bubbled straight into it. The card's expand
  // listener now lives on the sibling .card-expand-hit button instead, and
  // a click on this button was never going to reach a sibling's listener by
  // bubbling regardless of stopPropagation -- keeping the call would have
  // been true only by accident, for a reason that no longer holds.
  Array.prototype.forEach.call(container.querySelectorAll('.position-toggle'), function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.leaderboard-card');
      var themeId = card && card.dataset.themeId;
      var tableBtn = themeId
        && document.querySelector('.leaderboard-row[data-theme-id="' + themeId + '"] .position-toggle');
      if (tableBtn) { tableBtn.click(); }
    });
  });
}

// Coalesces repeated calls within one synchronous tick (a click handler, an
// event-dispatch chain, a .then() callback body -- exactly the shape of
// every entry point in BACKLOG.md's "Mobile card list still double/triple-
// renders from several other entry points", 2026-08-24 review) into a single
// real rebuild. Every existing caller (applyBandBoundaries()'s tail call
// in board-band.js, and scan-history.js's direct call) keeps calling renderMobileCards()
// exactly as before -- this wrapper is the only thing that changed.
//
// renderMobileCards() is therefore NOT synchronous with its caller any more.
// Nothing today reads the card DOM immediately after triggering a change
// (checked: no reference to #leaderboard-cards / .leaderboard-card anywhere
// outside this function and its own click-delegation setup) -- but that is
// now a standing constraint, not just an implementation detail. A future
// caller that needs the rebuild to have happened before it continues should
// await the same microtask queue, not add a synchronous guard here.
var _mobileCardsRenderScheduled = false;
function renderMobileCards() {
  if (_mobileCardsRenderScheduled) return;
  _mobileCardsRenderScheduled = true;
  Promise.resolve().then(function () {
    _mobileCardsRenderScheduled = false;
    _renderMobileCardsNow();
  });
}
