// The Horizon control and what it drives: the cost stats beside it, the
// review panel, the sliding toggle, page init, and switchHorizon().

// The selected horizon's cost, rendered beside the control. Only the numbers
// are written here; the unit words are baked in the template.
// animate is true only for the reader's own horizon switch: a changed number
// then fades up so the change is noticed. Every other pass sets the
// text and stays still.
function renderHorizonStats(key, animate) {
  var h = null;
  for (var i = 0; i < HORIZONS.length; i++) {
    if (HORIZONS[i].key === key) { h = HORIZONS[i]; break; }
  }
  if (!h) { return; }
  function put(el, text) {
    if (el.textContent === text) { return; }
    var had = el.textContent !== '';
    el.textContent = text;
    if (animate && had && window.SMMotion) { SMMotion.flash(el, 'num-in'); }
  }
  function set(id, value) {
    var el = document.getElementById(id);
    if (el) { put(el, String(value)); }
  }
  // The currently-rendered universe, not a build-time constant.
  var universeSize = document.querySelectorAll(
    '#leaderboard-table tr.leaderboard-row[data-rank]'
  ).length;
  // trades_per_year / median_holding_days are read live from
  // backtests/summary.json at build time (2026-08-31 churn-figure-honesty
  // fix), not from config — a preset with no committed backtest track
  // shows an em dash rather than "NaN".
  set('hz-held', h.top_n);
  set('hz-exit', Rescore.exitRank(h, universeSize));
  set('hz-hold', h.median_holding_days == null
      ? '—' : '~' + Math.round(h.median_holding_days) + 'd');
  set('hz-trades', h.trades_per_year == null
      ? '—' : Math.round(h.trades_per_year));
  // The two performance chips. Excess return in percentage points vs the
  // benchmark; null when the curve doesn't reach back that far, which shows
  // an em dash rather than a wrong number measured from a short track.
  function setChip(valueId, chipId, pp) {
    var el = document.getElementById(valueId);
    var chip = document.getElementById(chipId);
    if (!el || !chip) { return; }
    chip.classList.remove('chip-up', 'chip-down');
    if (pp == null) { put(el, '—'); return; }
    put(el, (pp >= 0 ? '+' : '') + pp.toFixed(1) + 'pp');
    chip.classList.add(pp >= 0 ? 'chip-up' : 'chip-down');
  }
  setChip('tr-m1', 'tr-m1-chip', h.m1);
  setChip('tr-m12', 'tr-m12-chip', h.m12);
  // Staleness is surfaced, never hidden: a silently absent element reads as
  // "deliberately off", which is how a FinBERT outage passed unnoticed for
  // 10 scans. Shows the as-of date inline once the artifact is old.
  var staleEl = document.getElementById('tr-stale');
  if (staleEl) {
    staleEl.hidden = !h.track_stale;
    if (h.track_stale && h.track_as_of) {
      staleEl.setAttribute('data-suffix', ' ' + h.track_as_of);
      staleEl.textContent = 'as of' + ' ' + h.track_as_of;
    } else {
      staleEl.removeAttribute('data-suffix');
      staleEl.textContent = '';
    }
  }
  // The guide dialog always names the as-of date and both windows' actual
  // from-dates -- curve points land on rebalance boundaries, so "1M"/"12M"
  // are the nearest rebalance AT OR BEFORE the target, not exactly 30/365
  // days (long rebalances bi-monthly, so its "1M" can run well past 30
  // days).
  set('guide-tr-as-of', h.track_as_of || '—');
  set('guide-tr-m1-from', h.m1_from || '—');
  set('guide-tr-m12-from', h.m12_from || '—');
}

