/* Position lock. "Freeze my book until the next review date."
 *
 * This is FRICTION AND A RECORD, NOT ENFORCEMENT, and must never be described
 * to the reader as a guarantee: the override is one click away by design. A
 * lock that could not be cleared would let this dashboard stop the reader
 * recording a trade they had actually made at their broker -- leaving the
 * board wrong, which is a worse failure than the impulsive trade the lock
 * exists to slow down.
 *
 * State lives in Supabase rather than localStorage on purpose: a per-browser
 * lock would leave the phone unlocked, and the phone is exactly where an
 * impulsive trade happens.
 */
(function () {
  "use strict";
  var sb = window.SMSupabase;   // shared client — see assets/supabase-client.js
  if (!sb) { return; }

  var state = null;             // {locked_until, horizon_key} | null once loaded
  var loaded = false;

  function load() {
    return sb.from("book_locks").select("horizon_key, locked_until, unlocked_at")
      .maybeSingle()
      .then(function (res) {
        loaded = true;
        // A failed read must not fabricate a lock: an unavailable lock that
        // silently blocked every toggle would be indistinguishable from a bug.
        state = (res && !res.error && res.data) ? res.data : null;
        return state;
      })
      .catch(function () { loaded = true; state = null; return null; });
  }

  function lockedUntil() {
    return (state && !state.unlocked_at) ? state.locked_until : null;
  }

  /* Locked only while today is still before the release date. The lock
   * expires on its own at the review; nothing has to clear it. */
  function isLocked() {
    var until = lockedUntil();
    if (!until) { return false; }
    var today = (window.Rescore && window.Rescore.localISODate)
      ? window.Rescore.localISODate() : null;
    return today ? today < until : false;
  }

  /* Both writers below mirror load()'s fail-safe discipline: local `state`
   * only advances once the write is CONFIRMED (a resolved result with no
   * `.error`). Setting it before the write would let a failed write report
   * a lock that does not exist. A rejection is not swallowed (no .catch()),
   * so the caller sees it. */
  function lock(untilISO, horizonKey) {
    return sb.from("book_locks").upsert(
      { horizon_key: horizonKey, locked_until: untilISO, unlocked_at: null },
      { onConflict: "user_id" })
      .then(function (res) {
        if (res && !res.error) {
          state = { horizon_key: horizonKey, locked_until: untilISO, unlocked_at: null };
        }
        return res;
      });
  }

  function unlock() {
    var ts = new Date().toISOString();
    return sb.from("book_locks")
      .update({ unlocked_at: ts })
      .not("locked_until", "is", null)
      .then(function (res) {
        if (res && !res.error && state) { state.unlocked_at = ts; }
        return res;
      });
  }

  window.SMBookLock = {
    load: load, isLocked: isLocked, lockedUntil: lockedUntil,
    lock: lock, unlock: unlock,
    isLoaded: function () { return loaded; }
  };

  /* Load the lock once per sign-in, so it holds across reloads and devices,
   * and reset it on sign-out so one user's lock cannot leak into the next
   * (same pattern as positions.js). `sb.auth` is guarded because the test
   * mocks stub only `.from()`. */
  var _signedIn = false;
  function _afterLoad() {
    // Tell what is on screen to re-render from the new state. Guarded on
    // `document`: the Node tests stub `window` but not `document`.
    if (typeof document !== "undefined" && document.dispatchEvent) {
      document.dispatchEvent(new CustomEvent("sm:lock-changed"));
    }
    if (window.SMPositions && typeof window.SMPositions.refreshLockUI === "function") {
      window.SMPositions.refreshLockUI();
    }
    if (typeof window.renderReviewPanel === "function") {
      window.renderReviewPanel();
    }
  }
  if (sb.auth && typeof sb.auth.onAuthStateChange === "function") {
    sb.auth.onAuthStateChange(function (_event, session) {
      var now = !!(session && session.user);
      if (now && !_signedIn) {
        _signedIn = true;
        load().then(_afterLoad);
      } else if (!now && _signedIn) {
        _signedIn = false;
        state = null;
        loaded = false;
        _afterLoad();
      }
    });
  }
})();
