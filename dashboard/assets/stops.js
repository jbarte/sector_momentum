/* Pure stop-distance math: no DOM, no Supabase. Kept outside the
 * config-gated IIFE below, as a top-level `var`, so node tests can reach it
 * without any Supabase config (their `window` stub is a plain object). */
var SMStopDistance = (function () {
  // drawdown is <= 0 (e.g. -0.07); stopFrac is > 0 (e.g. 0.12). Clamped to
  // [0, 1]: a position that fell hard between two scans can already be past
  // its stop by the time this reading was taken (see src/alerts.py's
  // collect_stop_events), and the bar must not overflow.
  function computeProximity(drawdown, stopFrac) {
    if (!stopFrac || stopFrac <= 0) { return 0; }
    var p = drawdown / -stopFrac;
    return Math.max(0, Math.min(1, p));
  }

  // Two segments, so the midpoint (p = 0.5) is a dark, theme-aware neutral
  // (var(--fg1)) rather than the muddy brown a direct var(--up)->var(--down)
  // mix produces in this palette. Colour is never the only signal: the
  // number beside the bar carries the same information.
  function proximityColor(p) {
    if (p <= 0.5) {
      return "color-mix(in srgb, var(--fg1) " + Math.round(p * 200) + "%, var(--up))";
    }
    return "color-mix(in srgb, var(--down) " + Math.round((p - 0.5) * 200) + "%, var(--fg1))";
  }

  return {computeProximity: computeProximity, proximityColor: proximityColor};
})();

if (typeof window !== "undefined") { window.SMStopDistance = SMStopDistance; }

/* Trailing stop-loss markers on held rows.
 *
 * Reads public.position_stops (SELECT-only under RLS; the scan is the sole
 * writer) and marks each latched row with a "breached" chip. Also reads
 * public.position_stop_distance (same SELECT-only/scan-writes shape) and
 * renders a fill bar for a starred, opted-in position that has NOT yet
 * breached, showing how close it is to its stop. A row shows the chip OR the
 * bar, never both -- the chip always wins the scan a position breaches (see
 * decorate()). Fail-open in every direction: any missing piece (config,
 * table, or a rejecting query) leaves the page exactly as rendered — a stop
 * marker is worth nothing if its absence can break the leaderboard.
 *
 * The drawdown shown is measured from the peak SINCE THE ROW WAS STARRED, not
 * from a purchase price. positions carries no cost basis, so the number would
 * read as wrong to anyone who bought at a different time unless the page says
 * which peak it means — hence stop_chip_tip. */
