// The buy band: the summary strip's in-band pills, the Enter/Exit cut lines,
// and applyHorizonBadges(), the single writer of every row's badge.

// Cell B of the summary strip — the themes currently inside the buy band.
// A read-projection of the table, like renderMobileCards(): a row is in the
// band when its rank cell carries .in-band-rail, which applyHorizonBadges()
// writes from the ACTIVE horizon's top_n. Reading that class rather than
// recomputing the band is what keeps this correct across a horizon switch
// without a second source of truth to keep in step.
function renderBuyBand() {
  var host = document.getElementById('band-pills');
  var tbody = document.querySelector('#leaderboard-table tbody');
  if (!host || !tbody) return;

  var band = [];
  Array.prototype.forEach.call(tbody.querySelectorAll('tr.leaderboard-row'), function (tr) {
    if (tr.style.display === 'none') { return; }
    if (!tr.cells[0] || !tr.cells[0].classList.contains('in-band-rail')) { return; }
    var rankBadge = tr.querySelector('.rank-badge');
    var themeName = tr.querySelector('.theme-name');
    band.push({
      rank: parseFloat(tr.dataset.rank),
      badge: rankBadge ? rankBadge.textContent : '',
      // .innerHTML, not .textContent: .textContent decodes entities, and the
      // name is reinjected below via host.innerHTML, which would undo the
      // table builder's escaping. Same reason as in board-cards.js.
      name: themeName ? themeName.innerHTML : ''
    });
  });

  // Rank order, not table order. The band is a set, and every pill prints its
  // own rank — so following a Theme or Composite sort would show "1 2 4 3",
  // which reads as a bug rather than as the table's sort. NaN ranks (a row
  // with no rank) sort last rather than scrambling the rest.
  band.sort(function (a, b) {
    if (isNaN(a.rank)) { return isNaN(b.rank) ? 0 : 1; }
    if (isNaN(b.rank)) { return -1; }
    return a.rank - b.rank;
  });

  var html = '';
  band.forEach(function (b) {
    html += '<span class="band-pill">'
      + '<span class="bp-rank">' + b.badge + '</span>'
      + '<span>' + b.name + '</span>'
      + '</span>';
  });

  // Empty is a real state, not a bug — a filter can hide every in-band theme.
  // The note is baked in the template; this only toggles it.
  host.innerHTML = html;
  var empty = document.getElementById('band-empty');
  if (empty) { empty.hidden = !!html; }
}