// The review panel. Reads SM_BOOK_STATE (written by applyHorizonBadges) and
// currentReviewStatus(), and renders one of four states. Called at the end of
// applyHorizonBadges so it re-runs on every event that changes ranks, holdings
// or horizon -- the same funnel the badges use.
function renderReviewPanel() {
  var panel = document.getElementById('review-panel');
  if (!panel) { return; }
  var headline = document.getElementById('rp-headline');
  var actions = document.getElementById('rp-actions');
  var countEl = document.getElementById('rp-count');
  var dotsEl = document.getElementById('rp-dots');
  var doneBtn = document.getElementById('review-done-btn');
  var lang = 'en';
  var sd = (window.Rescore && window.Rescore.shortDate)
    ? function (iso) { return window.Rescore.shortDate(iso, lang); }
    : function (iso) { return iso || ''; };

  // The done check from the last render, if any: kept (not rebuilt) so a later
  // render does not restart a draw-in or cut it off part-way.
  var keptCheck = headline.querySelector('.rp-check');
  var status = currentReviewStatus();
  var book = window.SM_BOOK_STATE;
  panel.hidden = false;
  actions.innerHTML = '';
  // Cleared with the rest: the early returns below (stale calendar, signed out)
  // show no book, so they must not keep the previous render's dots.
  dotsEl.textContent = '';
  // Default hidden -- unhidden below only once a real book exists to mark
  // reviewed. Both early returns below (stale calendar, signed out) leave it at
  // this default rather than whatever a previous render left it as.
  doneBtn.hidden = true;

  // review_dates bakes only 6 dates from build time. CI rebuilds daily so this
  // should never fire in production -- but a dashboard left unbuilt for six
  // months would otherwise render "Next review · " with an empty date, which
  // reads as a broken page rather than a stale one. Say so plainly instead.
  if (!status.due && !status.nextDate) {
    headline.textContent = 'Review calendar is out of date — rebuild the dashboard.';
    countEl.textContent = '';
    return;
  }

  // Signed out: the date only. Holdings need a session, so there is no book to
  // report.
  if (!book) {
    headline.textContent = status.due
      ? 'Review due' + ' · ' + sd(status.dueDate)
      : 'Next review' + ' · ' + sd(status.nextDate);
    countEl.textContent = '';
    return;
  }

  doneBtn.hidden = !status.due;

  if (!status.due) {
    headline.textContent = 'Next review' + ' · ' + sd(status.nextDate);
    // Done: a review date has come due and the reader marked it reviewed. (Not
    // merely "none due yet" -- that is dueDate === null, and nothing was done.)
    // The check is decoration; the headline's text is unchanged.
    if (status.dueDate) {
      var check = keptCheck || _checkIcon();
      // Drawn in only for the click that marked the review done, never for a
      // check that was already there when the page loaded.
      if (!keptCheck && window._rpDrawCheck) { check.classList.add('draw'); }
      window._rpDrawCheck = false;
      headline.insertBefore(check, headline.firstChild);
    }
    var note = document.createElement('li');
    note.className = 'rp-note';
    note.textContent = 'No action until then.';
    actions.appendChild(note);
  } else {
    headline.textContent = 'Review due' + ' · ' + sd(status.dueDate);
    var nameOf = function (key) {
      var tr = _leaderboardRowForKey(key);
      var nm = tr && tr.querySelector('.theme-name');
      return nm ? nm.textContent.trim() : key;
    };
    book.sells.forEach(function (k) {
      var li = document.createElement('li');
      li.className = 'rp-sell';
      li.textContent = 'Sell' + ' — ' + nameOf(k);
      actions.appendChild(li);
    });
    book.buys.forEach(function (k) {
      var li = document.createElement('li');
      li.className = 'rp-buy';
      li.textContent = 'Buy' + ' — ' + nameOf(k);
      actions.appendChild(li);
    });
    // An unbuyable candidate wins the slot and the slot stays EMPTY (see
    // selectBook / simulate). Saying so beats naming a buy the reader cannot
    // make, and beats the name silently vanishing.
    book.blocked.forEach(function (k) {
      var li = document.createElement('li');
      li.className = 'rp-blocked';
      li.textContent = 'Slot stays empty' + ' — ' + nameOf(k);
      actions.appendChild(li);
    });
    if (!actions.children.length) {
      var ok = document.createElement('li');
      ok.className = 'rp-note';
      ok.textContent = 'No changes — your book already matches.';
      actions.appendChild(ok);
    }
  }

  // The lock control. Signed-in only: it locks a book that only exists with a
  // session. Reflects state rather than owning it -- SMBookLock is the source.
  var lockWrap = document.getElementById('rp-lock-wrap');
  var lockBox = document.getElementById('rp-lock');
  if (lockWrap && lockBox && window.SMBookLock) {
    lockWrap.hidden = false;
    var locked = window.SMBookLock.isLocked();
    lockBox.checked = locked;
    lockWrap.classList.toggle('is-locked', locked);
  }

  // Book count. Over-held is the consequential one: nothing trims it.
  var heldKeys = book.held || [];
  var target = currentHorizon().top_n;
  var line = (window.Rescore && window.Rescore.bookLine)
    ? window.Rescore.bookLine(book, heldKeys, target, status.due)
    : { text: 'Book' + ': ' + heldKeys.length + ' / ' + target, kind: '' };
  var countBefore = countEl.textContent;
  countEl.textContent = line.text;
  countEl.className = 'rp-count';
  if (line.kind) { countEl.classList.add(line.kind); }
  if (countBefore && countBefore !== line.text && window.SMMotion) { SMMotion.flash(countEl, 'num-in'); }
  if (window.Rescore && window.Rescore.bookDots) {
    var dots = window.Rescore.bookDots(heldKeys.length, target);
    ['held', 'free', 'over'].forEach(function (kind) {
      for (var i = 0; i < dots[kind]; i++) {
        var dot = document.createElement('span');
        dot.className = 'rp-dot ' + kind;
        dotsEl.appendChild(dot);
      }
    });
  }
}

