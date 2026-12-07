// Phone layout: the leaderboard re-rendered as cards from the table's DOM.

// Mobile cards — a read-only projection of the table's live DOM, not a third
// row format alongside dashboard/rows.py and scan-history.js. It reads the
// .leaderboard-row / .band-cut-row elements as board-band.js and
// board-table.js left them (sorted, filtered, banded, badged) and rebuilds
// .leaderboard-cards to match, so cards need no sorting, filtering or badge
// logic of their own. Called from applyBandBoundaries(), and directly from
// scan-history.js's showScan(), whose rows bypass that pass (no data-rank).
function _renderMobileCardsNow() {
  var container = document.getElementById('leaderboard-cards');
  var tbody = document.querySelector('#leaderboard-table tbody');
  if (!container || !tbody) return;

  // Every card is rebuilt from scratch below, and a tap on a card's star
  // triggers a rebuild from inside the card. Capture which cards are open and
  // which one has focus, so the rebuild neither collapses them nor drops
  // keyboard focus to <body>.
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
    // positions.js's decorateRow() puts the star beside .theme-name, not
    // inside it, so it is read on its own. The table is hidden on phones, so
    // without this a mobile reader could not mark or see holdings.
    var positionBtn = tr.querySelector('.position-toggle');
    var isHeld = tr.classList.contains('position-held');
    var isWarn = tr.classList.contains('position-warn');
    // The extra holding in an over-held book, marked on the table row by
    // applyHorizonBadges(). Copied so a phone reader can see which one it is.
    var isSurplus = tr.classList.contains('position-surplus');

    // .lc-row order (LEVEL first, CHANGE second) is pinned by
    // test_level_change_bars_python_and_js_agree.
    var lcRows = tr.querySelectorAll('.lc-row');
    var levelVal = lcRows[0] ? lcRows[0].querySelector('.lc-val') : null;
    var changeVal = lcRows[1] ? lcRows[1].querySelector('.lc-val') : null;

    // The card embeds its OWN copy of the breakdown, read from the table's
    // <tr class="breakdown-row" id="bd-...">: toggleBreakdown() acts on the
    // table, which is hidden on phones.
    var themeId = tr.dataset.themeId || '';
    var bdRow = themeId ? document.getElementById('bd-' + themeId) : null;
    var bdContent = bdRow ? bdRow.querySelector('td').innerHTML : '';
    // A card is a disclosure only when it has something to disclose.
    // scan-history.js's past-scan rows have no breakdown row, so their cards
    // get no expand button rather than one that opens an empty panel.
    var expandable = bdContent !== '';

    // The card is a plain <div>; the expand control is a real
    // <button class="card-expand-hit"> absolutely positioned
    // (_responsive.css.j2) to cover the whole card. A role="button" card
    // around the star <button> would nest interactive content, which some
    // screen readers and switch controls flatten into one target.
    //
    // Being positioned, the button paints above every non-positioned sibling
    // (CSS 2.1 Appendix E), so a tap anywhere on the card expands it. The star
    // is positioned too and comes later in the markup, so it paints on top
    // and wins its own pixels. The two are siblings, so a star click never
    // bubbles into the expand listener.
    //
    // aria-labelledby points at the card's theme name (.card-theme) rather
    // than copying the name into an attribute.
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
      // .outerHTML keeps the star's attributes (aria-pressed, title) exactly
      // as decorateRow() wrote them.
      + (positionBtn ? positionBtn.outerHTML : '')
      // .innerHTML, not .textContent: .textContent decodes entities
      // ("&lt;img" -> "<img"), and the result is reinjected via
      // container.innerHTML, which would undo the table builder's escaping
      // and run a crafted theme name as HTML. .innerHTML keeps the entities.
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
        // aria-expanded lives on the trigger (.card-expand-hit), not the card.
        var expandBtn = c.querySelector('.card-expand-hit');
        if (expandBtn) expandBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }
  if (focusThemeId) {
    var refocusCard = container.querySelector('.leaderboard-card[data-theme-id="' + focusThemeId + '"]');
    // The card <div> is not focusable, so focus goes back to its expand
    // button (or the star, if that had it).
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
  // Bound on .card-expand-hit, which a non-expandable card does not have.
  // The 'open' class lives on .leaderboard-card (CSS keys off it);
  // aria-expanded lives on the button, per WAI-ARIA's disclosure pattern.
  Array.prototype.forEach.call(container.querySelectorAll('.card-expand-hit'), function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.leaderboard-card');
      if (!card) return;
      // Same accordion rule as the table's toggleBreakdown(), as its own
      // copy: cards hold their breakdown inline, not in a sibling row.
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

  // The card's star is parsed from outerHTML, so it has no listener.
  // Forward the tap to the table row's real star instead of reimplementing
  // positions.js here. That click ends in sm:positions-changed ->
  // applyHorizonBadges() -> renderMobileCards(), which rebuilds this card
  // from the updated row.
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
// event chain) into a single rebuild on the next microtask. So the cards are
// NOT rebuilt by the time this returns: a caller that needs them must await
// the microtask queue.
var _mobileCardsRenderScheduled = false;
function renderMobileCards() {
  if (_mobileCardsRenderScheduled) return;
  _mobileCardsRenderScheduled = true;
  Promise.resolve().then(function () {
    _mobileCardsRenderScheduled = false;
    _renderMobileCardsNow();
  });
}
