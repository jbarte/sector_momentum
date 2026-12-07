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
      // .innerHTML, not .textContent — same read-projection bug as
      // renderMobileCards() above, and the same fix: .textContent decodes
      // entities back to plain text, which `html += ... + b.name + ...`
      // below then reinjects unescaped via host.innerHTML = html, undoing
      // the table builder's own escaping. Found alongside it in the same
      // review round, 2026-08-23.
      name: themeName ? themeName.innerHTML : ''
    });
  });

  // Rank order, not table order. The band is a set, and every pill prints its
  // own rank — so following a Theme or Composite sort would show "1 2 4 3",
  // which reads as a bug rather than as the table's sort. Found in review at
  // the browser gate. NaN ranks (a row with no rank) sort
  // last rather than scrambling the rest.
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
  // Guards the rest of this function rather than an early return: cards
  // (renderMobileCards() at the very end) must still run when NOT in rank
  // order — sorting by Theme correctly clears band-cut rows above, and cards
  // need to reflect that "no band cut" state too, not just skip the rebuild
  // entirely and go stale. An early return here would have made that call
  // unreachable on every non-rank sort — caught before shipping by tracing
  // this path, not by the substring-only test written for the call itself.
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

  // Exposed as window.buildBandCutRowHtml — scan-history.js's showScan() also
  // needs this markup. Its rows deliberately carry no data-rank attribute
  // (see the comment on railClass in that file), which is exactly what this
  // function's callers below rely on to find a row at all, so scan-history.js
  // computes its own cut positions from its in-memory rank data and calls
  // this for the markup only, rather than sharing the DOM-attribute-driven
  // pass below.
  //
  // noteParts: array of {key, en} for a segment carrying its own text, or
  // {text} for a literal one (the interpolated rank number).
  function buildBandCutRowHtml(kind, eyebrowText, noteParts) {
    var noteHtml = noteParts.map(function (p) {
      return p.key ? '<span>' + p.en + '</span>' : p.text;
    }).join(' ');
    // .bcr-row is a flex DIV inside the <td>, not the <td> itself — Stage 1
    // already hit the bug this avoids: two ADJACENT flex table cells merge
    // into one anonymous cell (see .lc-cell's identical wrapper pattern).
    // flex:1 on .bcr-rule lets it absorb whatever width the eyebrow/note
    // don't need, rather than a guessed calc() budget that wrapped the note
    // onto two lines the first time this was measured live.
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

  // One call here covers every caller of applyBandBoundaries() —
  // sortTable(), applyFilters(), applyHorizonBadges() (and everything that
  // triggers it: page load, switchHorizon(), ackReview(), the sm:* events)
  // — so cards stay in sync with the table
  // with no separate wiring in any of those places.
  if (typeof renderMobileCards === 'function') { renderMobileCards(); }
  if (typeof renderBuyBand === 'function') { renderBuyBand(); }
}

function applyHorizonBadges() {
  var h = currentHorizon();
  var pos = window.SMPositions;
  var rows = document.querySelectorAll('#leaderboard-table tr.leaderboard-row');
  // Same definition of "universe size" as applyBandBoundaries(): every row
  // with a valid rank. Computed unconditionally here — unlike _rankedKeys
  // below, which only exists inside the holdings==='ready' branch and would
  // be undefined (throwing on .length) for a guest/unknown-holdings render,
  // exactly the common case this function runs in on every page load.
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
    // best) -- it never looks at data-rank itself. `rows` is queried in
    // current DOM order, which sortTable() (Composite, Theme, Rank Δ, ...)
    // freely reorders, so collecting straight off `rows` silently ties the
    // book's sell/buy list to whatever column a signed-in reader happened to
    // have clicked last. Sorted here by the actual rank instead, so the
    // result is correct independent of DOM/sort order -- whole-branch
    // review finding.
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
  window.SM_BOOK_STATE = _bookState;   // read by the review panel (Task 3)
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
    // ATTRIBUTE at all: that view deliberately shows no action badges, because a
    // ranking from three weeks ago is not something to act on today. Leave those
    // rows alone — otherwise this pass strips their rank-badge highlight, which
    // the old hardcoded class survived only because nothing ever rewrote it.
    // scan-history.js writes that highlight itself, from the active horizon.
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
    // Self-describing suffix. The badge used to state only WHAT (Enter/Exit)
    // and relied on .muted to convey WHEN -- a signal only detectable by
    // comparison against an active badge that is not on screen. It failed:
    // the reader traded on every rank change for weeks. The suffix states the
    // timing (and the no-slot case) on the badge itself.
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
    // data-suffix is read only by tests (the DOM-driven regression suite for
    // this exact suffix) -- kept as a stable, cheap hook rather than having
    // each test re-derive the suffix text itself.
    if (suffix) {
      badge.setAttribute('data-suffix', suffix);
    } else {
      badge.removeAttribute('data-suffix');
    }
  });

  // applyFilters() (below) ends with its own applyBandBoundaries() call
  // (guarded only on that function existing, which it always does here --
  // both are declared in this same script block), so calling it here too
  // would run applyBandBoundaries()'s cut-row recompute and renderBuyBand()
  // TWICE in the same tick for no benefit. Call it directly only in the
  // fallback branch, where applyFilters() itself is unavailable and nothing
  // else in this function will call it.
  //
  // NOT load-bearing for the double/triple-render bug any more: since
  // renderMobileCards() itself coalesces repeated calls within one tick
  // (see its own comment), removing this guard would no longer bring that
  // bug back -- it would only make applyBandBoundaries()'s cheaper cut-row/
  // renderBuyBand() work run twice. Kept as a minor efficiency, not a
  // correctness requirement. See notes/specs/2026-08-25-
  // mobile-render-coalescing-design.md.
  if (typeof applyFilters !== 'function') { applyBandBoundaries(); }

  // "Hold" is a badge only a known holding can have, so without holdings its
  // filter chip could only ever empty the table.
  var holdChip = document.querySelector('.filter-chip[data-filter-value="hold"]');
  if (holdChip) {
    holdChip.hidden = holdings !== 'ready';
    // Hiding the chip without dropping the state it set would leave an invisible
    // filter on. The guard is for the init call, which can run before
    // _filterState's `var` is evaluated.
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