// Draw the active horizon's two cut lines into the leaderboard.
//
// Why this exists: the Horizon control is labelled "sets the Enter/Exit band",
// but the badges only differ between presets when a row actually sits between
// two presets' thresholds. On a book held at the top of the table, every preset
// renders identical badges and the selector looks broken. The band is real
// either way — this draws it.
//
// Attached to the LAST QUALIFYING VISIBLE ROW rather than to a fixed rank, for
// two reasons:
//   - ranks tie (average ranks like 4.5), so `rank === top_n` can match nothing;
//   - filters hide rows, and a line anchored to a hidden row would vanish.
// Reading "everything above this line is inside the band" stays true under any
// filter, which a fixed-rank line would not.
//
// Per region: cohorts are ranked independently, so each gets its own pair.
function applyBandBoundaries() {
  var h = currentHorizon();
  var table = document.getElementById('leaderboard-table');
  var tbody = table ? table.querySelector('tbody') : null;
  if (!tbody) return;

  // Idempotent: every sort/filter/horizon-switch calls this again. Remove any
  // rows this function inserted last time before computing fresh positions —
  // otherwise repeated calls accumulate duplicate cut rows.
  Array.prototype.forEach.call(
    tbody.querySelectorAll('.band-cut-row'),
    function (r) { r.remove(); }
  );

  var rows = tbody.querySelectorAll('tr.leaderboard-row');
  // Same definition of "universe size" as applyHorizonBadges()'s _rankedKeys:
  // every row with a valid rank, irrespective of a UI filter's display:none —
  // hiding a row is a display choice, not a statement about whether it was
  // scored.
  var universeSize = Array.prototype.filter.call(
    rows, function (tr) { return tr.hasAttribute('data-rank'); }
  ).length;
  // A cut line only means anything while the table is in rank order. Sort by
  // Theme or by Composite descending and the band stops being contiguous — the
  // rows inside it scatter, so a single line cannot separate "in" from "out"
  // and would just be a rule under an arbitrary row. Column 0 ascending is the
  // rank sort (see _sortCol/_sortDir defaults).
  //
  // A guard, not an early return: the cards and pills at the end must still
  // re-render when the table is not in rank order, to show the cut rows gone.
  var rankOrder = (typeof _sortCol === 'undefined') || (_sortCol === 0 && _sortDir === 1);
  if (rankOrder) {

  var lastBuy = {}, lastHold = {};
  Array.prototype.forEach.call(rows, function (tr) {
    if (tr.style.display === 'none') { return; }
    var rank = parseFloat(tr.dataset.rank);
    if (isNaN(rank)) { return; }
    var region = tr.dataset.region || '';
    if (rank <= h.top_n) { lastBuy[region] = tr; }
    if (rank <= Rescore.exitRank(h, universeSize)) { lastHold[region] = tr; }
  });

  function nextVisibleLeaderboardRow(tr) {
    var next = tr.nextElementSibling;
    while (next && (next.style.display === 'none'
                    || !next.classList.contains('leaderboard-row'))) {
      next = next.nextElementSibling;
    }
    return next;
  }

  // Exposed as window.buildBandCutRowHtml for scan-history.js: past-scan rows
  // carry no data-rank, so it computes its own cut positions and borrows only
  // the markup.
  //
  // noteParts: array of {key, en} for a segment carrying its own text, or
  // {text} for a literal one (the interpolated rank number).
  function buildBandCutRowHtml(kind, eyebrowText, noteParts) {
    var noteHtml = noteParts.map(function (p) {
      return p.key ? '<span>' + p.en + '</span>' : p.text;
    }).join(' ');
    // .bcr-row is a flex DIV inside the <td>, not the <td> itself: adjacent
    // flex table cells merge into one anonymous cell (same wrapper as
    // .lc-cell). flex:1 on .bcr-rule absorbs whatever width the eyebrow and
    // note leave, so the note never wraps.
    return '<tr class="band-cut-row ' + kind + '"><td colspan="6">'
      + '<div class="bcr-row">'
      + '<span class="bcr-eyebrow">' + eyebrowText + '</span>'
      + '<span class="bcr-rule"></span>'
      + '<span class="bcr-note">' + noteHtml + '</span>'
      + '</div></td></tr>';
  }
  window.buildBandCutRowHtml = buildBandCutRowHtml;

  function insertCutRow(afterTr, kind, eyebrowText, noteParts) {
    afterTr.insertAdjacentHTML('afterend',
      buildBandCutRowHtml(kind, eyebrowText, noteParts));
  }

  Object.keys(lastBuy).forEach(function (region) {
    var tr = lastBuy[region];
    // Only a cut if something is actually below it; a line under the final row
    // separates nothing and reads as a stray border.
    if (!nextVisibleLeaderboardRow(tr)) { return; }
    insertCutRow(tr, 'buy', 'BUY BAND ENDS',
      [{key: 'band_buy_note', en: 'below this line: not a new buy'}]);
  });

  Object.keys(lastHold).forEach(function (region) {
    var tr = lastHold[region];
    if (!nextVisibleLeaderboardRow(tr)) { return; }
    // The exit cut is the more consequential of the two, so if the buffer left
    // no gap between them (both fall on the same last-visible row), remove any
    // buy-band row that insertion already placed here and let the exit row win.
    var existingBuy = tr.nextElementSibling;
    if (existingBuy && existingBuy.classList.contains('band-cut-row')
        && existingBuy.classList.contains('buy')) {
      existingBuy.remove();
    }
    var exitRankVal = Rescore.exitRank(h, universeSize);
    // "HOLD BAND ENDS", not "SELL LINE": naming the zone above it is what
    // stops ranks top_n+1..exitRank reading as a weaker BUY tier. They are
    // not — selectBook() keeps a holding anywhere inside the band and buys
    // nothing while the book is full (rescore.js, `free = top_n -
    // keepCount`), so the middle zone is "hold if owned, don't buy if not".
    // "at the next review", not a bare "is sold": nothing here sells
    // anything, and the rule only evaluates on the review calendar — the
    // beginner deck's Card 2 makes the same distinction in prose.
    insertCutRow(tr, 'exit', 'HOLD BAND ENDS', [
      {key: 'band_sell_note_prefix', en: 'a holding past rank'},
      {text: String(exitRankVal)},
      {key: 'band_sell_note_suffix', en: 'is sold at the next review'}
    ]);
  });

  } // if (rankOrder)

  // One call here covers every caller (sortTable(), applyFilters(),
  // applyHorizonBadges() and what triggers it), so the cards and pills stay in
  // step with the table without wiring of their own.
  if (typeof renderMobileCards === 'function') { renderMobileCards(); }
  if (typeof renderBuyBand === 'function') { renderBuyBand(); }
}