// The review-done check: a stroked tick, drawn inline so it takes its colour
// from CSS (.rp-check) and needs no request.
function _checkIcon() {
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'rp-check');
  svg.setAttribute('viewBox', '0 0 14 14');
  svg.setAttribute('aria-hidden', 'true');
  var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M3 7.5 6 10.5 11 4');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.75');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

// Mirrors theme.js's updateControlUI(): reflect `key` on every button's
// aria-pressed, called both on init and from switchHorizon() so a
// programmatic call (a deep link, a test, the hidden <select>'s own
// onchange) keeps the visible control in step, not only the state.
function updateHorizonToggleUI(key, glide) {
  Array.prototype.forEach.call(document.querySelectorAll('.horizon-btn'), function (b) {
    b.setAttribute('aria-pressed', b.getAttribute('data-horizon-choice') === key ? 'true' : 'false');
  });
  placeHorizonThumb(glide);
}

// The thumb under the pressed button. Placed AFTER aria-pressed changes: the
// pressed label is bolder, so every button's offset and width are only final
// once the state is. glide is true only for a reader's own switch; init, a
// resize and the web font landing re-measure a changed layout, so they jump.
function placeHorizonThumb(glide) {
  var thumb = document.querySelector('.horizon-thumb');
  var btn = document.querySelector('.horizon-btn[aria-pressed="true"]');
  if (!thumb || !btn || !btn.offsetWidth) { return; }   // hidden: re-placed on resize
  var box = { x: btn.offsetLeft, w: btn.offsetWidth };
  if (!glide) { thumb.dataset.placed = ''; }
  if (window.SMMotion) { SMMotion.glideTo(thumb, box, { sizeByWidth: true }); }
  else { thumb.style.width = box.w + 'px'; thumb.style.transform = 'translateX(' + box.x + 'px)'; }
}
window.addEventListener('resize', function () { placeHorizonThumb(); });
window.addEventListener('load', function () { placeHorizonThumb(); });
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(function () { placeHorizonThumb(); });
}

