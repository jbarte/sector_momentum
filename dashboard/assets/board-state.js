// Board state shared by the other board-*.js scripts: the active horizon
// (restored from localStorage), the per-preset review acknowledgment, and row
// lookup. The build-time config (HORIZONS, COHORT_REGIONS, ...) comes from the
// inline <script> in index.html.j2, which runs first.

var activeHorizon = HORIZON_DEFAULT.key;

var _HORIZON_LS = "sm_horizon";
try {
  var _saved = localStorage.getItem(_HORIZON_LS);
  if (_saved && HORIZONS.some(function (h) { return h.key === _saved; })) {
    activeHorizon = _saved;
  }
} catch (e) { /* private mode: fall back to the default */ }

function currentHorizon() {
  for (var i = 0; i < HORIZONS.length; i++) {
    if (HORIZONS[i].key === activeHorizon) { return HORIZONS[i]; }
  }
  return HORIZON_DEFAULT;
}

// Per-preset "I've seen this review" acknowledgment, keyed by horizon key so
// switching preset does not carry one preset's Done click onto another's
// calendar. One object rather than one key per preset: HORIZONS can grow
// without this needing a matching localStorage migration.
var _REVIEW_ACK_LS = "sm_review_ack";

function getReviewAck(key) {
  try {
    var raw = localStorage.getItem(_REVIEW_ACK_LS);
    var map = raw ? JSON.parse(raw) : {};
    return map[key] || null;
  } catch (e) { return null; /* private mode, or corrupt JSON: fail open */ }
}

function ackReview(key) {
  try {
    var raw = localStorage.getItem(_REVIEW_ACK_LS);
    var map = raw ? JSON.parse(raw) : {};
    map[key] = window.Rescore.localISODate();
    localStorage.setItem(_REVIEW_ACK_LS, JSON.stringify(map));
  } catch (e) { /* private mode: the click still mutes this render, just not
                   a future page load — acceptable, matches every other
                   localStorage preference on this page. */ }
  applyHorizonBadges();
}

// The active horizon's due/muted state, recomputed fresh on every call —
// never cached, so it is always correct relative to the reader's actual
// clock even on a page built days ago.
//
// Guarded on window.Rescore like every other call site: applyHorizonBadges()
// calls this early, so a throw here (rescore.js blocked or stale) would abort
// the badges, the band cuts and the review panel with it.
function currentReviewStatus() {
  if (!window.Rescore || !window.Rescore.reviewStatus || !window.Rescore.localISODate) {
    return { due: true, dueDate: null, nextDate: null };
  }
  var h = currentHorizon();
  return window.Rescore.reviewStatus(
    h.review_dates, window.Rescore.localISODate(), getReviewAck(h.key));
}

// Row lookup shared by applyHorizonBadges() (the surplus mark) and
// renderReviewPanel() (nameOf()). A key is data-theme-key, or data-theme-id for
// a row that has only that.
function _leaderboardRowForKey(key) {
  return document.querySelector('.leaderboard-row[data-theme-key="' + key + '"]')
      || document.querySelector('.leaderboard-row[data-theme-id="' + key + '"]');
}

// Badge text per kind. applyHorizonBadges() (board-band.js) is the single
// writer of every leaderboard badge; holdings decide Enter vs Hold (see
// Rescore.badgeForRank).
var BADGE_TEXT_EN = { entry: '▲ Enter', hold: '● Hold', exit: '▼ Exit' };