function applyHorizonBadges() {
  var h = currentHorizon();
  var pos = window.SMPositions;
  var rows = document.querySelectorAll('#leaderboard-table tr.leaderboard-row');
  // Same definition of "universe size" as applyBandBoundaries(): every row
  // with a valid rank. Not _rankedKeys.length: that exists only when holdings
  // are known.
  var universeSize = Array.prototype.filter.call(
    rows, function (tr) { return tr.hasAttribute('data-rank'); }
  ).length;
  // Computed once per call, not per row: it depends only on the active
  // horizon's calendar and the reader's ack, never on a row's own data.
  // Hold never mutes (see reviewStatus's docstring: "do nothing" has no
  // action to hold back), so this only ever gates entry/exit below.
  // currentReviewStatus() guards window.Rescore itself, so no need to repeat
  // that check here.
  var reviewDue = currentReviewStatus().due;
  var lang = 'en';
  // Whether the badge may be personalised at all. Without holdings the
  // action-aware rule would silently delete every Exit badge (nothing is held,
  // so nothing can be exited) — and signed-out visitors would lose the Exit
  // badges the build baked.
  var holdings = (pos && pos.holdingsState) ? pos.holdingsState() : 'unknown';
  // Computed once per pass, not per row: the book is a property of the whole
  // table. Null when holdings are unknown (signed out, or the read failed), in
  // which case no suffix is added and behaviour is exactly as before.
  var _bookState = null;
  if (holdings === 'ready' && window.Rescore && window.Rescore.selectBook) {
    var _rankedKeys = [], _heldKeys = [], _unbuyableKeys = [];
    // selectBook() reads rankedKeys[] POSITION as rank order (index 0 =
    // best). `rows` is in DOM order, which any column sort reorders, so sort
    // by the actual rank first.
    var _rankedRows = Array.prototype.filter.call(rows, function (tr) {
      var k = tr.dataset.themeKey || tr.dataset.themeId;
      return !!k && tr.hasAttribute('data-rank');
    });
    _rankedRows.sort(function (a, b) {
      return parseFloat(a.dataset.rank) - parseFloat(b.dataset.rank);
    });
    _rankedRows.forEach(function (tr) {
      var k = tr.dataset.themeKey || tr.dataset.themeId;
      _rankedKeys.push(k);
      if (pos.isHeld(tr)) { _heldKeys.push(k); }
      if (tr.dataset.unbuyable === '1') { _unbuyableKeys.push(k); }
    });
    _bookState = window.Rescore.selectBook(_rankedKeys, _heldKeys, h, _unbuyableKeys);
  }
  window.SM_BOOK_STATE = _bookState;   // read by the review panel
  // The held themes travel WITH the book state (one object, so they cannot get
  // out of step): the panel's "Book: n / target" line (Rescore.bookLine) counts
  // what the reader HOLDS, not the post-review book. selectBook's own result is
  // left as the parity tests see it; this is added after.
  if (_bookState) { _bookState.held = _heldKeys; }
  // Over-held books are never trimmed by the strategy itself, so the surplus
  // has to be visible or it runs indefinitely. Cleared first: the surplus
  // moves as ranks move, and a stale mark is worse than none.
  Array.prototype.forEach.call(rows, function (tr) {
    tr.classList.remove('position-surplus');
  });
  if (_bookState && _bookState.surplus.length) {
    _bookState.surplus.forEach(function (k) {
      var tr = _leaderboardRowForKey(k);
      if (tr) { tr.classList.add('position-surplus'); }
    });
  }
  Array.prototype.forEach.call(rows, function (tr) {
    var kind = null;
    var rank = parseFloat(tr.dataset.rank);
    // Rows rebuilt by scan-history.js for a PAST scan carry no data-rank
    // attribute: that view shows no action badges, because an old ranking is
    // not something to act on today. Leave them alone; scan-history.js writes
    // their rank highlight itself.
    //
    // Tested on the attribute, not on isNaN(rank): a row whose rank is empty
    // must keep going through the pass below so any stale badge is cleared.
    if (!tr.hasAttribute('data-rank')) { return; }
    if (window.Rescore && window.Rescore.badgeFor) {
      kind = window.Rescore.badgeFor(
        rank, h, holdings, holdings === 'ready' && pos.isHeld(tr),
        tr.dataset.unbuyable === '1', universeSize);
    }
    tr.dataset.setup = kind || '';
    // The ⚠ marker is the same fact as the Exit badge, so it is written here
    // rather than derived a second time in positions.js from the DOM the
    // previous pass happened to leave. Only when holdings are known, though:
    // in the band fallback an Exit badge says nothing about ownership.
    tr.classList.toggle('position-warn', kind === 'exit' && holdings === 'ready');

    // The highlighted rank badge follows the ACTIVE horizon's top_n. Written
    // here rather than in applyBandBoundaries() because it is a per-row property,
    // not a boundary: it must stay correct when the table is sorted by Theme or
    // Composite, where the cut lines are deliberately withdrawn.
    // The rank cell's left rail is the same fact as the badge tint, so it is
    // toggled from the same already-computed condition. The template bakes an
    // initial `in-band-rail` for the default horizon; without this the rail
    // would go stale the moment a reader switches horizon while the badge
    // beside it re-tinted.
    var rankBadge = tr.cells[0] ? tr.cells[0].querySelector('.rank-badge') : null;
    if (rankBadge && window.Rescore && window.Rescore.inBuyBand) {
      var inBand = window.Rescore.inBuyBand(rank, h);
      rankBadge.classList.toggle('in-buy-band', inBand);
      if (tr.cells[0]) { tr.cells[0].classList.toggle('in-band-rail', inBand); }
    }

    var nameCell = tr.cells[1];
    if (!nameCell) return;
    var badge = nameCell.querySelector('.setup-badge');
    if (!kind) { if (badge) badge.remove(); return; }
    if (!badge) {
      badge = document.createElement('span');
      // Before the Trend badge, not appended: the order the template bakes, and
      // the order of the sentence the methodology asks readers to construct
      // ("Enter, but falling"). insertBefore(x, null) appends, so a row whose
      // Trend badge is missing still behaves.
      nameCell.insertBefore(badge, nameCell.querySelector('.traj-badge'));
    }
    // Mute, don't hide: the badge KIND and TEXT stay exactly what they were —
    // only the styling class changes. A reader who checks daily still sees
    // the correct call, just visually quiet until it is actually due.
    var isMuted = !reviewDue && (kind === 'entry' || kind === 'exit');
    // What it looked like before this pass, to crossfade only a real change on a
    // reader's own horizon switch (window._animateBadges). A badge created now
    // has no before.
    var badgeBefore = badge.isConnected && badge.textContent ? badge.className + '|' + badge.textContent : null;
    badge.className = 'setup-badge ' + kind + (isMuted ? ' muted' : '');
    // The suffix says WHEN on the badge itself (the review date, or "no
    // slot"). .muted alone can't: it only reads as quiet next to an active
    // badge, which is usually not on screen.
    var suffix = "";
    if (kind === 'entry' && _bookState && _bookState.freeSlots === 0) {
      suffix = ' · no slot';
    } else if (!reviewDue && (kind === 'entry' || kind === 'exit')) {
      var nextISO = currentReviewStatus().nextDate;
      if (nextISO && window.Rescore && window.Rescore.shortDate) {
        suffix = ' · ' + window.Rescore.shortDate(nextISO, lang);
      }
    }
    badge.textContent = BADGE_TEXT_EN[kind] + suffix;
    if (window._animateBadges && badgeBefore !== null
        && badgeBefore !== badge.className + '|' + badge.textContent && window.SMMotion) {
      SMMotion.flash(badge, 'badge-in');
    }
    // data-suffix is a stable hook for the tests.
    if (suffix) {
      badge.setAttribute('data-suffix', suffix);
    } else {
      badge.removeAttribute('data-suffix');
    }
  });

  // applyFilters() (board-table.js, called below) ends in its own
  // applyBandBoundaries(), so call it directly only when applyFilters is
  // missing. Saves running the cut rows and pills twice per pass.
  if (typeof applyFilters !== 'function') { applyBandBoundaries(); }

  // "Hold" is a badge only a known holding can have, so without holdings its
  // filter chip could only ever empty the table.
  var holdChip = document.querySelector('.filter-chip[data-filter-value="hold"]');
  if (holdChip) {
    holdChip.hidden = holdings !== 'ready';
    // Hiding the chip without dropping the state it set would leave an invisible
    // filter on. _filterState lives in board-table.js, hence the guard.
    if (holdChip.hidden && typeof _filterState !== 'undefined' && _filterState) {
      _filterState.setup = _filterState.setup.filter(function (v) { return v !== 'hold'; });
      holdChip.classList.remove('active');
      holdChip.setAttribute('aria-pressed', 'false');
    }
  }

  if (typeof applyFilters === 'function') { applyFilters(); }

  if (typeof renderReviewPanel === 'function') { renderReviewPanel(); }
}

// Anything that changes sign-in or holdings re-runs the single pass rather
// than patching badges itself. That pass ends in applyBandBoundaries(), so the
// band cuts need no listener of their own. scan-history.js's showScan() is the
// one path that bypasses it (past-scan rows carry no data-rank).
document.addEventListener('sm:auth-changed', applyHorizonBadges);
document.addEventListener('sm:positions-changed', applyHorizonBadges);