// Sync the <select> to the restored state. Without this the control shows the
// first option while activeHorizon is whatever localStorage (or the config
// default) says — the page would render one band and label it another.
function initHorizonSelect() {
  var sel = document.getElementById('horizon-select');
  if (sel) { sel.value = activeHorizon; }
  updateHorizonToggleUI(activeHorizon);
  Array.prototype.forEach.call(document.querySelectorAll('.horizon-btn'), function (b) {
    b.addEventListener('click', function () { switchHorizon(b.getAttribute('data-horizon-choice')); });
  });
  renderHorizonStats(activeHorizon);
  // Shared by the Done button and the #rp-lock checkbox below -- both fire a
  // SMBookLock write and then need the panel/star UI re-synced from
  // whatever SMBookLock actually ended up holding, whether the write
  // succeeded or rejected (see the .then(refresh, refresh) call sites).
  function _refreshLockUI() {
    renderReviewPanel();
    if (window.SMPositions && window.SMPositions.refreshLockUI) {
      window.SMPositions.refreshLockUI();
    }
  }
  var doneBtn = document.getElementById('review-done-btn');
  if (doneBtn) {
    doneBtn.addEventListener('click', function () {
      window._rpDrawCheck = true;      // the next render draws the check in
      ackReview(currentHorizon().key);
      var next = currentReviewStatus().nextDate;
      // lock()'s `state` is only set inside its own .then() (fail-safe by
      // design -- Task 5) -- so the panel's own lock checkbox has to wait on
      // that resolution too, same as the checkbox's own handler just below,
      // or it renders unchecked for a beat right after the reader clicked Done.
      var p = (window.SMBookLock && next)
        ? window.SMBookLock.lock(next, currentHorizon().key)
        : null;
      // Same refresh function on BOTH success and failure: lock()/unlock()
      // deliberately propagate a write rejection rather than swallowing it
      // (Task 5), so a `.then(refresh)` with no rejection handler would skip
      // `refresh` entirely on a failed write -- leaving the checkbox/count
      // showing the OPTIMISTIC state the click asked for, not the real one
      // SMBookLock actually holds. Passing `refresh` as both arguments
      // re-syncs the UI from actual state either way.
      Promise.resolve(p).then(_refreshLockUI, _refreshLockUI);
    });
  }
  var lockBox = document.getElementById('rp-lock');
  if (lockBox) {
    lockBox.addEventListener('change', function () {
      if (!window.SMBookLock) { return; }
      var next = currentReviewStatus().nextDate;
      var p = lockBox.checked && next
        ? window.SMBookLock.lock(next, currentHorizon().key)
        : window.SMBookLock.unlock();
      Promise.resolve(p).then(_refreshLockUI, _refreshLockUI);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.bt-row'), function (tr) {
    tr.classList.toggle('active', tr.dataset.horizon === activeHorizon);
  });
  // Always, not only when the restored horizon differs from the baked one: this
  // pass also draws the band cuts, the cards and the review panel.
  applyHorizonBadges();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHorizonSelect);
} else {
  initHorizonSelect();
}

function switchHorizon(key) {
  activeHorizon = key;
  // Keep the control in step. The usual path is the <select>'s own onchange, so
  // it already matches — but a programmatic call (a deep link, a test) would
  // otherwise leave the dropdown displaying one horizon while the board, the
  // stats strip, the band lines and the alerts notice all describe another.
  var _sel = document.getElementById('horizon-select');
  if (_sel && _sel.value !== key) { _sel.value = key; }
  updateHorizonToggleUI(key, true);
  try { localStorage.setItem(_HORIZON_LS, key); } catch (e) { /* ignore */ }
  renderHorizonStats(key, true);
  // Badges crossfade only for the reader's own switch. Every other pass (first
  // load, holdings arriving) rewrites them in place.
  window._animateBadges = true;
  try { applyHorizonBadges(); } finally { window._animateBadges = false; }
  // A past scan's rows bake their band highlight at render time and are skipped
  // by applyHorizonBadges (no data-rank), so re-render to pick up the new band.
  if (window.SM_ACTIVE_SCAN_ID != null && typeof window.showScan === 'function') {
    window.showScan(window.SM_ACTIVE_SCAN_ID);
  }
  // Highlight the matching backtest row and redraw its curve.
  Array.prototype.forEach.call(document.querySelectorAll('.bt-row'), function (tr) {
    tr.classList.toggle('active', tr.dataset.horizon === key);
  });
  _rendered.backtest = false;
  renderBacktest();
}
