// The leaderboard table: breakdown rows, filters, sorting, keyboard access,
// and row-click expansion.

// ----- Breakdown toggle -----
function toggleBreakdown(id) {
  var bdRow = document.getElementById('bd-' + id);
  var row   = document.querySelector('.leaderboard-row[data-theme-id="' + id + '"]');
  if (!bdRow) return;
  // Accordion: one open breakdown at a time. Without this a reader could
  // expand every theme and then had to collapse each one by hand -- asked
  // for 2026-08-25. Reuses _collapseBreakdown() rather than clearing the
  // class here, so the "close a panel from outside its own toggle" rule
  // (which also has to reset aria-expanded on the row) lives in exactly one
  // place; applyFilters() has always used it for the same purpose.
  if (!bdRow.classList.contains('open')) {
    Array.prototype.forEach.call(
      document.querySelectorAll('.breakdown-row.open'), function (other) {
        if (other !== bdRow) { _collapseBreakdown(other.id.replace(/^bd-/, '')); }
      });
  }
  bdRow.classList.toggle('open');
  if (row) row.setAttribute('aria-expanded', bdRow.classList.contains('open') ? 'true' : 'false');
}

// ----- Sortable table -----
var _sortCol = 0, _sortDir = 1; // dir: 1=asc, -1=desc

// ----- Leaderboard filtering -----
// Visibility-only: filters decide which rows show, sortTable decides order.
var _filterState = { setup: [], trend: [], thresholds: [] };

var _TREND_GROUPS = {
  rising:  ['up', 'strong_up'],
  flat:    ['flat'],
  falling: ['down', 'strong_down']
};

var _FILTER_MSG_SHOWING = 'Showing %X of %N';

function _filterAnyActive() {
  return !!(_filterState.setup.length || _filterState.trend.length
            || _filterState.thresholds.length);
}

function _matchesSetup(r) {
  if (!_filterState.setup.length) return true;
  return _filterState.setup.indexOf(r.dataset.setup || '') !== -1;
}

function _matchesTrend(r) {
  if (!_filterState.trend.length) return true;
  var state = r.dataset.trend || '';
  for (var i = 0; i < _filterState.trend.length; i++) {
    var grp = _TREND_GROUPS[_filterState.trend[i]] || [];
    if (grp.indexOf(state) !== -1) return true;
  }
  return false;
}

function _matchesThresholds(r) {
  // Each active threshold is an independent AND predicate. A missing attribute
  // parses to NaN, and every comparison with NaN is false — so it fails, which
  // is what we want (an unscored/unranked row is not "> 0" or "top 5").
  var t = _filterState.thresholds;
  for (var i = 0; i < t.length; i++) {
    if (t[i] === 'composite_pos' && !(parseFloat(r.dataset.composite) > 0)) return false;
    if (t[i] === 'change_pos'    && !(parseFloat(r.dataset.change) > 0))    return false;
    if (t[i] === 'top5'          && !(parseInt(r.dataset.rank, 10) <= 5))   return false;
  }
  return true;
}

function _collapseBreakdown(themeId) {
  // Breakdown rows show via the `open` class, so remove the class instead of
  // setting an inline display (an inline style would override `.open` and keep
  // the row collapsed even after the filter is cleared).
  if (!themeId) return;
  var bd = document.getElementById('bd-' + themeId);
  if (bd) bd.classList.remove('open');
  // Keep the row's disclosure state in step, exactly as toggleBreakdown() does
  // — a filter that collapses the panel must not leave aria-expanded="true".
  var row = document.querySelector('.leaderboard-row[data-theme-id="' + themeId + '"]');
  if (row) row.setAttribute('aria-expanded', 'false');
}

function _updateFilterCount(shown, total) {
  var el = document.getElementById('filter-count');
  if (!el) return;
  el.textContent = _filterAnyActive()
    ? _FILTER_MSG_SHOWING.replace('%X', shown).replace('%N', total)
    : '';
}

function applyFilters() {
  var tbody = document.querySelector('#leaderboard-table tbody');
  if (!tbody) return;
  var rows = tbody.querySelectorAll('tr.leaderboard-row');
  var shown = 0;
  Array.prototype.forEach.call(rows, function (r) {
    var ok = _matchesSetup(r) && _matchesTrend(r) && _matchesThresholds(r);
    r.style.display = ok ? '' : 'none';
    if (ok) { shown++; } else { _collapseBreakdown(r.dataset.themeId); }
  });
  // The cut lines anchor to the last VISIBLE row inside each band, so they have
  // to be redrawn whenever visibility changes or they stay on a hidden row.
  if (typeof applyBandBoundaries === 'function') { applyBandBoundaries(); }
  _updateFilterCount(shown, rows.length);
  var nm = document.getElementById('filter-no-match');
  if (nm) nm.style.display = (shown === 0 && rows.length > 0) ? '' : 'none';
  var clear = document.getElementById('filter-clear');
  if (clear) clear.hidden = !_filterAnyActive();
}