(function () {
  var cfg = window.SUPABASE_CONFIG;
  if (!cfg || !cfg.url || !cfg.key || !window.SMSupabase) return;

  var sb = window.SMSupabase;
  var stopFrac = window.SM_TRAILING_STOP_FRAC;
  // Without a valid stop fraction the bar is skipped: a 0% green bar would
  // assert "nowhere near its stop" when that is unknown.
  var hasValidStopFrac = typeof stopFrac === "number" && isFinite(stopFrac) && stopFrac > 0;

  function rowKey(itemType, region, name) {
    return itemType + "|" + region + "|" + name;
  }

  function keyForRow(tr) {
    if (tr.dataset.region === "THEME") {
      return rowKey("theme", "", tr.dataset.sector || tr.dataset.theme);
    }
    return rowKey("sector", tr.dataset.region || "", tr.dataset.sector);
  }

  // Builds the bar shown INSTEAD OF the chip, for a starred, opted-in
  // position that has not yet breached. The FILL width is proportional
  // (SMStopDistance.computeProximity); the NUMBER beside it is the real
  // drawdown, in the same unit as the breach chip -- not the proximity
  // percentage, so the number never jumps when a position breaches.
  function buildDistanceEl(row) {
    var pct = Math.abs(Math.round(100 * Number(row.drawdown)));
    var p = SMStopDistance.computeProximity(Number(row.drawdown), stopFrac);

    var wrap = document.createElement("span");
    wrap.className = "stop-distance";

    var track = document.createElement("span");
    track.className = "stop-distance-track";
    var fill = document.createElement("span");
    fill.className = "stop-distance-fill";
    fill.style.width = Math.round(p * 100) + "%";
    // Where color-mix() is unsupported the browser drops this inline colour
    // and the class rule's fallback (var(--fg4)) applies.
    fill.style.backgroundColor = SMStopDistance.proximityColor(p);
    track.appendChild(fill);

    var label = document.createElement("span");
    label.className = "stop-distance-pct";
    label.textContent = "-" + pct + "%";

    wrap.appendChild(track);
    wrap.appendChild(label);

    // Omit the alert sentence rather than print "NaN%" if the stop fraction
    // is missing.
    var stopPct = Math.round(100 * stopFrac);
    var hasStopPct = isFinite(stopPct);
    wrap.title = "Currently " + pct + "% below its peak since you starred it, as of "
               + row.as_of + "."
               + (hasStopPct ? " An alert fires if it closes " + stopPct + "% below peak." : "");
    return wrap;
  }

  function decorate(stopsByKey, distanceByKey) {
    var rows = document.querySelectorAll("tr.leaderboard-row");
    Array.prototype.forEach.call(rows, function (tr) {
      var existingChip = tr.querySelector(".stop-chip");
      if (existingChip) existingChip.remove();
      var existingBar = tr.querySelector(".stop-distance");
      if (existingBar) existingBar.remove();

      var key = keyForRow(tr);
      var stop = stopsByKey[key];
      var distance = distanceByKey[key];

      if (!stop && !distance) { tr.classList.remove("position-stopped"); return; }

      // The bar and the chip share the "To stop" column (.stop-cell), one
      // status slot per row, so the bars line up and can be compared. A row
      // without that cell gets nothing; every builder emits it (index.html.j2,
      // scan-history.js).
      var cell = tr.querySelector(".stop-cell");
      if (!cell) return;

      // The chip always wins when both exist -- a row transitions from bar
      // to chip the scan it breaches, never showing both.
      if (stop) {
        var pct = Math.abs(Math.round(100 * Number(stop.drawdown)));
        var chip = document.createElement("span");
        chip.className = "stop-chip";
        chip.textContent = "■ " + pct + "%";
        chip.title = "Closed " + pct + "% below its peak since you starred it, on "
                   + stop.stopped_on + ". It does not mean the position was sold.";
        cell.appendChild(chip);
        tr.classList.add("position-stopped");
        return;
      }

      tr.classList.remove("position-stopped");
      // Fail open: no valid stop fraction, no bar (see hasValidStopFrac).
      if (!hasValidStopFrac) return;
      var bar = buildDistanceEl(distance);
      cell.appendChild(bar);
    });
  }

  // Each query is normalized to a safe {data: null} shape BEFORE Promise.all
  // sees it, so one failing query cannot take the other's result with it.
  //
  // `.then(ok, err)`, not `.catch(...)`: the supabase-js query builder is a
  // bare thenable with no `.catch()`, and calling it throws synchronously.
  function safeQuery(promise) {
    return promise.then(
      function (res) { return res; },
      function (err) { return {data: null, error: err}; }
    );
  }

  function load() {
    return Promise.all([
      safeQuery(sb.from("position_stops")
        .select("item_type, region, name, stopped_on, drawdown")),
      safeQuery(sb.from("position_stop_distance")
        .select("item_type, region, name, as_of, drawdown")),
    ]).then(function (results) {
      var stopsRes = results[0], distRes = results[1];
      var stopsByKey = {};
      if (!stopsRes.error && stopsRes.data) {
        stopsRes.data.forEach(function (r) {
          stopsByKey[rowKey(r.item_type, r.region || "", r.name)] = r;
        });
      }
      var distanceByKey = {};
      if (!distRes.error && distRes.data) {
        distRes.data.forEach(function (r) {
          distanceByKey[rowKey(r.item_type, r.region || "", r.name)] = r;
        });
      }
      decorate(stopsByKey, distanceByKey);
    }).catch(function () { /* fail-open: both queries already normalized
                             above, so this only guards decorate() itself
                             throwing on something unexpected. */ });
  }

  /* auth.js sets window.SM_SIGNED_IN then dispatches sm:auth-changed
   * (auth.js's render()). There is no "sm:signed-in" event -- subscribing to one
   * would mean the chips never appear at all. */
  document.addEventListener("sm:auth-changed", load);

  /* Holdings changing can clear a latch (unstarring cascades the row away),
   * so re-read rather than leaving a marker for a position that no longer
   * exists. */
  document.addEventListener("sm:positions-changed", load);

  if (window.SM_SIGNED_IN) load();
})();