function clearFilters() {
  _filterState = { setup: [], trend: [], thresholds: [] };
  // NOT scoped to the disclosed filter bar's id — .control-chip lives
  // outside it and must be reset too, or Clear would leave a curated chip
  // pressed. Shares _setChipPressed with _syncChipState below rather than
  // toggling classList/aria-pressed inline a second time — found in
  // whole-branch review, this used to be its own independent copy of the
  // same two-line toggle.
  var chips = document.querySelectorAll('[data-filter-group][data-filter-value]');
  Array.prototype.forEach.call(chips, function (c) { _setChipPressed(c, false); });
  applyFilters();
}

function setFilterBarVisible(visible) {
  // Both halves of the split filter UI: the disclosed full set AND the
  // always-visible curated chips — a past scan's rows carry no filter
  // data-attributes, so both must disappear together or a reader could
  // tap a curated chip that silently does nothing.
  var bar = document.getElementById('leaderboard-filter-bar');
  if (bar) bar.style.display = visible ? '' : 'none';
  var controlChips = document.querySelector('.control-chips');
  if (controlChips) controlChips.style.display = visible ? '' : 'none';
}

// Every element sharing a data-filter-group/data-filter-value pair reflects
// the SAME toggle — a curated .control-chip in the always-visible row and
// its counterpart .filter-chip inside the disclosed full set. Called after
// state changes so neither view can show a pressed state the other
// disagrees with.
// The one place that toggles a chip's own visual pressed state — both
// _syncChipState (a single group/value pair) and clearFilters (every
// chip at once) call this rather than each keeping an independent copy
// of the same classList/aria-pressed toggle.
function _setChipPressed(el, active) {
  el.classList.toggle('active', active);
  el.setAttribute('aria-pressed', active ? 'true' : 'false');
}

function _syncChipState(group, value, active) {
  var selector = '[data-filter-group="' + group + '"][data-filter-value="' + value + '"]';
  Array.prototype.forEach.call(document.querySelectorAll(selector), function (c) {
    _setChipPressed(c, active);
  });
}

(function _wireFilterChips() {
  // NOT scoped to the disclosed filter bar's id — .control-chip lives
  // outside it, in the always-visible row, and needs the same click wiring.
  var chips = document.querySelectorAll('[data-filter-group][data-filter-value]');
  Array.prototype.forEach.call(chips, function (chip) {
    chip.addEventListener('click', function () {
      var group = chip.dataset.filterGroup;
      var arr = _filterState[group];
      if (!arr) return;
      var val = chip.dataset.filterValue;
      var i = arr.indexOf(val);
      var active = i === -1;
      if (active) { arr.push(val); } else { arr.splice(i, 1); }
      _syncChipState(group, val, active);
      applyFilters();
    });
  });
  var clearBtn = document.getElementById('filter-clear');
  if (clearBtn) clearBtn.addEventListener('click', clearFilters);
})();

window.applyFilters = applyFilters;
window.clearFilters = clearFilters;
window.setFilterBarVisible = setFilterBarVisible;

// The one-time fade-up of the top rows plays under html.first-paint. It comes off
// once it has run, so a scan-history switch never replays
// it. With JS off the class stays, and the rows simply end visible.
setTimeout(function () { document.documentElement.classList.remove('first-paint'); }, 700);

// The header hairline shows only while the header is actually stuck.
(function () {
  var s = document.querySelector('.sticky-sentinel');
  var t = document.getElementById('leaderboard-table');
  if (!s || !t || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (e) {
    t.toggleAttribute('data-stuck', !e[0].isIntersecting);
  }).observe(s);
})();

function sortTable(col) {
  if (_sortCol === col) {
    _sortDir *= -1;
  } else {
    _sortCol = col;
    _sortDir = 1;
  }
  // A reader's own sort ends the first-paint intro at once: an intro animation
  // still running on the rows owns their transform, which shadows the glide on
  // them (but not on their breakdown panels), so rows would jump while panels
  // glide. It also cancels the intro, so it cannot affect the measurement below.
  document.documentElement.classList.remove('first-paint');
  // Without motion.js, or under reduced motion, flip() just runs the reorder.
  if (window.SMMotion) {
    // Each row's breakdown panel follows it in the DOM, so it moves too and has
    // to glide with it: an open panel left out would jump to its final place
    // while its row was still en route. Closed ones measure 0 before and after
    // and are skipped.
    var movers = [];
    document.querySelectorAll('#leaderboard-table tbody tr.leaderboard-row').forEach(function (r) {
      movers.push(r);
      var bd = r.dataset.themeId && document.getElementById('bd-' + r.dataset.themeId);
      if (bd) { movers.push(bd); }
    });
    SMMotion.flip(movers, _applyLeaderboardSort);
  } else {
    _applyLeaderboardSort();
  }
}

// Re-orders the leaderboard by the current _sortCol/_sortDir. Split from
// sortTable() so SMMotion.flip() can run the reorder between its two measurements.
function _applyLeaderboardSort() {
  var col     = _sortCol;
  var table   = document.getElementById('leaderboard-table');
  var tbody   = table.querySelector('tbody');
  var headers = table.querySelectorAll('thead th');
  var rows = Array.from(tbody.querySelectorAll('tr.leaderboard-row'));

  headers.forEach(function(h, i) {
    h.classList.remove('sort-asc', 'sort-desc');
    if (i === col) h.classList.add(_sortDir === 1 ? 'sort-asc' : 'sort-desc');
  });

  rows.sort(function(a, b) {
    var aCell = a.querySelectorAll('td')[col];
    var bCell = b.querySelectorAll('td')[col];

    // Column 3 (Level / Change) holds two numbers in one cell's text, which
    // the generic innerText-parse below cannot disambiguate — read the
    // explicit sort key instead (decided: sorts by Level).
    if (col === 3) {
      var aVal = aCell ? parseFloat(aCell.dataset.sortValue) : NaN;
      var bVal = bCell ? parseFloat(bCell.dataset.sortValue) : NaN;
      if (!isNaN(aVal) && !isNaN(bVal)) return (aVal - bVal) * _sortDir;
      if (isNaN(aVal) && isNaN(bVal)) return 0;
      return (isNaN(aVal) ? -1 : 1) * _sortDir;
    }

    // Theme (col 1) sorts by the name alone. The cell also holds the ticker,
    // badges and, for a signed-in reader, the star toggle (positions.js), whose
    // glyph would otherwise sort held themes apart from the rest.
    if (col === 1) {
      var aName = aCell ? aCell.querySelector('.theme-name') : null;
      var bName = bCell ? bCell.querySelector('.theme-name') : null;
      var aTheme = (aName || aCell || {}).innerText || '';
      var bTheme = (bName || bCell || {}).innerText || '';
      return aTheme.trim().localeCompare(bTheme.trim()) * _sortDir;
    }

    var aText = aCell ? aCell.innerText.trim() : '';
    var bText = bCell ? bCell.innerText.trim() : '';

    aText = aText.replace(/[▲▼]/g, '').trim();
    bText = bText.replace(/[▲▼]/g, '').trim();

    // U+2212 back to an ASCII minus first: the signed format the composite and
    // Level/Change cells use renders negatives with a real minus sign, which
    // parseFloat does not understand.
    var aNum = parseFloat(aText.replace(/[+,−]/g, function(m) { return m === '−' ? '-' : ''; }));
    var bNum = parseFloat(bText.replace(/[+,−]/g, function(m) { return m === '−' ? '-' : ''; }));

    if (!isNaN(aNum) && !isNaN(bNum)) return (aNum - bNum) * _sortDir;
    // A value and a placeholder ("—") are not comparable as text: mixing the two
    // rules made the order depend on which pair the sort happened to compare.
    // Placeholders go together at the low end instead, a consistent order.
    if (!isNaN(aNum) !== !isNaN(bNum)) return (isNaN(aNum) ? -1 : 1) * _sortDir;
    return aText.localeCompare(bText) * _sortDir;
  });

  // Re-append sorted rows, each followed by its own breakdown panel.
  rows.forEach(function(r) {
    tbody.appendChild(r);
    var themeId = r.dataset.themeId;
    if (themeId) {
      var bd = document.getElementById('bd-' + themeId);
      if (bd) tbody.appendChild(bd);
    }
  });

  // The rows just moved. Without this the band cut lines stay on whichever rows
  // happened to hold them before the sort, landing mid-table under arbitrary
  // themes; applyBandBoundaries() also clears them entirely once the order is
  // no longer by rank.
  if (typeof applyBandBoundaries === 'function') { applyBandBoundaries(); }
}


// Keyboard support for interactive table elements
document.getElementById('leaderboard-table')?.addEventListener('keydown', function(e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  var t = e.target;
  if (t.matches('th[onclick]') || t.matches('.leaderboard-row')) {
    e.preventDefault();
    t.click();
  }
});

// No equivalent keydown-forwarding handler for mobile cards: this used to
// exist here (removed 2026-09-12) because the card itself was a <div
// role="button" tabindex="0">, and a div's role="button" gets none of a
// real <button>'s native Enter/Space activation for free -- it had to be
// added by hand, mirroring the table's own delegated handler above for the
// identical role="button" gap on .leaderboard-row. Replacing that div with
// a real <button class="card-expand-hit"> (see renderMobileCards(), and the
// BACKLOG.md Done entry on the nested-interactive-content fix that drove
// it) removed the gap itself, not just this workaround for it: a native
// button already fires 'click' on Enter/Space with no JS at all.

// The discontinued sentiment blend control saved its state in localStorage. Clear
// it so a stale preference can never be picked up if anything ever reuses these
// key names. Safe to delete once no reader can still hold them.
try {
  localStorage.removeItem("sentimentEnabled");
  localStorage.removeItem("sentimentWeight");
} catch (e) {}

// Delegated click handler for leaderboard row expansion
document.getElementById('leaderboard-table')?.addEventListener('click', function(e) {
  var row = e.target.closest('.leaderboard-row');
  if (row) {
    var id = row.getAttribute('data-theme-id');
    if (id) toggleBreakdown(id);
  }
});
