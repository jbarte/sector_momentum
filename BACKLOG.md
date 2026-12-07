# Backlog

Loosely prioritized list of features and improvements not yet scheduled.

**How this file stays in sync (read before editing):**

- **One item = one `##` section** under Queued (or one bullet in a grouped
  sweep). Keep sections self-contained — union merge combines *additions*
  cleanly but silently doubles concurrent *edits* to the same paragraph.
- **Shipping an item: delete its Queued section entirely** and add one entry
  at the **top of Done** — in the same branch/PR as the code. Never
  strikethrough-in-place in Queued; half-struck sections are exactly how this
  file drifted before.
- **Partially shipping:** rewrite the Queued section so it describes *only
  what remains*, and record the shipped part in Done.
- **Done is append-at-top and never edited** — it's the permanent record.
- Run `/backlog-sync` to audit Queued against git history and the code when
  drift is suspected (e.g. after merge conflicts touching this file).

---

# Queued
## UCITS monitor: an automated label-disagreement flag

Split off 2026-08-30 from the FX/metric fix (see Done) as the one part of it
deliberately NOT built yet. Correlation now orders the hand-assigned `match`
labels correctly on the first live pull (median: exact 0.93 > close 0.84 >
partial 0.54), and two `close`-labelled pairs read as outliers within their own
group — AI & Robotics at 0.73 and Defense at 0.60, both the lowest `close`
correlations.

**Correction (2026-09-07):** the original "both closer to the `partial`
median than their own group's" does not hold on its own numbers — checked
while re-running the monitor, not guessed at. |0.73 − 0.84| = 0.11 vs
|0.73 − 0.54| = 0.19: AI & Robotics is closer to its OWN group's median.
Only Defense fits the "closer to partial" framing (|0.60 − 0.84| = 0.24 vs
|0.60 − 0.54| = 0.06). Both are still the two lowest `close` correlations —
that part stands — but they are not equally strong anomalies, and treating
them as a matched pair overstated the AI & Robotics case.

**Re-run 2026-09-07** (`scripts/ucits_tracking_monitor.py`, 8 days after the
first pull): medians essentially unchanged — exact 0.93, close ~0.84–0.85,
partial 0.54 — as expected, since a 190-week correlation barely moves in one
week. **This does not count as a second independent monthly cycle** — it's
the same rolling window plus a few days, not a genuinely different period.
Also visible this run: Quantum Computing's UCITS pair (QUTM) has only 66
weeks of joint history, well short of the ~190 the rest of the `close` group
carries — a recently-listed fund, not yet informative for this measurement;
excluding it from the `close` group barely moves the median (0.85 vs 0.84),
so it isn't distorting anything yet, but is worth remembering if it's still
short-history next time.

**Re-run 2026-10-07 (first independent monthly cycle):** data as of
2026-10-06, 196 weeks for the full-history pairs. Medians unchanged —
exact 0.93, close 0.84, partial 0.54 — so the label ordering still holds.
**The Defense anomaly persisted:** ITA/DFEN corr 0.61, tracking error
20.4%, 184 weeks; still the lowest `close` correlation, and still closer to
the `partial` median than to its own (|0.61 − 0.84| = 0.23 vs
|0.61 − 0.54| = 0.07). AI & Robotics (BOTZ/XAIX) sits at 0.73, unchanged,
and still closer to its own group (0.11 vs 0.19). QUTM now has 71 joint
weeks: above the script's `MIN_JOINT_WEEKS` floor of 26, so it reports
real numbers (corr 0.83, TE 17.6%), but it's still far short of the 196
the rest of the group has. One new development: **Uranium & Nuclear
(URA/URNU) now has data.** Yahoo has backfilled `URNU.DE` to 55 weeks,
where the 2026-08-30 pull found 5 days. It comes in at corr 0.89 and
tracking error 23.3%: the lowest correlation and by far the highest
tracking error in the `exact` group (the others are 8–10%). That's on short
history, so it's one to watch, not a finding. Caveat on "independent": the
window is cumulative from 2023-01-01, so this run shares ~190 of its 196
weeks with the September one. A 190-week correlation can barely move in 6
weeks, so Defense's stability is expected, and on its own it's weak
confirmation. A trailing-window cut (e.g. the last 26 weeks) would show
whether the gap is recent or long-standing.

**Recent window added 2026-10-08 (`feature/ucits-recent-window`).** The
monitor now also reports correlation and tracking error over the last
`RECENT_WEEKS` (26) joint weeks (`corr 26w` / `track err 26w`, and
`--recent-weeks N`). Unlike the cumulative window, a month moves ~4 of
those 26 weeks, so monthly runs now carry new information. **First reading,
data as of 2026-10-07:**

| | full window | last 26 weeks |
|---|---|---|
| Defense (ITA/DFEN) | 0.61 | **0.75** |
| `close` median | 0.84 | 0.845 |
| `partial` median | 0.54 | 0.48 |

**Defense's gap is old, not recent.** Over the last 26 weeks it is clearly
nearer its own group (|0.75 − 0.845| = 0.10 vs |0.75 − 0.48| = 0.27), so the
weak full-window number comes from earlier in the window. This is evidence
*against* relabeling it `partial`. AI & Robotics reads 0.76 recent (0.73
full). Uranium & Nuclear is 0.81 recent on 55 weeks of history, so it is
still one to watch.

**Not acted on yet, deliberately.** A rule like "flag a `close` pair scoring
below the `partial` median" would fire on Defense, which has now read
anomalous on three runs. Those runs overlap heavily, so this is still closer
to one measurement than three, and the recent window now points the other
way. Relabeling a theme's tracking quality is a config change with real
consequences (it changes what a reader expects to be able to buy) and
deserves more than that before acting. The monitor now runs monthly as a
scheduled Claude task on the 7th (first one 2026-11-07), and each run records
both windows here. Revisit Defense once the **recent** window has a few
cycles: a flag rule, if one is built, should key off `corr 26w`, not the
cumulative number. AI & Robotics no longer looks like it belongs in the
same sentence.

**Monthly run 2026-11-07** (scheduled task; data as of 2026-11-06, 200
weeks for the full-history pairs):

| | full window | last 26 weeks |
|---|---|---|
| `exact` median | 0.93 | 0.94 |
| `close` median | 0.855 | 0.845 |
| `partial` median | 0.54 | **0.64** |
| Defense (ITA/DFEN) corr | 0.61 | 0.77 |
| Defense track err | 20.5% | 22.4% |

**Defense's recent window still sits nearer its own group:** |0.77 − 0.845|
= 0.075 vs |0.77 − 0.64| = 0.13. That's the second recent-window reading
nearer `close`, so there's still no streak toward `partial`. Its recent
correlation rose a little (0.75 → 0.77). The margin did shrink, though,
from 0.10 vs 0.27 to 0.075 vs 0.13. The cause is the `partial` group's
recent median rising 0.48 → 0.64, not anything Defense did. The full
window is unchanged: still nearer `partial` (|0.61 − 0.855| = 0.245 vs
|0.61 − 0.54| = 0.07).

Uranium & Nuclear (URA/URNU) now has 72 joint weeks, up from 55. That's
more than a month's worth, so Yahoo has evidently backfilled further. It
reads 0.92 / 19.0% over the full window, and 0.94 / 13.4% over the last
26 weeks. Its recent correlation moved **+0.13** (0.81 → 0.94), the only
recorded pair to move more than 0.10. Its tracking error is still the
highest in `exact` (the others are 8–10%), but the recent 13.4% is
closing on them. QUTM has 75 joint weeks and reads 0.84 / 17.5% full and
0.82 / 19.9% recent, little changed. AI & Robotics reads 0.74 full and
0.73 recent (0.76 last month). Last month recorded only these three
pairs' recent numbers, so the >0.10 check can't cover the rest. This
run's full table is the baseline for next month. Run note: the first
attempt failed to fetch `SC03.DE` (Food & Beverage). A re-run fetched it
(0.50 full / 0.64 recent), and those are the numbers above. Without it
the `partial` medians read 0.695 / 0.70, which would have made the
Defense comparison misleading.

The scheduled run edited this file but ended (the Mac slept mid-run) before it
committed; the paragraph was recovered and committed on 2026-11-08. A re-run
that day (data a day later) agreed: medians within 0.02 of the table above,
Defense 0.61 full / 0.77 recent, same verdict.

**Monthly run 2026-12-07** (scheduled task; data as of 2026-12-04, 204
weeks for the full-history pairs):

| | full window | last 26 weeks |
|---|---|---|
| `exact` median | 0.94 | 0.955 |
| `close` median | 0.854 | 0.870 |
| `partial` median | 0.555 | 0.706 |
| Defense (ITA/DFEN) corr | 0.630 | 0.787 |
| Defense track err | 20.5% | 23.0% |

**Defense's recent window is now a dead heat between the two groups:**
|0.787 − 0.870| = 0.083 vs |0.787 − 0.706| = 0.081. Unrounded, it is nearer
`partial` by about 0.001, which is no real separation. By the letter it is the
first recent reading on the `partial` side, so one of the three consecutive
runs needed, and no relabel is recommended. Defense did not get worse (0.77
last month, 0.79 now): both medians rose, `partial` more (0.64 → 0.71) than
`close` (0.845 → 0.87). The full window is still nearer `partial`
(0.224 vs 0.075).

AI & Robotics reads 0.74 full and **0.85 recent, up from 0.73** (+0.12).
Uranium & Nuclear **no longer has short history**: 204 joint weeks, up from
72, so Yahoo has backfilled `URNU.DE` again. It reads 0.94 / 14.8% full and
0.95 / 13.1% recent, still the highest tracking error in `exact` (the others
are 8–12%). QUTM has 79 joint weeks and reads 0.84 / 18.9% full and
0.82 / 23.5% recent.

November's full table was not kept, so for the other pairs the >0.10 check
uses today's data cut off at 2026-11-06. On that basis Insurance moved
0.45 → 0.66 (+0.21), the only other move above 0.10. That cut does not exactly
reproduce November's recorded medians (`close` 0.83 vs 0.845, `partial` 0.66
vs 0.64). Run note: the first attempt failed to fetch `EURUSD=X`, which left
every correlation empty; a re-run fetched it. For next month's comparison,
recent correlations were: AgTech 0.90, AI 0.85, Biotech 0.88, Blockchain 0.89,
Clean Energy 0.96, Cybersecurity 0.93, Data Centers 0.95, Defense 0.79,
Food & Beverage 0.68, Gold Miners 0.98, Healthcare 0.71, Insurance 0.66,
Lithium 0.96, Quantum 0.82, Semiconductors 0.96, Space 0.96, Uranium 0.95.

## iOS app follow-ups (jbarte/etf-momentum-ios)

The board app shipped in its own repo: v1 (etf-momentum-ios#1, 2026-09-27),
magic-link sign-in (#2, 2026-09-28), the theme detail screen, a rank-history
chart against the Buy/Exit lines (#6, 2026-10-07), and holdings with the review
card (#7, 2026-10-10), built on the config block
and parity fixture this repo publishes (see Done, 2026-09-19) and the 20-scan
`v_recent_scores` window (Done, 2026-09-28). What is left:

- **The web no longer gates anything (2026-12-07).** Signed-out visitors see the
  latest board with plain-band badges; only account features need sign-in. The
  app shows nothing signed out, so it now differs from the web. Matching it needs
  a decision first: the app reads scores from Supabase, which denies anonymous
  reads, so a signed-out board would have to come from `data.json` (or the
  database rules change). `data.json` is now `schema_version` 3 without `lagged`;
  the app ignores that key, and its sample and test fixtures still carry it.

- **Install on a physical iPhone — blocked (tried 2026-10-02); developing in
  the simulator instead.** Jonas's own free Personal Team has hit Apple's
  device-registration cap ("maximum number of registered iPhone devices", 8
  registered) and a free team cannot remove devices; a second free Apple ID
  is not an option; the other team the phone is registered in is not his to
  use without its admin's OK. Ways forward, none taken yet: that admin's OK
  (use a throwaway bundle ID such as `…etfmomentum.dev`, since a bundle ID
  registered there belongs to that team), or a paid membership — which would
  also unlock push notifications below. Meanwhile the website works on the
  phone (Add to Home Screen, with its own icon since 2026-10-10).
- **Push notifications** (the original motive) need a paid Apple Developer
  account, so they are out of v1 — revisit only if that changes.
- **Custom SMTP for Supabase auth (optional).** The built-in sender allows a
  few emails an hour and locks the email templates, which is why the app signs
  in by link rather than a typed code (`{{ .Token }}` needs an editable
  template). Worth it only if the rate limit bites.
- **Rule changes stay Python-first:** a change to the band/delta/trend rules
  (`dashboard/rows.py`, `src/horizons.py`) regenerates `band-fixture.json`,
  and the iOS repo's daily CI goes red until the Swift side is ported.
- **Dashboard polish 3 and 4 are web-only by decision (2026-11-12).** The
  polish spec (`notes/specs/2026-11-08-dashboard-premium-polish-design.md`)
  scoped iOS to the palette, which shipped as polish 5. What has an app
  counterpart is already there: the review card's book dots and its check, and
  the horizon pill's 140ms glide (off under Reduce Motion). The rest has
  nothing to attach to: the app has no sortable columns (so no chevrons or row
  glide), no sticky table header, no tab bar (so no indicator or edge fades), and
  system buttons already give press feedback. Revisit only if the app gains one
  of those surfaces.
- **The 2026-11-16 UI audit fixes, the button and type system, the chart
  polish, the phone first screen and the opened row are web-only by decision.** The app already uses native controls (so no
  primary/secondary button CSS), its own type, and has no RRG, Drill-down or
  correlation chart (its rank-history chart is a different chart). The one
  shared value, the primary button's solid green, is `--green-600`, which the
  app's `Palette.solid` already is. The audit's remaining iOS-relevant item, the
  rank change text, is Queued below.

---

## CI cost and time: what remains of the 2026-10-31 optimization

Why it exists: on 2026-10-30 GitHub stopped starting jobs on the private repos
(etf-momentum-ios, commodity-ledger) because the account's $12 monthly compute
pool was spent (macOS is $0.062 a minute, the pool is shared, and there is no
payment method on file, by Jonas's choice, so a spent pool is a hard stop until
the 1st). Full reasoning and sources: local
`notes/research/reports/ETF Momentum CI optimization.md`. **Every minute and
second figure below is an estimate from that report, not a measurement.**

Shipped (iOS repo): the macOS job is split from a Linux fixture job, gated so a
push that only merges an already-tested PR skips macOS, `ARCHS=arm64`, runner
pinned to `macos-26`, markdown-only changes skipped, a twice-weekly macOS cron
(etf-momentum-ios#17), and one retry when GitHub never provides a runner
(etf-momentum-ios#19). Estimated use fell from about 206 to about 60 macOS
minutes a month.

Still to do, in this order:

- **iOS build cache** (etf-momentum-ios): cache `.build` and `DerivedData`, keyed
  on the Xcode version and `Package.resolved`, saved only from `main`. Est. a job
  of about 150 s down to about 70 s.
- **Web: CPU-only dependency locks.** `requirements.lock` and
  `requirements-dev.lock` each still carry 19 GPU-only packages (`nvidia-*`,
  `triton`, ...), about 2 GB per run. Regenerate CPU-only and key a venv cache on
  the lock file, in `test.yml`, `scan.yml`, `build-docs.yml`, `restore-drill.yml`.
  Est. about 75 s per run. Needs an arm64 `uv` locally (the one in
  `~/.local/bin` is x86_64 and fails with "bad CPU type").
- **Web: `execute_values` in `save_scan`** (`src/state.py`, still row by row),
  within the same transaction. Est. about 35 s per scan.
- **Decisions first:** GDELT fallback budget 600 s to 300 s; skipping the scan's
  pytest when Tests is already green on that SHA (never removed, any doubt runs
  it); path filters on `pull_request` only, never on README.md or ARCHITECTURE.md
  (`tests/test_docs_match_config.py` reads them); never `cancel-in-progress` on
  the Pages deploy; whether to delete `.github/workflows/code-review.yml` (it does
  nothing today) or wire it up.
- **Later:** move the scan's alert loop (`src/alerts.py`) to a job after deploy
  (reliability, before the alert base grows); trials of `pytest-xdist` (DB tests
  grouped) and the `xcode-27` runner.
- **Jonas, not a PR:** switch on GitHub's included-usage alerts at 90% and 100%.

## A new limit for signed-out visitors (to be decided)

Jonas, 2026-12-07: the content gate is gone (see Done), and **another drawback
for signed-out visitors is to take its place**. Not yet described. Worth knowing
when it is: the 7-day delay barely hid the picks, since the book only turns at a
review (measured, *Guest mode as a frozen demo snapshot*, under Parked).

---

## Dashboard UI/UX audit (2026-11-16): what remains after the defect fixes

A page-by-page audit of the live build (first visit, all seven tabs, Sentiment,
every pop-up, 375px phone width, dark mode) found 28 things that were not
premium. The 12 that were plain defects, the chart polish, the button and type system, the
phone first screen and the opened row have shipped (all in Done). What remains:

- **Rank change text with the iOS app:** the leaderboard prints "▲ +5.0" (arrow
  and sign say the same thing, and ".0" on a whole number looks unfinished). The
  text is part of the iOS parity fixture (`delta_rank` in `band-fixture.json`, and
  the app's `formatDelta`), so change both together: web first, then port.
- **Not yet audited:** signed-in states (stars, the book lock, alerts, stops),
  keyboard focus rings, and wide screens.

## Dashboard premium pass 2 (suggested 2026-11-16, nothing decided or built)

Jonas asked for another pass at a premium feel after the 28-item audit shipped. The
page is consistent now, so these are about character and hierarchy, not fixes. A
before/after mockup of items 1 to 4 was drawn in the session (not saved as a file).
Suggested order: 1 to 4 as one PR (they are one design), then 6, 7 and 9; **5 and 8
are Jonas's call**, so ask before building either.

**The leaderboard**

1. **Rank-history sparkline per row.** A tiny line of each theme's rank over the
   recent scans, so the trend badge is visible at a glance. Looks like no new data is
   needed (the Drill-down figures already carry each theme's rank per scan); verify
   that for the built rows and the past-scan view before assuming it. Best single
   upgrade, in the suggester's view.
2. **A readable composite bar.** Today a box about 34px wide beside a small
   monospace number. Make it a slim wider track with a centre line and a rounded
   fill, the number in Inter semibold.
3. **Rank badges with hierarchy.** Rank 1 solid green with white text, the rest of
   the buy band a stronger green tint, everything else quiet. Today all 18 look
   nearly alike.
4. **The buy band as a zone.** A faint green wash with rounded corners behind the
   in-band rows, so "what to buy" reads as one block instead of a thin side rail.

**Tone and depth**

5. **Fewer monospace numbers (taste call).** Most numbers are JetBrains Mono, which
   reads as a developer tool. Move table numbers to Inter with tabular figures and
   keep mono for tickers and ISINs. The biggest tone change here.
6. **Real icons instead of text glyphs.** The arrows (→ ↑ ↑↑), the ☀ ☾ toggle, ⓘ, ×
   and ↗ are font characters that render differently per device. One small SVG icon
   set with a consistent stroke.
7. **A soft light on the canvas.** A barely visible warm gradient at the top of the
   page and a slightly deeper card shadow, so the card sits on the page. No colour
   tokens change (keep both themes and the contrast tests).
8. **A brass accent for what you own (needs Jonas's eye).** Stars and held rows in
   a muted brass, so "mine" is a different colour family from "strong" (green) and
   "weak" (terracotta). Not audited: it lives in the signed-in view, which the audit
   could not reach.

**Small features**

9. **"Today's read" as a headline.** 18px today; 22 to 24px in the display font with
   the scan date beside it.
10. **Review countdown.** "Next review · Nov 30" is a mostly empty box: add "in 14
    days" and a thin progress line across the review period.
11. **Styled chart hover labels and RRG quadrants.** Hover boxes in the card's
    colours instead of Plotly's default, and a faint tint on the Leading and Lagging
    quadrants.
12. **A small logomark** beside "ETF Momentum" in the header, from the favicon's bars.

Constraints that apply to all of it: tokens only (no raw hex outside
`_foundation.css.j2`), the type scale 10/11/12/13/14/15/16/18/20px plus any size
added on purpose to the scale test, both themes, 24px targets, reduced motion. The
"▲ +5.0" rank change text is the one item here that is also in the iOS parity
fixture (see the audit item above): the mockup showed "↑ 5", which would be a web and
iOS change together. Everything else is web-only (add to *iOS app follow-ups* when
built, as the earlier polish was).

# Parked

## Duplicate-date scans still write full score/signal rows — declined

Three of seven weekly scans (Sat/Sun/Mon replay Friday's close) write a full
scores+signals set, about 800 rows a week. Two sub-parts shipped earlier (see
Done): the redundant backup upload is skipped, and the health panel surfaces
the duplication. **The rest is declined (2026-09-28).** It saves storage and
nothing else, and skipping the persist breaks every reader that keys on
`MAX(scan_id) FROM scans` (`load_last_scan`, `get_signals_for_latest_scan`,
`get_sentiment_signals_for_latest_scan`) or on a raw "last N scan ids" window.

What readers actually saw was the other half: a signed-in window too short to
hold 5 distinct scans. That is fixed; see Done, 2026-09-28, and spec
`notes/specs/2026-09-28-signed-in-history-window-design.md`.

The rotation chart's tails had the same raw-window problem; fixed separately
(see Done, 2026-10-02).

## Composite structure — 4.2 effective signals of 8

Same measurement run. Worth recording so the question is not re-opened from
scratch, and **not** obviously worth acting on.

- Effective independent signals (PCA entropy on the correlation matrix):
  **4.21 of 8**; PC1 alone explains 51% of variance.
- LEVEL is the concentrated pillar: **2.42 effective of 4**, mean pairwise
  ρ = 0.59. `rs_ratio` ↔ `above_50dma` = 0.79.
- The pillars leak into each other: `return_3m` (Level) ↔ `ma50_slope`
  (Change) = **0.90**.
- `mean(z(above_50dma), z(rs_ratio))` alone reproduces the full ranking at
  **0.896 Spearman**, 84% identical top-5 holdings.

So the ranking is dominated by two trailing-strength signals. It is not that
the other six are useless — 16% of picks differ, which compounds — but the
"eight signals across two balanced pillars" model oversells what is happening.
Any future signal added to Level should be checked for correlation against
`above_50dma` and `rs_ratio` first; adding a ninth correlated signal buys
almost nothing.

## Sector-era naming in the data layer (`region`, `gics_sector`)

Cosmetic only, and **not obviously worth doing** — recorded so the question
isn't re-opened from scratch. The user-visible naming was already fixed when the
leaderboard was ungrouped (column reads "Theme", copy says themes); what remains
is internal.

**Done: `top_sector`→`top_theme`, `sector_count`→`theme_count`
(2026-09-07, `refactor/theme-naming-cheap-subset`) and `sector_id`→`theme_id`
(2026-09-07, `refactor/sector-id-to-theme-id`).** The `sector_id` rename
covered `data-sector-id`→`data-theme-id`, `dataset.sectorId`→
`dataset.themeId`, and the local variables that carried the old name
mid-word (`openSectorIds`→`openThemeIds`, `focusSectorId`→`focusThemeId`) —
78 occurrences across 11 files (`dashboard/build.py`, `auth.js`,
`index.html.j2`, and 8 test files), done as one literal-string sweep (4
patterns: `sector_id`, `sector-id`, `SectorId`, `sectorId` — plain string
replacement, not `\b`-bounded regex, since the test function names embed it
between underscores with no word boundary, same lesson as `top_sector`).
1351 tests pass unchanged, confirming the "heavy test coverage = safety
feature" read from the scoping pass below actually held: nothing needed
fixing after the rename, the suite would have caught it if it had.
`grep -rni "sector.id\|sectorid"` across `.py`/`.js`/`.j2`/`.css`/`.md`
returns zero hits outside `BACKLOG.md`'s own historical Done entries (left
alone — they correctly describe what the code was called at the time).

**(A) and (B) both done (2026-09-14, 2026-09-15) — see Done** for what
shipped and the two corrections found while scoping/executing (B): the
"THREE producers" framing was wrong (only two), and the two-producer join
turned out to have zero exact-string coverage before this — the opposite
kind of surprise, closed with a new pinning test.

**`sectors_expected`/`sectors_produced` are real DB columns**
(`src/state.py`'s `init_db()`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`
on `scans`), confirmed 2026-09-07. The original table below mis-filed them
as schema-independent. Renaming them is exactly the migration-against-a-
live-database risk class the recommendation below says to leave `region`/
`gics_sector` alone for — group them with those two, not with the
genuinely cheap set.

| identifier | refs | what it is |
|---|---:|---|
| `region` | ~265 | **DB column** on `signals`, `scores`, `sentiment_signals`, `positions`, and the `v_recent_scores` view |
| `gics_sector` | ~123 | **DB column** on the same tables |
| `sectors_expected` / `sectors_produced` | 16 | **DB columns** on `scans` — corrected 2026-09-07, was mis-filed as schema-independent |
| ~~`sector_key`~~ | ~~91~~ | **Done** — (A) 65 replacements 2026-09-14, (B) 26 replacements 2026-09-15 — see above |
| ~~`sector_id`~~ | ~~30+~~ | **Done 2026-09-07** — see above |

**Recommendation: leave the three DB columns alone** (`region`, `gics_sector`,
and `sectors_expected`/`sectors_produced`). Renaming them means a
migration against a live database that also holds 41 scans of retired sector
history, plus (for `region`/`gics_sector`) the Supabase view, its RLS/grants,
the backup/restore path, and every reader — for zero functional gain.
`region` in particular is load-bearing *as a name that no longer matches its
meaning*: it is the filter that keeps the retired US/EU rows out of every
read, so touching it is the riskiest cosmetic change available.

The `sector_key` rename (both parts) completes the original "cheap subset."
Don't assume "derived string" means small for whatever's renamed next: that
assumption was made and corrected on this exact identifier three separate
times — 2026-09-07 (twice, same day), and again 2026-09-15 when Part B's own
scoping found the "three producers" it was queued under was itself wrong.
(A)'s execution also found a real trap in scope-adjacent code
(the stale SQL string in `scripts/signal_correlation.py`, since deleted — see Done) despite the
careful two-part split.

If the DB columns are ever renamed, `region` → `cohort` and `gics_sector` →
`name` are the honest names.


## GDELT source alternatives — Web NGrams and BigQuery

Recorded 2026-08-16 when the bulk GKG feed shipped (see Done). Both were
researched and deliberately left out of scope; neither is needed unless GKG
coverage proves insufficient. Written down so the question is not re-opened
from scratch.

**The cheap lever (widening `gdelt_keywords`) was tried 2026-08-17 — see
Done.** It fixed AgTech & Food Innovation outright (0 → 36 headlines on the
bulk pass alone) but only partially helped Shipping (1 → 3, still below
`MIN_ARTICLES = 5`). Shipping's remaining lever is the DOC API fallback,
which reads the same widened keyword list but was not re-measured live to
avoid re-triggering the stateful rate limiter the bulk feed exists to avoid.
If a scan shows Shipping still thin after the fallback runs, it may simply be
a structurally thin news day for dry-bulk freight rather than a keyword gap —
check `news_count` in the sentiment_signals table before reaching for
BigQuery.

- **Web NGrams 3.0** — GDELT's own recommendation for high-volume users, and
  the one they point at in the 429 body. Ruled out on a data-model mismatch,
  not on effort: it is word-level frequency data, not article headlines, so
  it cannot feed FinBERT headline scoring without redesigning what the
  sentiment signal *is*. Only worth revisiting alongside a decision to change
  the signal itself.
- **BigQuery** (`gdelt-bq.gdeltv2.gkg`) — likely the *best* data quality of
  the three: full-text matching in one SQL query, rather than our local
  match against title + GKG themes/orgs/names. Costs a GCP dependency, a new
  CI secret, and a free-tier quota (1 TB/month) to manage. This is the option
  to reach for if keyword-widening fails and coverage still matters.

## Deferred polish from the GDELT bulk-fetch reviews (2026-08-16)

Minor findings from the per-task and whole-branch reviews of the bulk-fetch
work, each triaged "fine to defer" with a reason. None affect correctness.
Recorded so they are not rediscovered from scratch.

**Three of six acted on 2026-08-17** — see Done: the partial-slice-failure
warning, the dead-code removal, and the http/https check (confirmed *not*
free — see Done for why). **A fourth on 2026-08-30**: the "no slices could be
read" warning no longer asserts caller behaviour.

What remains:

- **`gdelt_gkg.py`** — the whole 24h corpus (~50k records, each carrying the
  large themes/orgs/names columns) accumulates in memory before matching, and
  only `title` survives. Fine at `hours=24`; scales linearly, so a wider
  window would want per-slice matching inside the download loop.
- **Estimator asymmetry between the two paths.** Bulk themes are sampled by
  local matching against title + metadata with no cap; fallback themes get
  ≤250 titles from the DOC API's full-text match. `zscore_polarity`
  cross-sections across both, so fallback themes may sit nearer the tails for
  sampling reasons rather than sentiment reasons — and *which* themes those
  are varies daily. Not acted on: sentiment is alpha, excluded from the
  composite and the ranking, and `news_count` is persisted per theme so the
  asymmetry is observable in the data. The measured totals also make the
  practical impact small (1140 headlines across 18 themes; only 2 themes
  above 250). Revisit if sentiment is ever promoted out of alpha — this
  would matter then.

## Rebrand Phase 2 — rename the repo (optional, arguably forever)

Phase 1 shipped 2026-08-09: the product is called **ETF Momentum** everywhere a
reader can see it. What remains is only the repo/URL rename, which is a
different risk class — it touches sign-in.

It buys a tidier URL and nothing else; nobody reads the repo path, everybody
reads the `<h1>` — which now already says the right thing.

- Pages URL moves to `jbarte.github.io/etf_momentum/`. GitHub redirects the old
  paths, but the **Supabase Auth Site URL and redirect allowlist must be updated
  first** or magic-link sign-in breaks for everyone, including you.
- **The iOS app hardcodes the Pages URL** (`jbarte.github.io/sector_momentum/`
  in etf-momentum-ios: `Sources/FeedClient/LiveKey.swift` for `data.json`, and
  `scripts/check-fixture.sh` / `scripts/update-fixture.sh` for
  `band-fixture.json`, plus its README). Change those in the same step, and
  don't rely on a redirect: a build already installed on a device keeps the old
  URL until it is rebuilt. Also re-check the app's `etfmomentum://login-callback`
  redirect and the web's Site URL allowlist together.
- **Design notes** are now a local, gitignored `notes/` folder (the
  `sector_momentum-notes` repo was archived 2026-10-07), so nothing there
  needs renaming.
- **Local clone path.** `~/AI Projects/sector_momentum` is what keys this
  project's Claude memory and session history
  (`~/.claude/projects/-Users-jonasbarte-AI-Projects-sector-momentum/`).
  Renaming the folder orphans both. Rename the remote and leave the local
  directory alone, or move the memory directory deliberately.
- `sector_momentum_test` DB name in `tests/test_state_wipe_guard.py:70` and the
  CI workflow.

**Timing:** the only forcing function would be wanting the URL to match the
name. There is no deadline, and the Supabase step means a botched attempt locks
everyone out of sign-in — so do it deliberately or not at all.

**Out of scope:** the DB columns `region` / `gics_sector` — see *Sector-era
naming in the data layer* above, which recommends leaving them alone. A rebrand
is a rename of the *product*, not a schema migration; conflating the two is how
a cosmetic PR turns into a live-database risk.

## Audit record from the 2026-08-23 sweep

The three actionable findings from this sweep (`_modal.js.j2` inlined three
times, unescaped `innerHTML` interpolation in `auth.js`/`scan-digest.js`, each
price parquet read twice per scan) shipped 2026-08-23 — see Done. What
remains here is the audit record itself: negative findings with no other item
to attach to, kept so the same sweep is not repeated.

**Swept and found clean** (recorded so the sweep is not repeated): no
`TODO`/`FIXME`/`XXX`/`HACK` anywhere in `src/`, `dashboard/` or `scan.py`; no
`datetime.utcnow()`; no mutable default arguments; no SQL injection surface —
every f-string in a query interpolates an internal constant (`_COLUMNS`,
`_HEALTH_COLUMNS`, `_SCAN_CHILD_TABLES`) with all values parameterized.

**RLS verified live** against production with the published anon key on
2026-08-23: `scans`, `scores`, `signals`, `sentiment_signals`, `positions`,
`alert_prefs`, `v_latest_scores` and `v_recent_scores` **all return
`401 / 42501`** to `anon`. The 7-day content gate cannot be walked around by
querying the Data API directly — it holds at the database, not only in the baked
HTML.

## Guest mode as a frozen demo snapshot — measured and declined

**Declined 2026-09-13 on measurement, replacing the 2026-09-02 plan to build
it.** That entry proposed replacing the rolling 7-day guest lag with a frozen,
labelled demo snapshot, on the premise that guests currently get today's
actionable picks for free. The premise is right; the fix does not work. Two
measurements, both cheap to redo — recorded here so this is not re-derived
from scratch.

**1. The picks cannot be aged away.** `backtests/holdings_medium.csv` /
`holdings_long.csv` (committed) hold the strategy's own book at every review
from 2008-03-31 to 2026-08-31 — 222 monthly reviews, 111 bi-monthly. For each
review, how much of that day's book an older board already named:

| lookback | medium (~4 names) | long (~5 names) |
|---|---|---|
| ~7d | ~100% — the book only turns at review | ~100% |
| 30d | **79%** | — |
| 60d | 65% | 90% |
| 90d | 55% | — |
| 180d | 45% | 74% |
| 365d | 37% | 62% |
| **any two dates at random** | **32%** | **41%** |

The last row is the finding. A board drawn at random from anywhere in 18 years
still names ~a third of today's medium book, because the strategy has durable
preferences over a 16-name pool (Biotech, Gold & Precious Metals Miners and
Cybersecurity recur throughout). At 730 days measured overlap is 1.25 names
against a 1.28 floor — fully bottomed out. Pure chance for the same shapes
would be 25% / 29%, so even the floor carries real signal. **~32% is not
leakage a lag can remove; it is the strategy's character.**

Method, to redo it: for each review date, find the review nearest `T − N`
days (±20d), intersect the two name sets, average over all pairs. ~40 lines
against the committed CSVs, no DB and no secrets. Holdings rather than raw
top-N ranks deliberately — holdings are what the board effectively tells you
to own, post-buffer; raw rank overlap would read *higher*, since the buffer
only ever holds names on past their rank.

**2. The lag cannot go deep anyway — the universe moves faster than the
data ages.** Read off the live gated page's baked `SCAN_HISTORY` (2026-09-13):
the theme count changed four times in 59 days — 10 themes at scan 126
(2026-07-09), 13 at 135 (07-19), 20 at 152 (08-05), 18 at 157 (08-10). More
than ~34 days back is not stale data, it is **a different, smaller product**:
a 10- or 13-theme board for a tool that ships 18.

**Together: the achievable range is ~7–34 days, moving the leak from ~100% to
~79%.** That is the entire prize, and pushing past a month buys further
protection only by misrepresenting the universe.

**So the item is declined, not deferred.** The picks were never the moat.
What sign-in actually gates — alerts, stop-loss tracking, the review calendar,
holdings, the live board — is the product; four theme names that a third of
any historical board would have named anyway are not. No code changed;
`LAG_DAYS = 7` stood until the gate was removed on 2026-12-07.

**Two of the original item's four open questions had already answered
themselves** before this was picked up, both worth keeping:

- *"What happens to the parts that are inherently now"* — moot. The
  Market Context SPY/VIX chips were deleted 2026-09-05, three days after that
  entry was written, and the sibling item it pointed at shipped with them.
  `markLive()` survives but runs only inside the signed-in upgrade path
  (`auth.js`), so **nothing on the guest page reads live data**.
- *"Does the Sentiment page freeze with it"* — yes, already, by construction.
  `dashboard/build.py`'s gating block is a single choke point: `all_scores_df`,
  `history_df`, `rrg_df`, `signals_df`, `sentiment_signals_df` and `health_row`
  are all capped at `lb_scan_id` there (each added after its own leak was
  caught in review). Anything that changes how that scan is chosen is followed
  by every surface automatically — which is also why this would have been a
  far smaller change than that entry's "blast radius" paragraph claimed.

**Reopen only if** the leak stops being hypothetical — someone is demonstrably
following the free board — and then not with a deeper lag: the options that
actually bite are changing what gets *baked* for guests (the summary strip's
"In the buy band" cell names the top 4 outright) or demoing on a synthetic
universe. Both were rejected in the 2026-09-02 discussion as gutting the demo,
and neither is cheaper now.

## Streamlit live drill-down

Optional interactive drill-down UI. Carried from early planning; the static
dashboard's drill-down tab covers most of the need.

---

# Done

- **Code comments say why, not when (2026-12-07,
  `refactor/trim-history-comments`).** Comments across the dashboard
  scripts, templates, CSS and Python no longer narrate who found what in which
  review, what the code used to do, or dated spec and BACKLOG pointers; each
  keeps the constraint or reason it exists for. Comment-only (a script checked
  every file for non-comment changes); one test anchored on a comment's
  wording now anchors on the heading alone. Left on purpose: test docstrings,
  the schema-version log in `data_export.py`, user-facing methodology prose,
  and CLI help strings.

- **The board's JavaScript lives in asset files (2026-12-07,
  `refactor/board-scripts`).** The ~1,700-line inline `<script>` in
  `index.html.j2` moved to seven files in `dashboard/assets/` (`tabs.js` and
  `board-state/cards/band/horizon/charts/table.js`), cache-busted like every
  other asset. The template keeps only a small inline block of build-time data.
  `build.py` copies scripts from two lists (`PUBLIC_SCRIPTS`, `AUTH_SCRIPTS`)
  instead of 40 lines of one-off copies, and `BOARD_SCRIPTS` is the one list of
  the board files and their load order (a test pins the template to it).
  Source-shape tests read the page through `tests/page_source.py`. Also removed:
  the dead `src/data/macro.py` FRED stub with its `fredapi` dependency, stale
  comments about the retired translation system and gate, a stale
  `test_unbuyable` check left by the gate removal, dead `scan.fetch_prices`
  test patches, and unused imports and variables. The board behaves as before;
  the one difference is load timing: on a slow first visit the controls can be
  on screen a moment before the board scripts arrive (they cache after that).

- **The content gate is removed (2026-12-07, `feat/remove-content-gate`).** At
  Jonas's request, signed-out visitors now get what signed-in readers get: the
  latest scan (it was at least 7 days old) with Enter/Exit badges, charts,
  reports and `data.json`. Gone: the sign-in popup, the guest banner, the lag in
  `build.py` (`dashboard/gating.py`), and the browser-side rebuild that gave
  signed-in readers today's table. There is now one way to draw the board, which
  also gives signed-in readers current breakdown panels, charts and sentiment
  (those stayed 7 days old before). Account features are unchanged: holdings,
  stops, alerts, review actions and the book lock. Database access rules are
  unchanged (anonymous reads still denied; the page is built server-side).
  Two things to know: the site is now only as fresh as the last deploy, for
  signed-in readers too (a local `make scan` no longer shows until the next
  build); and a signed-in reader can see the plain-band badge for a moment before
  the session resolves. The Hold filter chip shows only once holdings are known.
  Closes the Parked *Sentiment page never upgrades* and
  *Signed-in drill-down gap* items.

- **"Sign in" stayed on screen when signed in, and the walkthrough reopened on every
  reload (2026-12-07, `fix/hidden-signin-and-first-visit`).** Reported by Jonas.
  **Sign in:** `auth.js` sets `hidden` on the button, but the `display: inline-flex`
  given to `.pill-button` in the button and type system beat the browser's own
  `[hidden]` rule, so it never left. One global `[hidden] { display: none !important }`
  ends this class of bug (the stylesheets already carried about ten per-element
  patches for it); the walkthrough's two deliberate exceptions are `!important` back,
  and a test fails if a new exception forgets that. **Walkthrough:** it was only
  remembered when "Got it" on the last card was clicked, so closing it with the X,
  Escape or a click outside brought it back every time. It is now remembered as soon
  as it shows itself (not while the sign-in gate covers the page), and stays
  reachable from "New here? Start here". This reverses an earlier deliberate choice
  that closing early should not count.
- **The opened row redesigned (2026-11-16, `feat/opened-row`).** Part 4b of the
  phone/opened-row design decided with Jonas (spec
  `notes/specs/2026-11-16-phone-first-screen-and-opened-row-design.md`). It was a flat
  monospace block with a drawn score tree (└─ ├─), an ASCII table for the UCITS fund
  that lost its ISIN on a phone to fit, and nothing on the closed row to say it
  opens. **Now:** the composite as one line, `Composite 1.060 = ½ Level 1.347 + ½
  Change 0.772`, from the real weights (shown as percentages when they are not a
  half, and as `80% × (…)` if the data pillar were ever below 100%); Level and
  Change as counted sections side by side (one column on a phone), the counts
  coming from the data ("1 signal", not a constant); the note "Not scored" kept;
  the UCITS alternative as a card per fund (ticker and name, then TER, ISIN, match
  and an "Open ↗" link with an accessible name), so the **ISIN is back on phones**;
  and a chevron on every row and phone card that turns over when it opens. The panel
  is an inset card inside the row. A match reads "Partial match" in sentence case, and
  an "exact" match is `--up-ink` text (it was `--up`, a fill colour). CSS-only chevron:
  the row already carries `aria-expanded`. `tests/test_opened_row.py` builds the real
  HTML.
- **Phone first screen, guest banner, Data Health and the Backtest table
  (2026-11-16, `feat/phone-first-screen`).** Part 4a of the phone/opened-row design
  decided with Jonas (spec `notes/specs/2026-11-16-phone-first-screen-and-opened-row-design.md`;
  the opened row is 4b, Queued). On a 375x812 phone as a guest the first theme row
  started 1,115px down the page, so the first screen had no leaderboard. Measured with
  the 44px touch-target rules on, it now starts at about 750px (about 715px signed in
  or with the banner dismissed). The design mockup estimated about 500px but ignored
  those touch targets. **Header:** the title, Sign in and theme control, then the
  Themes/Sentiment toggle, then the scan date, which drops under the toggle when they
  do not fit (the Sentiment badge made them overlap) and is hidden while the guest
  banner is showing (the banner names the data date). The sign-in form spans the
  header (it was 293px wide and ran off the left of the screen). **Guest banner:** one
  line on a phone ("Guest · data from 2026-11-09"), with a dismiss control everywhere,
  kept dismissed until the data date changes. **Summary strip:** tighter cells, the
  buy band on one scrolling line (a grid track grew to its widest child and made the
  page 504px wide until it was given `minmax(0, 1fr)`), the benchmark chips beside
  their label. **Controls:** a phone keeps one More filters control beside "How to read
  this tab"; the three quick chips are the same filters that are inside it.
  **Data Health:** one line ("last scan 2026-11-09 15:58 UTC · 18/18 themes", the run
  time a row inside the panel), aligned to the page edge, and no longer opened by a
  near-complete sentiment run (80% or more scored; 16 of 18 is the usual state, and
  sentiment is experimental and excluded from the ranking). A lower sentiment
  coverage, a sentiment outage, failed prices, or missing themes still open it. **Backtest:** one line per cell and the nine columns fit 1024px (they
  wrapped to three lines; the headers may wrap to two); the section headings share one
  `.section-heading` class instead of three inline styles.
- **Dashboard button and type system (2026-11-16, `feat/button-type-system`).**
  From the UI/UX audit; Jonas chose solid green for the primary button and darker
  small text. **Buttons:** there is now one primary (solid green `--solid`, white
  text 5.4:1, darker `--solid-hover`; the same in dark) for the one action a dialog
  or form exists for (Send link, Next / Got it) and one secondary (the outline
  pill, also the banner's Sign in and Back). The dialog buttons are pills like the
  rest, and the sign-in field and its button are both 32px tall (they were 28px and
  23px). **Type:** every `font-size` in the stylesheets is on one scale (10, 11, 12,
  13, 14, 15, 16, 18, 20px): the 12.25, 12.6, 10.9, 13.3, 18.2, 19.6, 9, 17 and 19px
  strays and four relative `em` sizes that rendered as 9.4 to 12.25px are gone, and a
  test enforces it. Pop-up headings are the display font at 600 (they were Inter
  700), and bold is 600 everywhere. **Targets:** the footer links (18px), the
  "VS ACWI" label (15px), the Data Health summary (18px) and the header Sign in
  (23px) are at least 24px. **Contrast:** tickers and the LEVEL / CHANGE labels
  moved from `--fg5` (3.66:1, decoration only) to `--fg4` (4.9 to 5.3:1). **Layout:**
  "How to read this tab" is top right on all seven tabs (Backtest and Correlation
  had it below the chart). One audit item was not a defect: every empty value
  already used "—", and the en dash appears only inside numeric ranges ("3–5 scans").
- **Dashboard chart polish (2026-11-16, `feat/chart-polish`).** The charts, from
  the UI/UX audit. **Toolbar:** Plotly's always-on toolbar with its black logo
  square is now hidden until a chart is hovered or focused (it stays visible
  where there is no hover, a phone, or it could not be reached), in the page's
  own colours, with no logo and no box or lasso select (nothing is selectable).
  **Legend:** the RRG no longer shows a one-entry "THEME" legend and uses the
  freed width; the "(THEME)" suffix is also gone from the RRG and sentiment
  hovers. **Drill-down:** rank (1 to 18) and the scores (about -1 to 1) shared one
  axis, so the scores were flat lines along the bottom. Rank is now a dotted line
  on its own right axis with 1 at the top, the legend sits above the plot, and the
  scores fill the plot. **Heatmap:** red and blue (the only colours outside the
  palette) became the palette's: green (moving independently or opposite, a
  diversifier) through the card's inset colour at zero to terracotta (moving
  together, overlap), and the note under the tab says so. The dark-mode recolour
  now also maps the stops of a custom colour scale (it only handled named ones),
  so the heatmap is a dark neutral at zero with light green and terracotta ends.
  Jonas had not chosen the heatmap colours; this is the recommended default and
  reverting is the one `colorscale` line in `dashboard/correlation.py`.
- **Dashboard UI/UX audit: 12 defects fixed (2026-11-16,
  `fix/ui-audit-defects`).** The plain defects from a page-by-page audit; the
  remaining findings are Queued. **Controls:** every button, field and select now
  inherits the page font (the walkthrough's Back/Next were 13.3px Arial); one
  32px close button for every pop-up (it was an 11x20px glyph); History's
  "download" links use the brand colour instead of browser blue. **Walkthrough:**
  all four slides share one height (they were 381, 423, 381 and 444px, so the
  buttons moved under the pointer). **Table:** opening a row no longer shifts the
  columns above it (Composite moved 14px); the "To stop" column is hidden until a
  row has a stop (a guest saw a header over eighteen empty cells); the guest
  banner has the page's side margin instead of touching the window edge.
  **Charts:** the Drill-down menu shows the theme, not `THEME|AgTech...`; the
  "(THEME)" suffix is gone from every chart label (themes are the only cohort);
  axis titles and long theme names get the margin they need (the RRG's x title and
  the Movers and Correlation labels were cut off); Movers says "No rank changes
  since the previous scan." instead of drawing eighteen empty rows on a -1 to 1
  axis. **Phone:** no scrollbar under the tab bar; wrapped horizon stats start
  flush left; an opened card's breakdown fits (the signal bars, signal counts and
  ISIN column are dropped, and nothing is cut off at the edge). **Focus:** a modal
  returns focus to the control that opened it even in Safari, where a click does
  not focus a button. One audit item was left out on purpose: the rank change text
  "+5.0" is part of the iOS parity fixture, so it changes with the app, not alone
  (Queued).
- **Dashboard polish 5: iOS palette follows the web (2026-11-08,
  jbarte/etf-momentum-ios `feature/ivory-palette`, PR 18).** `Palette.swift` took
  the merged polish 2 light values (canvas `EFE9DC`, surface `FAF7F0`, raised
  `FDFBF6`) and gained `Tone.inset` (`F4EFE4` light, `262218` dark); dark did not
  move. `PaletteTests` pin the values, order the card layers by lightness and
  check text contrast on all four backgrounds. **Deviation:** the plan's task 2
  (move nested surfaces from `raised` to `inset`) had nothing to move: the app's
  only `raised` use is the horizon pill, which sits on top of its track, and every
  other fill is `sunken` or a tint. Checked in the simulator on stub data, light
  and dark; not checked on real data, iPad or large Dynamic Type. This closes the
  five-part dashboard polish (1 fonts, 2 tokens, 3 structure, 4 motion, 5 iOS).

- **Dashboard polish 4: discreet motion (2026-11-08, `feature/polish-motion`).**
  New `dashboard/assets/motion.js` (`window.SMMotion`: `allowed`, `flip`,
  `flash`, `glideTo`); every effect asks `allowed()` first, and one global
  `prefers-reduced-motion` rule in `_foundation.css.j2` zeroes every duration
  (the three older rules stay, since they also set illustrations' final state).
  Only `transform`, `opacity` and the check's `stroke-dashoffset` animate; a test
  fails if any new keyframe animates anything else. **What moves:** the tab
  indicator and a new horizon thumb glide to the chosen button; rows glide to
  their new places when the reader sorts a column (FLIP; the sort chevron turns
  over); a horizon switch fades up each stat that changed and crossfades each
  badge that changed; the review count fades up when it changes; buttons, chips
  and tabs press down to `scale(.97)` over 100ms; the review check draws in once
  when "Done" marks a review reviewed; the top ten rows fade up once on first
  paint. **What deliberately stays still:** first load, a signed-in rebuild,
  holdings arriving, `reapplyLeaderboardSort`, a resize or the web font landing
  (the indicators jump to the new box), mobile cards, charts and theme switching.

  **Deviations from the plan, and why.** (1) `flip` has two fixes the plan's
  version lacked: it forces a style flush between setting the inverted position
  and releasing it (without one the browser sees no change and never animates),
  and it drops an in-flight transform before measuring, so a second sort
  mid-glide animates from where the row is drawn rather than by a wrong distance;
  it also ignores `transitionend` events that are not the row's own `transform`.
  (2) The first-paint fade keys on `[style*="--i"]`, not `:nth-child(-n+10)`: each
  row is followed by its breakdown row, so a position test would cover about five
  rows. The template sets `--i` on exactly the first ten. Counting the running
  animations caught the first draft animating all 18 (rows 11 up had no `--i`, so
  they faded with no stagger). (3) Badges crossfade only on a reader's own
  horizon switch, through a flag around that one call; the first version
  crossfaded the baked badges on first load, because init rewrites `▲ Enter` to
  `▲ Enter · Dec 31`. Stats animate only when `renderHorizonStats` is told to.
  (4) The check element is kept across re-renders, so a later render neither
  restarts nor cuts off the draw-in; a check already there at load is drawn
  static. (5) `html.first-paint` is on `index.html.j2` only: the sentiment page
  has no leaderboard for it to act on. (6) The horizon thumb is sized by `width`
  and moved by `translateX`, as planned, so a width change between buttons jumps
  while the position glides; the plan said two buttons, the repo's presets are
  `medium` and `long`. (7) The edge-fade `mask` cannot transition, so it appears
  and disappears at once; the plan said to drop it and say so, and this is that.
  The stuck-header line already fades (`box-shadow`, from polish 3). (8) The
  `// Keyboard support…` marker in `index.html.j2` stays where it was: existing
  tests slice the template at it, and my first move of it silently pulled the
  sticky-header observer into their Node harness.

  **Found in code review.** Sorting with a breakdown panel open made the panel
  jump to its final place while its row was still gliding (measured 249px above
  its own row, 40ms in): the panel follows its row in the DOM but was not in the
  flip list. It is now. Reproducing it in the test harness then showed a second
  problem: a sort within the first 700ms of load, while `html.first-paint` is
  still on, had the intro animation (fill-mode `both`) own the rows' `transform`
  and shadow the glide on rows but not on panels. A reader's own sort now ends
  the intro at once, and the intro uses `backwards` so it never holds the final
  frame.

  **What was and was not checked.** Tests: see the PR. All 25 new and changed
  rules were sabotage-verified, each failing only its own test. In the browser
  (the same invented-rows page as polish 3, no real build): sort glides all 18
  rows and leaves no inline styles behind; the thumb and tab indicator glide and
  end aligned; zero layout shift across a sort, a horizon switch and a tab
  switch; exactly the changed stats animate; the check's dash offset was
  mid-draw 60ms after the click and 0 at the end; ten rows animate on first
  paint and none after 700ms; at 375px no row animation runs. Reduced motion was
  checked by stubbing `matchMedia` (the JS side: rows reorder with no transform,
  indicators jump) and by a source test of the CSS rule; **it was not checked
  with the operating system's real setting**, and Safari was not run. Layout
  cost was measured by layout-shift entries, not a performance trace.

- **Dashboard polish 3: lighter leaderboard structure (2026-11-08,
  `feature/polish-structure`).** The leaderboard loses its own box (border,
  radius and background): rows sit on the card with hairlines and one hairline
  under the header, the in-band rail stays. **Sticky header at 1024px and up**:
  `.card` is `overflow: clip` (it is no longer a scroll container, which
  sticking needs; Safari 16+), the leaderboard's wrapper releases its sideways
  scroll there, and the header's hairline appears only once stuck (an
  IntersectionObserver on a 1px sentinel sets `data-stuck`). **Sort chevron**:
  the "▲/▼" text is a masked SVG chevron that takes the header colour, faint on
  hover for unsorted columns, turned over for descending; its space is always
  reserved so choosing a sort moves nothing. **Review panel**: "Book: 3 / 4"
  gains a dot per slot (filled held, hollow free, red outline for each holding
  past the limit), and a review that came due and was marked done shows a
  check before its headline. **Tab bar**: one indicator element under the
  active tab (its box is the tab's own offset, re-measured on switch, resize and
  font load) and a fade on whichever edge of an overflowing bar is clipped. Both
  rules are pure functions in `rescore.js` (`bookDots`, `indicatorBox`,
  `overflowState`), tested under Node.

  **Deviations from the plan, and why.** The sticky rules are in
  `_responsive.css.j2`, not `_tables.css.j2` as planned: the existing
  `test_no_responsive_overrides_left_earlier_in_the_cascade` forbids width
  queries in partials that load before it, and caught this. The wrapper release
  is scoped to the leaderboard's own wrapper (`.table-wrap:has(> #leaderboard-table)`),
  because the scan index and validation tables share `.table-wrap` and a blanket
  `overflow-x: visible` would clip them at 1024px. The mask gradients use
  `black`, not `#000`: `test_no_hardcoded_hex_outside_foundation` caught it, and
  a mask only reads alpha. The hover rule for the chevron excludes sorted
  headers, since `:hover` outranks `.sort-asc` and would have dimmed the active
  sort's chevron to 35%. `test_self_hosted_fonts` now exempts exactly
  `http://www.w3.org/2000/svg` (an XML namespace the page never fetches; the
  chevron data URI and the check icon both carry it), not the host. The dots
  sit in a sibling of `#rp-count`, which keeps its id, class and text, because
  existing tests and screen readers read it; the plan's `.rp-count-text` was
  not needed. The plan's "done state" was not defined: it is read here as a
  review date that has come due and been acknowledged, which is also the state
  polish 4's "static if already done at load" implies.

  **Found in code review:** the stuck-header hairline, as first written (a
  `border-bottom-color` change), never painted. The table is `border-collapse`,
  where a cell's border belongs to the table and stays behind when the cell
  sticks, so the computed colour read right while no line appeared. The line is
  now an inset `box-shadow`, which travels with the cell, pinned by
  `test_the_stuck_line_is_a_shadow_because_collapsed_borders_do_not_travel`.
  Source-level tests and computed styles could not have caught it; only
  looking at the pixels did.

  **What was and was not checked.** Tests: 1653 passed. Every new test was
  sabotage-verified (17 variants, each failing only its own test), including
  three that pass vacuously before the code exists. **Not checked against a
  real build:** this fresh worktree has no `.env` mount, and `make build`
  pointed at the main checkout's `.env` waited about two minutes and then had no
  `DATABASE_URL` (1Password needed approval). The browser checks used the page
  template rendered from 18 invented rows, in light and dark at 1280, 1024, 768
  and 375px: box removal, sticky on and off at the 1024px boundary, sort
  direction on the Composite column, the panel at 3/4, 4/4 and 5/4, tab
  indicator alignment by click and arrow key, edge fades. Not looked at: the
  scan-index and validation tables with real data, a signed-in rebuild, and
  every sort column. Jonas should look at a real build.

- **Dashboard polish 2: ivory palette and design tokens (2026-11-08,
  `feature/polish-tokens`).** The light card is ivory `#FAF7F0` instead of
  white, on a canvas of `#EFE9DC`; nothing in the light theme is cold white now.
  `--bg-raised` meant two opposite things, so it is split: `--bg-inset`
  (`#F4EFE4`; dark `#262218`) for boxes nested in the card (16 uses) and
  `--bg-raised` (`#FDFBF6`) for things on top of it (6 uses: the horizon and
  theme thumbs, the sig tooltip, Done button, skip link). New scales: radii
  6 / 10 / 14px (chips and inputs / panels / the card and modals), a 4px
  spacing scale, three layered shadow levels (the card is a hairline ring plus a
  contact and an ambient shadow; dark adds a faint top edge), motion durations
  and a glide curve, and four letter-spacings (heading, label, badge, none).
  Plotly's paper is the card and its plot area the inset colour, and the dark
  chart map follows; `theme-color` follows the canvas. **Contrast:** every text
  token is at least 4.5:1 on canvas, card, inset and raised
  (`test_light_text_tokens_meet_wcag_aa_on_every_light_surface`). The inset
  backdrop exposed two real misses, both `--up`/`--down` used as text (those are
  fills; the `-ink` variants are the readable ones): the setup badges (4.25:1 and
  4.23:1) and the review panel's Sell/Buy lines now use `--up-ink`/`--down-ink`,
  as the trend badges already did. **Deviation from the spec:** the
  uppercase labels keep their sizes (10 to 12px; several are deliberately under
  12px, with exemption tests), and only weight, tracking and colour are
  unified; table header cells keep weight 500, because bolder text widens dense
  columns. The review headline is in the display font; table cells use tabular
  figures. Checked in a real build in light, dark and at 375px, and on a chart
  tab. polish 3 to 5 stay Queued; the iOS palette still needs these values.
- **Dashboard fonts are self-hosted (2026-11-08, `feature/polish-fonts`).**
  PR 1 of the dashboard premium polish (spec
  `notes/specs/2026-11-08-dashboard-premium-polish-design.md`; polish 2–5 stay
  Queued). The Google Fonts `@import` is replaced by `@font-face` rules for
  latin woff2 files in `dashboard/assets/fonts/` (Fontsource 5.3.0: Familjen
  Grotesk and Inter variable, JetBrains Mono 400/500; about 110 KB), so no third
  party sees a reader's IP address. Upright only: no element uses Familjen
  Grotesk italic, and Inter's italics were never loaded from Google either.
  `build.py` copies the folder, `FONTS.md` with the OFL text included; both
  pages preload Inter so it no longer waits behind the Plotly script.
  `tests/test_self_hosted_fonts.py` fails if a template loads anything from a
  host other than the project's Supabase. The web uses the OFL release of
  JetBrains Mono; the iOS app still bundles the Apache-licensed 1.0.2.
- **Price fetch has a second source: Tiingo (2026-10-16,
  `feature/price-fallback-tiingo`).** Insurance, not a response to an outage
  (the item said to reopen it if yfinance failed a scan; Jonas chose to build it
  anyway). `_fetch_single` tries yfinance, then Tiingo for that ticker only if
  yfinance returned nothing, and only when `TIINGO_API_KEY` is set; unset, the
  behaviour is unchanged. Provider chosen for the 18 US-listed scored ETFs
  (a US-only provider covers it): Tiingo gives adjusted OHLCV in the same shape as
  `auto_adjust=True`, and its free tier (50 requests an hour, 1,000 a day) fits a
  full 18-ticker fallback run. Passed over: Alpha Vantage (25 calls a day and 100
  days of history on the free key) and Twelve Data (adjusted prices not
  confirmed on free). Guards: `end` stays exclusive (Tiingo's docs do not say
  whether `endDate` is inclusive, so the request asks for the day before and
  later bars are dropped); the token goes in a header and a failure logs its
  exception type only, because requests' message carries the URL and this
  repo's CI logs are public; a 429 stops fallback calls for the rest of the run.
  **Licence:** Tiingo's free tier is personal use only, so prices from it are
  never published, only scores derived from them (the cache is gitignored). A
  scan that used it records `prices_fallback` (new INTEGER column, added by
  `init_db`) and the footer shows "Tiingo fallback N" only then. Opt-in per
  caller (`fetch_prices(..., fallback=True)`): only the scan's fetch asks, so the
  dashboard builds (no price cache in `build-docs.yml`, every deploy would
  refetch) and the UCITS monitor's non-US tickers never spend the 50-an-hour
  allowance. A 429 pauses the fallback for an hour across `fetch_prices` calls;
  a 401/403 turns it off for the process. Needs `TIINGO_API_KEY` as a GitHub
  Actions secret (set 2026-10-16) and in the 1Password Environment; wired into
  `scan.yml`'s scan step only. Not exercised against the live Tiingo API from
  here; the first real use is the next time yfinance fails a ticker, so a
  one-off check with the real key is worthwhile.

- **Signed-in readers can sort the leaderboard again (2026-10-14,
  `fix/signed-in-leaderboard-sorting`).** Signing in swapped the baked rows for
  live ones and switched column sorting off (`window._leaderboardUpgraded`,
  headers stripped of cursor and `tabindex`), on the stated ground that the rebuilt
  rows lack `data-theme-key`. That was not the reason: `sortTable()` orders by each
  row's cells and keeps the drill-down panel under its row via `data-theme-id`,
  all of which the rebuilt rows carry, so the fix was removing the guard, not
  adding the attribute. `sortTable()` is split so the upgrade can call
  `reapplyLeaderboardSort()`: a sort chosen before the live rows arrive is put back
  on them (they are emitted in rank order), alongside the active filters. Checked
  in a browser against the real `auth.js` upgrade with canned rows (every sortable
  column both ways, panels stay under their rows); tests in `test_dashboard_js.py`.
  Sorting is by displayed value, as it always was for guests, so two themes that
  both show +0.85 may sit in either order. Review found two things the old guard
  had been hiding from signed-in readers, both fixed here: the Theme column sorted
  by the whole cell text, so the star toggle's glyph split held themes from the
  rest (it now sorts by the theme's name); and "—" placeholders were compared as
  text against numbers, which is not an ordering (they now group at one end).

- **The iOS app can lock and unlock the book (2026-10-14, etf-momentum-ios #11).**
  The review card has the website's "Lock book until the review" switch, writing
  the same `book_locks` row the same way `book-lock.js` does (lock = upsert on
  `user_id` with `unlocked_at` explicitly null; unlock = stamp `unlocked_at` on the
  in-force row). "Done ✓" in the app also locks until the next review, as on the
  web; the Done ✓ record itself stays per device and does not sync. Friction and
  a record, not enforcement. The write path was checked against `book-lock.js`,
  the table and supabase-swift's request building, not executed against the live
  database. Follow-up layout pass on the card: etf-momentum-ios #12.

- **The sentiment blend control is discontinued and removed (2026-10-12,
  `refactor/remove-sentiment-blend-control`).** Decision: sentiment is not to
  influence the ranking in any form, on the web or in the iOS app, so the "restore
  the sentiment blend control" item is closed rather than parked. Sentiment itself
  is untouched: it is still measured and shown on its own experimental page, and
  the stored composite is still pure price data (`scan.py` passes
  `blend_sentiment=False`). Removed from the web: the switched-off
  `SENTIMENT_RANKING_ENABLED` flag; the "⚙ Ranking" markup, its styling and the
  page script that wired it; the client-side re-scoring engine (`Rescore.rescore`,
  `rankAverage`) and the per-scan history baked for it (`RESCORE_DATA`,
  `_build_rescore_data`), roughly 3 KB per page; the toggle handling in
  `auth.js` and `scan-history.js`; the "Sentiment (0%)" branch of each theme's
  breakdown tree. Their tests went too (the `rescore()` parity tests, the
  trend-badge-after-rescore tests, the flag-gate tests); `test_sentiment_alpha_gate.py`
  now pins the opposite: nothing of the control exists, and the stored composite
  stays pure. The earlier measurement that led here (2026-08-22: the polarity
  scores the topic's vocabulary, not the news; its day-to-day moves sit inside
  the noise band) is still recorded in `ARCHITECTURE.md` § Sentiment. The 17 Nov
  re-measure task was disabled, its only purpose being to decide this. iOS has no
  control; its unused `sentimentScore` field goes in a separate PR. Not touched:
  the Sentiment page, the GDELT/FinBERT pipeline, the `sentiment_score` columns.
  The signed-in sorting gap this item bundled with is now its own item.

- **The browser chrome colour follows the manual theme toggle; the icon copy is
  tested by running it (2026-10-11, `fix/theme-color-follows-toggle`).**
  Follow-up to the home-screen icon (2026-10-10). The two `theme-color` tags
  followed only the OS, so a light OS with Dark picked by hand gave a light
  address bar under a dark page; `theme.js` now rewrites both tags on every
  choice and at load (`themeColorFor`, pinned to `--canvas`). The build's icon
  and manifest copy moved into `_copy_site_icons`, tested by running it (and by
  asserting a missing source fails the build) instead of grepping `build.py`.
  **Not done, deliberately:** content-hash cache-busting of the icons. The
  existing `asset_url` machinery is JS-only and its coverage test demands a
  literal `docs_assets / "name"` per asset; the touch icon is read once when
  the shortcut is added and the favicon rarely changes, so a redesign can wait
  out a cache.

- **The review panel's "Book: n / target" line says what you hold
  (2026-10-11, `fix/review-book-line`).** It printed the book *after* the
  review's planned buys (`book.picks.length`), so a reader holding 1 of 4 saw
  "Book: 4 / 4 — refills at the next review", and a slot held empty by an
  unbuyable theme (Shipping, not in the EU) still promised a refill. The count is
  now the number of themes held, and between reviews the suffix says how many
  slots are free *today* (target minus held; a holding below the exit line still
  counts as held until the review sells it) and whether they fill ("3 free
  slots, they fill at the next review") or stay empty ("1 free slot, but it is
  not buyable, so it stays empty"; a held unbuyable theme occupies its slot and
  does not count). When a review is due the Sell/Buy lines speak and the count has no
  suffix; over-held still says "too many; nothing trims this automatically". The
  rule is the pure `Rescore.bookLine` in `rescore.js` (pinned by
  `tests/test_book_line.py`, plus a browser test that the panel is wired to it).
  Display only: no change to the buy/sell rule or the fixture. The iOS app
  mirrors it (etf-momentum-ios#9, `bookLineText`, with the same cases), so the
  two panels agree.

- **`scripts/signal_correlation.py` deleted (2026-10-10).** The one-off signal
  redundancy audit from 2026-07-20 (it dropped `above_200dma`) had been dead
  since the sector-era rename: it queried `sector_signals` / `sector_key`, which
  no longer exist (the table is `signals`, keyed by `region` / `gics_sector`),
  and still listed the dropped signal. Its findings live on in the queued
  "Composite structure — 4.2 effective signals of 8" item and the
  2026-07-20 Done entry; the script's output was never saved. If a signal is
  ever added to Level, redo the correlation check then (see that item), against
  the current `signals` table and the signal list in `config/weights.yaml`.

- **The iOS app has an icon and a short home-screen name (2026-10-10,
  etf-momentum-ios#8).** The icon slot was empty; it now carries the website's
  home-screen artwork (rendered at 1024 px by `scripts/make_home_icons.py`, so
  the two stay in sync) and the label reads "Momentum" instead of the cut-off
  "ETFMomen…".

- **The site has a home-screen icon, a favicon and a manifest (2026-10-10,
  `feature/home-screen-icon`).** "Add to Home Screen" gave a generic screenshot
  tile; it now gets a touch icon (four rising bars, the leader in sand, on the
  dashboard's ink) labelled "Momentum", and the browser tab gets an SVG favicon.
  `scripts/make_home_icons.py` draws it with the standard library only, so no
  imaging dependency; a test regenerates it and fails if the committed files
  are stale. Both pages include `_head_icons.html.j2`; `build.py` copies
  `dashboard/assets/icons/` and `manifest.webmanifest` into `docs/`. Deliberately
  **not** a standalone web app (`display: browser`, no
  `apple-mobile-web-app-capable`): an iOS standalone app has its own storage,
  separate from Safari, so the emailed sign-in link (opened in Safari) could
  never sign the reader in there. No offline support or push.

- **iOS holdings, Hold/Enter/Exit badges and the review card (2026-10-10,
  etf-momentum-ios#7).** The app can now answer "it's review day, what do I
  buy and sell?". Stars (leading swipe, or the detail screen's toolbar) read and
  write the web's `positions` table; Hold/Enter/Exit badges follow what is held;
  a review card tops the board with Sell / Buy / "Slot stays empty", the book
  line, the lock date and Done ✓. The book lock is read, never created or
  overridden. The book rule is tested against the `book` fixture section
  (sector_momentum#322); the badge and review calendar are ported from
  `rescore.js` with its test cases. Spec
  `notes/specs/2026-10-08-ios-holdings-review-design.md`. Decisions: a failed
  holdings fetch means unknown (never an empty book); Done ✓ only when due and
  holdings are known; star edits run one at a time and a refresh waits for a
  write in flight. Left open: the web's "Book: n / target — refills at the next
  review" wording counts the book after the review's refills, which reads oddly
  for an under-held book (fix web and app together if it is a bug); the review
  Done ✓ is per device and does not sync with the web's.

- **The book rule is published as a parity fixture (2026-10-08,
  `feature/book-fixture`).** Groundwork for the iOS holdings and review panel
  (spec `notes/specs/2026-10-08-ios-holdings-review-design.md`). New
  `strategy.book_actions` is the Python reference for what a review asks of the
  reader's book (sells, buys, blocked, surplus, free slots, over-held), built
  on `_select`. `band-fixture.json` gains a `book` section of 22 cases
  (11 scenarios × the 2 presets, including "a holding inside the hold range is
  not displaced by new leaders", the sell line from both sides, unbuyable
  themes, over-held books, and tied ranks that a client checks its own board
  order against) and `FIXTURE_VERSION` is now 2. The
  Node parity test makes `rescore.js selectBook` match every case. The app
  asserts the version, so its CI is red until its own PR lands.

- **UCITS monitor reports a recent 26-week window and runs monthly
  (2026-10-08, `feature/ucits-recent-window`).** Shipped from the "UCITS monitor"
  item, which stays Queued for its remaining part (the label-disagreement flag).
  `scripts/ucits_tracking_monitor.py` measured correlation and tracking error
  from 2023-01-01 on, so consecutive monthly runs shared ~190 of ~196 weeks and
  could not show whether a weak pair's gap was recent. It now also reports the
  last `RECENT_WEEKS` (26) joint weeks (`corr 26w` / `track err 26w`,
  `--recent-weeks N`, refused below `MIN_JOINT_WEEKS`). First reading: Defense
  0.61 full window but 0.75 recent, nearer its own `close` group, which is
  evidence against relabeling it. The monitor now runs as a monthly scheduled
  Claude task on the 7th (first 2026-11-07). No labels changed.

- **Rotation-chart tails are drawn from distinct scans
  (2026-10-02, `fix/rrg-distinct-tails`).** The RRG tab built each theme's
  tail from the last 6 RAW scans, so the Sat/Sun/Mon replays of Friday's
  close stacked repeated points on one spot: on the day it was fixed every
  6-point tail held only 5 distinct points, and a Monday holds 4. The tail
  now keeps each theme's last `RRG_TAIL_SCANS` (6) distinct points
  (`dashboard/figures.py:_distinct_tail`), fetched `HISTORY_SCANS` (20) wide
  in both the live and the guest-anchored fetch. Deduplicated per theme, not
  per whole scan: review found that one theme missing a reading on a replay
  day made every replayed scan look distinct. The RRG guide's "last 3 scan
  positions" copy (already stale at 6) now says 6 positions, one per trading
  day. Verified on a live build: 18 tails × 6 points, no repeats. Tests:
  `tests/test_rrg_tails.py`.

- **Signed-in readers get Python's 20-scan history window
  (2026-09-28, `fix/signed-in-history-window`).** `v_recent_scores` returned
  the last 6 raw scans. The daily cron replays Friday's close on Sat/Sun/Mon,
  so that held only 4 distinct scans Mon-Thu: the signed-in Trend (web
  `rescore.js`, iOS `ScanHistory`) was fitted over 4 points where the baked
  board fits 5, and the `MAX_DUPLICATE_RUN` stuck-pipeline guard could never
  fire for a signed-in reader. The fix:
  - `dashboard/rows.py` gains `HISTORY_SCANS = 20`, the window `build.py`
    already read;
  - the view uses it, pinned by `tests/test_history_window.py`, which also
    reproduces the 4/4/4/4/5/6/5 weekday table;
  - the band fixture gains stuck-pipeline boundary cases for the iOS port.

  No client logic changed. The live view is applied by hand. Spec:
  `sector_momentum-notes/specs/2026-09-28-signed-in-history-window-design.md`.

- **The duplicate-run guard counts the run ending at the latest scan
  (2026-09-19, `fix/duplicate-run-guard-trailing`).** `MAX_DUPLICATE_RUN = 7`
  exists to blank the rank delta when the pipeline is stuck, but
  `_build_rows_common` computed it as `len(raw_ids) - len(distinct_ids)`, i.e.
  replays *anywhere* in the 20-scan window. A healthy week adds 2 (Sunday and
  Monday repeat Saturday's copy of Friday) and each weekday market holiday
  adds 1, so three weekends plus Christmas and New Year reach 8 > 7 and every
  guest delta read "—" with today's scan fresh. Reproduced with
  `_build_leaderboard_rows` on a 20-scan window of 8 scattered replays.

  It now counts the trailing run: scans after the previous distinct scan,
  minus the latest itself. That is the quantity the guard's own comment
  describes. `rescore.js:latestRowMeta()` moved with it. Its 6-scan window
  never reached the limit, but the rule is window-independent and the parity
  fixtures now use windows longer than 6 to prove that.

  Tests: `test_duplicate_scan_dedup.py` gained scattered replays (no trip), the
  trailing run at and one past the limit, and an old stuck stretch followed by
  a fresh scan; `test_latest_row_meta_parity.py` gained two matching fixtures.
  Sabotage-verified four ways: the old Python rule (5 fail), the old JS rule
  (2 fail, parity), and an off-by-one in each language (the at-limit case
  fails in both). Behaviour that does *not* change: the existing
  "9 copies of one scan" case still blanks, and the Trend has no guard, as
  before.
- **iOS app groundwork: config block in data.json + a parity fixture
  (2026-09-19, `feature/ios-config-feed`).** First half of the iOS board app
  (spec `sector_momentum-notes/specs/2026-09-17-ios-board-app-design.md`,
  plans `sector_momentum-notes/plans/2026-09-19-ios-board-config-feed.md` and
  `sector_momentum-notes/plans/2026-09-19-ios-board-app.md`). `docs/data.json` is now
  `schema_version: 2` with a config-only `config` block — horizon presets,
  cohort regions, universe tickers/unbuyable/UCITS, all already public in
  `config/*.yaml`, pinned leak-free by a test. New `docs/band-fixture.json`
  (`dashboard/band_fixture.py`) runs the real `_compute_setup`,
  `_build_leaderboard_rows` and `_compute_rank_trajectories` over synthetic
  inputs so the Swift port is tested against Python itself. It includes the
  weekend-replay case: rank delta and trend are taken over DISTINCT scans,
  which `rescore.js:latestRowMeta()` did not do until #313 fixed it.
  `src/horizons.py` now names the app as its fourth consumer.

- **Signed-in rank delta and Trend follow the server's distinct-scan rules
  (2026-09-19, `fix/signed-in-rank-delta-distinct-scans`).** Signed in, the
  leaderboard is rebuilt from `v_recent_scores` (the last 6 raw scans), and
  `rescore.js:latestRowMeta()` compared each rank against the previous *raw*
  scan and fitted the Trend slope over the last 5 *raw* scans, unrounded. The
  cron runs 7 days a week against a 5-day market, so Saturday, Sunday and
  Monday replay Friday's close. On those three days every signed-in delta
  read "—" and the Trend was diluted toward flat. Guests saw the right values,
  because `dashboard/rows.py` fixed the same bug on the server in August
  (`distinct_scan_ids`), and the JS copy was never brought along.

  `latestRowMeta()` now uses the server's rules. It collapses identical scans
  by the same fingerprint (key, rank and composite rounded to 10 dp, pandas'
  half-even rounding), takes the delta against the previous distinct scan,
  and applies the `MAX_DUPLICATE_RUN` guard. The Trend uses the last 5
  distinct scans, with the slope rounded to 3 dp before the thresholds. Two
  smaller differences went with it. It sized the exit band from every theme
  seen across the window rather than the latest scan's rows (`build.py` uses
  `len(leaderboard_rows)`). And it returned meta for themes that had left the
  latest scan. The band size doesn't reach the page today: `auth.js` doesn't
  read `meta.setup`, and `applyHorizonBadges()` counts the rendered rows. It
  is aligned anyway so the function's output matches its docstring.

  `tests/test_latest_row_meta_parity.py` runs the real server code
  (`_build_leaderboard_rows`, `_compute_rank_trajectories`, `_compute_setup`)
  against `latestRowMeta()` under Node, on 17 fixtures. Against the old file,
  12 fail. Each rule was also sabotaged on its own (no rounding, no guard,
  whole-window universe, composite dropped from the fingerprint), and each
  sabotage failed its own fixture. The composite fixture passed at first:
  the composite-only scan has to be the *latest* scan before collapsing it
  changes which scan counts as previous. The band fixture from the iOS
  config-feed plan (`docs/band-fixture.json`) doesn't exist yet, so these
  fixtures are hand-built.

  **The Python guard has its own problem, not fixed here:** `duplicate_run`
  counts replays across the whole 20-scan window, not the trailing run its
  comment describes. Three weekends plus two weekday holidays (Christmas and
  New Year) make 8 replays and blank every guest delta on a healthy
  pipeline. Reproduced with `_build_leaderboard_rows`, queued as
  "`MAX_DUPLICATE_RUN` counts every replay in the window". The JS copy mirrors
  the current rule. With 6 scans it has at most 5 replays, so the guard never
  fires there. The dormant sentiment-toggle `Rescore.rescore()` also still
  compares raw scans. It reads `RESCORE_DATA` and its control is withdrawn
  (since discontinued and removed, 2026-10-12: see the Done entry "The sentiment
  blend control is discontinued and removed").

- **Past scans leave the scan line alone — dead header-date code removed
  (2026-09-18, `fix/scan-history-dead-header-date`).** `scan-history.js`
  looked up `.scan-date` at load and had `showScan()` write "Last scan: #N
  · date" into it, with `restoreLatest()` putting the original back. No
  template has rendered that class since `fa37065` (the command-bar
  rewrite), so the lookup was always null and none of it ever ran. It
  nearly came back to life by accident when the entry below first named
  its scan-line hooks `.scan-date`.

  **Decided with Jonas:** opening a past scan does *not* change the scan
  id/date line (strip subline on desktop, `.mobile-scan-meta` on phones).
  The summary strip describes the latest scan as one unit, and its
  "Today's read" headline and drift sentence are never recomputed for a
  past scan. Rewriting only the scan line would put "#150 · 2026-08-01"
  beside a headline about #195. `#scan-history-banner` ("Viewing scan #N ·
  Back to latest") sits directly above the table on both layouts and
  already names the scan. So the dead code, and `findScanMeta()`, its only
  helper, were deleted rather than revived. `applyTodaysRead()` stays the
  scan line's only writer.

  Two new tests. One checks that every class `scan-history.js` queries is
  rendered by some template; it catches this whole class of dead lookup,
  not just this one. The other checks that `scan-history.js` references
  none of the scan-line classes, which pins the decision. Both were red
  against the old file and named `.scan-date`. Sabotage-verified by
  pointing the lookup at `.mobile-scan-meta` instead, a class that does
  render. The first test rightly passed that case, and the second caught
  it. In headless Chromium, a round trip (past scan → back to latest) left
  the scan line at "Scan #2 · 2026-08-24" throughout, while the banner
  read "Viewing scan #1".

- **"Today's read" follows the live board for signed-in readers
  (2026-09-18, `fix/todays-read-live-upgrade`).** Reported by Jonas: signed
  in, the strip read "AgTech & Food Innovation leads the board … Scan #187 ·
  2026-09-10" above a live table (scan #195) led by Shipping, where AgTech
  sat third — beside a green "Live" chip saying the page showed the latest
  scan.

  **Cause:** the cell, and both scan id/date lines, are baked from the
  GATED scan. `auth.js`'s upgrade swapped the table and nothing else; no JS
  anywhere wrote to `#cell-todays-read`. The comment above `markLive()` said
  the template had no scan-date element to update — true when written,
  false once the summary strip and the scan-meta rows were added, and never
  revisited. Pipeline and gating were both verified correct: a scan landed
  every day #187→#195, and #187 was the right gated scan (#188 missed the
  7-day cutoff by 88 seconds, which is GitHub cron jitter against a
  to-the-minute `>= 7 days` rule, not a bug).

  **Fix:** `sm:leaderboard-upgraded` now carries the live rows;
  `applyTodaysRead()` in `index.html.j2` recomputes the facts via a new
  `rescore.js:todaysRead()` (a port of `digest.py:todays_read()`) from the
  COHORTS-filtered rows the table renders, then rewrites the lead theme,
  which drift sentence is visible, and the scan id/date in both the strip
  subline and `.mobile-scan-meta` — the only scan line a phone shows. All
  three drift sentences are now pre-rendered with two `hidden`, so no prose
  moved into JS and a guest's page reads exactly as before.

  **Found in code review:** the scan-line hooks were first named
  `.scan-date`, which `scan-history.js` had been querying since
  `fa37065` removed the last element carrying that class — dead code the
  new spans would have revived, turning the phone's scan line into "Scan
  #187 · Last scan: #150 · 2026-08-01" on opening a past scan. Renamed to
  `.scan-meta-id`/`.scan-meta-date`, with a test that fails if any asset
  script queries a class `applyTodaysRead()` writes to. That leaves
  `scan-history.js`'s header update still dead, so viewing a past scan does
  not change the scan line (the History banner names the scan instead) —
  pre-existing, and left for its own decision.

  27 new tests: 16 Node parity cases against the Python original (dead-band
  edges, odd/single/two-row boards, missing values, unranked rows, shuffled
  input, a rank-1 tie), render tests for the pre-rendered sentences and
  hooks, a hook-ownership test, and a behavioural test running the page's
  real handler against a fake DOM. Sabotage-verified eight ways — inclusive dead band, leader in its
  own bottom half, null counted as zero, cohort filter removed, event
  without rows, listener unregistered, mobile line left baked, toggle
  inverted — each caught. Browser-verified against a real `make build` by
  firing the upgrade event with a synthetic scan-#195 board, desktop and
  375px: headline, drift sentence and both scan lines all switched.

- **`data-sector-key` DOM attribute → `data-theme-key` — Part B, the
  remaining half of the `sector_key` rename (2026-09-15,
  `refactor/sector-key-dom-to-theme-key`).** Completes "Sector-era naming
  in the data layer" (see Queued) alongside Part A below — both parts of
  `sector_key` are now done; only the `region`/`gics_sector`/
  `sectors_expected`/`sectors_produced` DB columns remain, deliberately
  left alone (see Queued).

  One literal-string sweep (`sector-key`→`theme-key`, `sectorKey`→
  `themeKey`) across `dashboard/templates/index.html.j2` (11 refs: the
  leaderboard-row producer, a comment block, 6 JS read sites),
  `dashboard/breakdown.py` (1 ref, the `.score-tree` producer),
  `dashboard/assets/auth.js` (1 comment, no code — it never sets this
  attribute), a one-word docstring in `dashboard/sentiment.py`, and 3 test
  files (`test_review_panel.py`, `test_dashboard_js.py`,
  `test_leaderboard_filters.py`) — 26 replacements total.

  **Correction to the item's own "THREE producers" premise, found while
  scoping:** `auth.js`'s rebuilt rows were never a producer of this
  attribute — confirmed by its own comment and two pre-existing tests
  (`test_review_panel.py`, `test_dashboard_js.py`) that pin the
  `data-theme-id` fallback specifically because those rows don't carry
  it. The real join is two producers (the leaderboard row, and
  `breakdown.py`'s `.score-tree` panel), not three.

  **The opposite correction also applied, in the other direction this
  time.** That two-producer join had **zero** exact-string test coverage:
  reverting `breakdown.py` alone (sabotage check) passed the entire 1447-
  test suite unchanged, since nothing checked that `.score-tree`'s
  attribute name matched what the sentiment-toggle's `updateTrees()`
  selector reads. Closed with a new test,
  `test_score_tree_key_attribute_matches_sentiment_toggle_selector`
  (`tests/test_dashboard_breakdown.py`), pinning both sides of the join.
  Sabotage-verified two ways — reverting `breakdown.py` alone and
  reverting `index.html.j2` alone each fail the new test with a clear
  message naming which side broke; both restored, suite green (1448
  passed, 19 skipped). Verified against a real `make build`: the built
  `docs/index.html` carries 46 occurrences of the new name and zero of
  the old.

- **`sector_key` → `theme_key` — Part A, the internal Python key
  (2026-09-14, `refactor/sector-key-to-theme-key`).** One literal-string sweep across
  `src/pipeline.py`, `dashboard/breakdown.py` (its Part-A usages only —
  the `data-sector-key` attribute name itself is untouched, since it's
  hyphenated and never contains the literal substring `sector_key`,
  confirmed by inspection rather than assumed), `dashboard/figures.py`,
  `scan.py`, `src/backtest/replay.py`, `scripts/backfill_region_ranks.py`,
  and 9 test files — 65 replacements, matching the `sector_id`→`theme_id`
  precedent's method exactly.

  Added one new pinning test (`tests/test_backtest_replay.py`) at the one
  real coverage gap found: `src/backtest/replay.py`'s `score_themes_as_of()`
  had zero existing assertions on the identifier itself. Sabotage-verified
  two ways — reverting `scan.py` alone made 18 tests fail immediately with
  `KeyError`, naming the exact mismatch; reverting `replay.py` alone made
  the new test fail the same way — both restored, suite green (1447
  passed, 19 skipped).

  **Correction to the item's own premise, found during execution:** "(A)
  has no exact-string test coverage... fails SILENTLY" did not hold as
  starkly as recorded. `test_pipeline.py`/`test_theme_pipeline.py`/
  `test_scan_smoke.py` already pinned or exercised this identifier at
  every other cross-module boundary tightly enough to fail loudly, not
  silently, on a partial rename — the first attempt's silent failure more
  likely escaped `make test` because the affected code path needed a live
  scan run to exercise for real, not because no test existed anywhere.

  **Found and worked around, not a rename bug:** `scripts/signal_
  correlation.py` was excluded from the sweep after it turned out to query
  a literal SQL column `sector_key` against a table `sector_signals` —
  neither exists in the current schema (`signals`/`scores`/
  `sentiment_signals`/`positions`/`scans`), so this script already appears
  stale independent of this rename. Reverted rather than compounded; a SQL
  string is DB-facing surface regardless of whether the table it names is
  real, so it was correctly out of scope either way. Not investigated
  further — fixing or removing a possibly-dead script is a separate
  question from this rename.

- **i18n removal — English only, all 3 PRs shipped (2026-09-13).** Design:
  `sector_momentum-notes/specs/2026-09-13-remove-i18n-support-design.md` and
  `sector_momentum-notes/plans/2026-09-13-remove-i18n-support.md`.

  **PR1** (#303) deleted `dashboard/templates/_i18n.html.j2` and all 7
  `dashboard/templates/i18n/*.j2` partials, the `#lang-toggle` button, and
  every `data-i18n*`/`data-en*` attribute and `translate()`/
  `applyLangToEl()`/`window.applyLang` call site across templates, 3 Python
  modules, and 7 JS assets (3 more than the design doc's own file list found
  — `rescore.js`'s Trend-badge builder, plus two now-dead/redundant call
  sites in `auth.js` and `index.html.j2`'s filter-count message, all found
  by re-sweeping rather than trusting the original audit). Fixed one real
  non-i18n bug the removal would otherwise have silently broken:
  `_tables.css.j2` keyed a styling selector (the non-sortable "To stop"
  header's cursor/hover) off `data-i18n="col_stop"`; it now uses a dedicated
  `.col-stop` class.

  **PR2** (#304) renamed `.lang-toggle` → `.pill-button` — 7 buttons
  unrelated to language borrowed the class purely for its style — and fixed
  `tests/test_typography_floor.py`'s one selector reference. Pure rename, no
  visual change.

  **PR3** deleted `tests/test_i18n_coverage.py`, trimmed ~20 other test
  files down to their non-i18n assertions, and added one new
  sabotage-verified regression guard (`tests/test_i18n_removed.py`)
  asserting no i18n artifact can quietly return. Found 4 more gaps in the
  design doc's own test audit while doing it, beyond the ones already
  recorded here after PR1 — all the identical pattern (a test asserting a
  bare i18n key string, e.g. `t('rp_no_action'`, `"lock_blocked"`, rather
  than the resulting English text): `tests/test_review_panel.py` needed 4
  fixes instead of the 1 originally found, and
  `tests/test_book_lock.py::test_blocked_click_explains_itself` needed one.
  Also found one test that was a false "pure i18n" classification on a
  closer read — `test_badge_gating.py`'s `test_badge_pass_rewrites_data_en_
  when_it_reuses_a_span` was 3/4 real assertions about the still-current
  `data-suffix` mechanism (deliberately kept, per the design doc) — trimmed
  and renamed rather than deleted. Cleaned up 8 files' worth of stale
  comments still describing the removed mechanism in past tense, surfaced by
  getting the new guard test's zero-references check to pass cleanly.

  Zero visible change to English-mode output across all 3 PRs — every
  English string was always the literal template/JS content; removing the
  tagging attribute changed nothing a reader sees. Full test suite green
  (1444 passed, 22 skipped, 0 failed) after PR3. **No `make build`
  before/after diff was run at any point** — this worktree had no `.env`/
  `DATABASE_URL` available (1Password `authenticate` was denied) and setting
  one up was declined. Substituted throughout: Jinja parse checks, Python
  import checks, and the full test suite (which renders these exact
  templates against synthetic data in many places). Worth running the real
  diff once, post-merge, if `.env` becomes available — nothing in the
  substitute verification would have caught a genuine rendering regression
  invisible to both Jinja's parser and the test suite's synthetic contexts.
- **Mobile card's expand button is no longer nested inside role="button"
  (2026-09-12).** Closes the item recorded 2026-08-24. The card's whole-card
  `<div class="leaderboard-card" role="button" tabindex="0">` — wrapping a
  real `<button class="position-toggle">` (the star), the exact nested-
  interactive-content pattern some AT/switch-control configurations flatten
  to one activation target — is now a plain `<div>` with a dedicated,
  invisible `<button class="card-expand-hit">` doing the disclosure job
  instead, a DOM sibling of the star rather than its ancestor.
  Tap-anywhere-to-expand is unchanged: a positioned `<button>`, even
  z-index:auto and first in the DOM, paints above ordinary non-positioned
  siblings per CSS2.1's stacking order, so it still receives a tap on any
  ordinary part of the card. The star escapes that via its own
  `position: relative` (`.leaderboard-card .position-toggle`,
  `_responsive.css.j2`), which promotes it into the same positioned layer,
  where later-in-DOM-order wins. Verified live via
  `document.elementFromPoint()` at real screen coordinates — both in a
  standalone reproduction using the actual CSS file and again on the real
  rendered dashboard — not assumed from the CSS spec alone. `aria-expanded`
  moved from the card to the button (the actual trigger, correct per
  WAI-ARIA's disclosure pattern); the button's accessible name comes from
  `aria-labelledby` pointing at the existing `.card-theme` text node rather
  than re-deriving and re-escaping the theme name into an attribute a second
  time. A now-pointless `e.stopPropagation()` in the star's own click
  handler (originally needed only because the toggle listener sat on an
  ancestor) and a keydown-forwarding handler that existed only to give the
  old `role="button"` div Enter/Space activation (a real `<button>` gets
  that natively) were both removed as dead code the fix made unnecessary,
  not left behind as harmless leftovers.
- **`init_db()`'s DDL TOCTOU race closed with an advisory lock (2026-09-12).**
  Closes the item recorded 2026-08-23. That item's own recommendation was to
  leave the race unfixed unless `init_db()` was ever revisited for another
  reason — picked up on its own this time, a deliberate override rather than
  new information changing the cost/benefit case recorded there.
  `SELECT pg_advisory_xact_lock(hashtext('sector_momentum.init_db'))` now runs
  as the first statement inside `init_db()`'s existing transaction
  (`src/state.py`), before any of the 22 `IF NOT EXISTS` DDL statements.
  Transaction-scoped, so it releases automatically at commit/rollback — no
  matching unlock call needed. Chosen over the other option on record
  (retry-on-duplicate-object-error around every statement) because a
  duplicate-object error aborts the whole surrounding transaction in
  Postgres, so that path would have needed a `SAVEPOINT` around each of the
  22 statements individually; one lock closes the race for every current and
  future `IF NOT EXISTS` statement in the function at once. Pinned with
  source-order tests (`tests/test_state_init_db_lock.py`) rather than a live
  concurrency reproduction — driving two real overlapping sessions into the
  actual collision needs a second process/thread plus timing control that
  would dwarf the fix it's proving, and this repo already has behavioral
  init_db() coverage against a real database
  (`test_state_smoke.py`, `TEST_DATABASE_URL`-gated).

- **Stop-distance bar moved into its own "To stop" column** — the bar (and
  the breach chip with it) moved out of the theme cell into a dedicated
  trailing column, 2026-09-12. The original spec chose inline placement
  explicitly, citing ripple into `colspan`, `renderMobileCards()` and
  sorting; re-checked before doing this and that reasoning was partly
  overstated — **every `cells[N]` read in the codebase indexes 0 or 1**
  (rank/name, at the row's start), so a column appended last shifts no
  consumer. Real cost was six files of append-at-end edits. The gain is the
  point of the feature: inline, each bar started after a variable-length
  theme name, so no two were comparable; aligned in a column, "which holding
  is closest to stopping out" is answerable at a glance. The chip moved with
  the bar because the two are one mutually-exclusive status slot — leaving
  it behind would blank the column on breached rows, the rows it matters
  most for. Deliberately NOT sortable: the values are written client-side
  after render, only for the reader's own holdings, so no bake-time sort key
  exists. Accepted cost: the column is empty for guests, for readers without
  stop-loss alerts on, and for any theme they do not hold — judged
  acceptable since `Rank Δ` is already mostly empty in the same table.

- **Scan-digest banner removed** — the "New in Top 5 / Biggest gains /
  Biggest drops" strip above the leaderboard (`#scan-digest-banner`,
  `dashboard/assets/scan-digest.js`), collapsed by default behind a
  more/less toggle. Removed 2026-09-12 as not pulling its weight: the two
  hidden clusters duplicated the dedicated **Movers** tab, which charts the
  same rank movement properly, and "New in Top 5" partly overlapped the
  summary strip's own **In the buy band** cell. Being collapsed by default
  meant the one cluster it did show was the least differentiated of the
  three. Deleted whole rather than trimmed: the 126-line module, its
  markup, script tag, CSS (`_tables.css.j2`, `_responsive.css.j2`), the
  `build.py` asset copy, three Swedish keys (`digest_new_top5`,
  `digest_gains`, `digest_drops`) and its tests. `dashboard/digest.py` is a
  DIFFERENT thing and stays — it supplies `todays_read`, the summary
  strip's "X leads the board" line.

- **"SELL LINE" divider row renamed to "HOLD BAND ENDS"** — investigated
  2026-09-12 (the flagged item asked whether the row did anything at all).
  Findings: the row itself is inert — nothing keys off its existence, and
  the only code reading it back is `renderMobileCards()`, projecting it into
  the mobile card list. But its *position* is live (`Rescore.exitRank(h,
  universeSize)`, so it moves with the horizon preset), and the exit-rank
  concept behind it is load-bearing (drives `setupForRank`'s Exit badge and
  `selectBook`, with Python/JS parity tests). Kept rather than removed for a
  reason the investigation surfaced: on the deployed page the per-row Exit
  badge reaches neither audience most at risk of misreading the table. A
  guest gets no badge at all (`badgesVisible()` is false while
  `BADGES_GATED`, which `build.py` sets from `lag_active`), and a signed-in
  reader holding nothing gets none either (`badgeForRank` returns null when
  `!isHeld` outside the entry band). For both, this line is the only place
  the hysteresis band appears in the table, so deleting it would make "two
  lines, not one" invisible in the product to exactly the readers the
  beginner deck's Card 2 is written for. (Note the two gates are distinct:
  on an *ungated* local build a guest does see plain-band Exit badges via
  `setupForRank`, so the holdings gate alone is not what makes this line
  load-bearing — `BADGES_GATED` is.) Fixed the
  copy instead: "SELL LINE / a holding that falls past rank N is sold" became
  "HOLD BAND ENDS / a holding past rank N is sold at the next review". Naming
  the zone stops ranks `top_n+1..exitRank` reading as a weaker *buy* tier
  (they are hold-if-owned, buy-nothing — `selectBook` buys only while
  `free = top_n - keepCount > 0`), and "at the next review" removes an
  overclaim: nothing here sells anything, and the rule only evaluates on the
  review calendar. i18n key `band_sell_line` renamed to `band_hold_ends` so
  it doesn't outlive the wording it described; Swedish updated to match
  ("hållband slutar", using this file's established "granskning" for review).

- **Stop-distance indicator** — a fill bar beside a starred, stop-loss
  opted-in position showing how close it is to its trailing stop, shown
  wherever the position hasn't breached yet (the existing red chip still
  wins once it has — never both). The bar's proportional fill and the
  number beside it are deliberately decoupled: the number is always the
  real drawdown from peak, in the same unit the breach chip already uses,
  so it never drops at the exact instant a position actually breaches. Live
  every scan via a new `position_stop_distance` table (upserted, unlike the
  existing breach latch), reusing the exact drawdown `evaluate_stop` was
  already computing and discarding for every not-yet-breached position.
  Fill colour follows the theme via `color-mix()`, never hardcoded hex.
  Spec: `sector_momentum-notes/specs/2026-09-11-stop-distance-indicator-design.md`.

- **Beginner "how this works" walkthrough deck** — a four-card carousel
  (when to buy in, the buy/sell lines, the review period, the stop-loss)
  teaching a first-time reader the essentials before they touch the
  leaderboard. Auto-shows once on first visit, sequenced after the
  existing sign-in gate modal so the two never collide; reachable
  afterward via a permanent "New here? Start here" footer link, and
  cross-linked with the full Methodology modal in both directions.
  Content derives from the tab-guide prose rather than duplicating it
  fresh; the buy-band size and stop-loss percentage are read from a live
  build-time context value (mirroring the existing `exit_rank_today`
  pattern) rather than typed as literals, so they can't silently drift
  from the shipped config the way an earlier illustration already had
  (see the two related findings below). English only for now — Swedish
  deliberately deferred, same reasoning as the methodology modal's own
  existing carve-out. Spec:
  `sector_momentum-notes/specs/2026-09-09-beginner-walkthrough-deck-design.md`.

- **Trailing stop-loss on held positions** — a theme you hold that closes 12%
  below its peak since you starred it now notifies you once and is marked on
  the leaderboard. Threshold picked by a 9x2x2x2 sweep (nine thresholds, both
  presets, 70 and 100 bps, two disjoint windows): cost level reorders nothing,
  the effect decays smoothly to baseline, and 8% is where it turns negative
  (`long` on 2022- earned 19.6% against a 20.6% no-stop baseline). 12% over
  the marginally better-scoring 10% for margin from that cliff, since the live
  rule runs on star dates rather than the model entry dates the sweep
  measured. Latching (fires once; unstarring clears it via the
  `position_stops` FK cascade), opt-in per user via `alert_prefs
  .stop_loss_since`, and never auto-unstars. Spec:
  `sector_momentum-notes/specs/2026-09-07-live-trailing-stop-loss-design.md`.
  **Post-merge manual step: run `scripts/position_stops_migration.sql` and
  `scripts/stop_loss_pref_migration.sql` in the Supabase SQL editor.**

## Market Context chips replaced with 1M/12M performance vs ACWI (2026-09-05)

The SPY/VIX chips described a market the reader doesn't trade. Cell C now
shows the selected horizon's excess return over ACWI across two windows,
read from the backtest equity curve that already existed — no new
computation, no new fetch.

**Two windows, not one, deliberately.** The window picks the story: measured
2026-09-05, `medium` read +1.2pp over 1M, −11.2pp over 3M, and +32.2pp over
12M — a 43pp swing in narrative from window choice alone. Showing both 1M
and 12M costs no more than one and makes their disagreement visible, rather
than inviting the reader to over-update on an arbitrary framing.

**An earlier draft proposed the full-history CAGR here and was rejected:** a
figure that never changes between builds is wallpaper in a daily-read strip,
and it answers a trust question that already has a home in the Backtest tab.

**The trap this could have shipped with:** `engine.py` appends one calendar
date past the final rebalance, so the curve's last point is a stub. Index
arithmetic gives a one-day return rendered labelled "1M" (−2.0% instead of
+1.2pp). Windows are anchored by date, and
`test_window_excess_anchors_by_date_not_by_index` pins it.

Staleness is surfaced rather than hidden — `summary.json` refreshes only on
a manual `backtest.py` run, so past 35 days the chips show the as-of date
inline instead of silently disappearing.

Also removed: `dashboard/macro.py` and its fetch, the header's duplicate
chip block (the Sentiment page needed no replacement — `markLive()` never
fired there), the VIX-band CSS, and the dead `macro_*` /
`market_context_*` i18n keys.

Spec: `sector_momentum-notes/specs/2026-09-05-strategy-track-record-chip-design.md`

## Remaining Swedish translations filled in (2026-09-05)

Closes the "Untranslated dashboard strings" item (the fourth gap, trend words,
shipped earlier the same day — see below). Copy filled in on the explicit
basis that it can be corrected later rather than blocking on getting it
exactly right first time:

- **`bt_horizon`** → "Horisont", **`bt_policy`** → "Regel" — new words, chosen
  to match the Backtest table's existing tone (`bt_window` "Period",
  `bt_maxdd` "Max nedgång").
- **`bt_trades`** → "affärer/år", **`bt_hold`** → "medianinnehav" — reused
  verbatim from `hz_trades`/`hz_hold` (`_core.js.j2`), the identical concepts
  already translated for the horizon selector, rather than picking separate
  words for the same thing.
- **`note_sentiment`** given its own `SV` entry ("Sentimentvikt påverkar
  endast topplistans rangordning.") for the RRG/Movers/History tab note.
  Deliberately **not** reusing `_sentiment.js.j2`'s `SV_HTML` entry of the same
  name — that one is a different piece of copy (the Sentiment page's alpha
  notice, carries `<strong>` markup) for a different surface. Two concepts
  sharing one key name, kept apart by dictionary (`SV` vs `SV_HTML`), which
  the guard's per-dictionary checking (see below) treats as fully separate.
- **`lastScan`** → "Senaste skanning:".

`tests/test_i18n_coverage.py`'s `_KNOWN_BROKEN` emptied back to `set()` now
that nothing is deliberately broken; the "no stale entries" test would have
failed had any of the four not actually been fixed.

**Verified live**, not just by the guard: rebuilt the dashboard and confirmed
in-browser that all four render correctly in Swedish (Backtest headers,
all three sentiment tab notes, and `lastScan` via direct `applyLang()`
exercise, since it's injected at runtime rather than baked), and that English
still round-trips correctly. Full suite: 1346 passed, 19 skipped — unchanged,
since this is dictionary content, not new test functions. Clean console.


## Leaderboard trend words now translate (2026-09-05)

Fixes the first of the four gaps in "Untranslated dashboard strings" (see
Queued, trimmed to the remaining three). The leaderboard's Trend column
(`.traj-word` — surging/rising/flat/falling/sliding) had **no i18n path at
all** on any of its three render sites: the baked initial HTML
(`index.html.j2:326`, sourced from `TRAJECTORY_WORDS` in `dashboard/rows.py`),
the client-side rescore repaint (`index.html.j2`'s `updateRows()`), and the
signed-in upgrade (`auth.js`'s `renderLatestRows()`) — both of the latter via
the identical `TRAJECTORY_WORDS` map in `rescore.js`. All three read a
hardcoded English word and wrote it as plain text with nothing to translate.

**The fix reuses the page's existing mechanism rather than adding one.**
Tracing all three call sites showed each already triggers a full
`window.applyLang()` pass immediately after building the word into the DOM —
`updateRows()` ends by calling `applyHorizonBadges()`, which calls
`applyLang()` at its own tail; `upgradeLeaderboard()` calls `applyLang()`
directly after `renderLatestRows()`. So the fix is three `data-i18n` additions
and nothing else: the baked span, `trajBadgeInner()` (given a new optional
`state` parameter, defaulting to no attribute so its other 2-argument caller
in `test_dashboard_js.py` is byte-for-byte unchanged — verified directly under
Node), and `trajBadgeHTML()` forwarding the `state` it already received.
Confirmed live: `data-i18n="trend_word_strong_up"` etc. now renders correctly
translated in both English and Swedish, immediately, with no new call to wire
up.

**Word choice: reused the Badge scorecard's existing vocabulary rather than
inventing new Swedish.** `badge_rising_fast`/`badge_rising`/`badge_flat`/
`badge_falling`/`badge_falling_fast` already translate the identical five
trajectory states for a different surface (the Badge scorecard's historical
performance table) — "Stiger snabbt" / "Stiger" / "Flat" / "Faller" /
"Faller snabbt". The new `trend_word_*` keys reuse those exact words rather
than choosing separate ones for `surging`/`sliding`, keeping the two surfaces
consistent instead of saying the same thing two different ways.

**Guard extended**, not bypassed: `tests/test_i18n_coverage.py`'s
`_DYNAMIC_ATTRS` now covers both new dynamic forms (the Jinja
`trend_word_{{ row.trajectory_state }}` and the JS-string
`trend_word_' + state + '`), each mapped to the five keys. Verified by
deliberately deleting one of the five keys and confirming the suite goes red,
same discipline as every fix to this file so far.

**Verification:** `pytest` — 1346 passed, 19 skipped, unchanged from before
this fix (no new test functions, only new `_DYNAMIC_ATTRS`/dictionary
entries). All 156 `test_dashboard_js.py` tests pass unmodified. Confirmed
directly under Node that `trajBadgeInner`/`trajBadgeHTML` produce the new
attribute only when a state is passed, and produce byte-identical output to
before when it is not.

## Dead i18n keys removed — 14 orphaned Swedish strings, plus a guard (2026-09-03)

Follow-on sweep of the dashboard JS/i18n/CSS surface. **JS functions came back
clean** — all 174 definitions across `dashboard/assets/` and the template
inline scripts are referenced — and **CSS came back clean** too: all 8
apparently-unused classes are built dynamically (`chip-{{ vix_band }}`,
`etf-match-{match}`, `badge-{{ health_badges.x }}`).

**Removed — superseded by the review-panel rebuild:** `review_due`,
`review_next_label`. The panel reads `rp_review_due` / `rp_next_review`, which
carry identical Swedish values.

**Removed — left by the theme/sector rename and the leaderboard restructure:**
`segment_themes` (the live key is `segment_sectors`, which labels the button
"Teman"), `col_theme` (live key `col_sector`), `note_themes`, `themes_empty`,
`col_data`, `note_backtest_themes`, `bt_hitrate`, `bt_turnover`.

**Removed — four whole guide bodies from the two-cohort era** (~34 lines of
Swedish prose): `guide_body_rrg_themes`, `guide_body_drilldown_themes`,
`guide_body_movers_themes`, `guide_body_history_themes`. When themes were one
cohort of several, each tab had a themes-specific guide; the live keys are the
un-suffixed `guide_body_rrg` etc. **The first pass of this sweep missed all
four**, because its key parser only matched quoted values and these are
backtick template literals — the parser was fixed for the test but the sweep
was not re-run with it until code review pointed at them.

**A test was pinning two of them.** `test_swedish_has_the_new_review_strings`
asserted `review_due`, `review_done`, `review_next_label` on the rationale that
each "carries data-i18n" — true only of `review_done` since the panel rebuild.
Rerouted onto the three keys the panel actually reads.

### Six keys were deleted as dead, wrongly, and restored the same day

`badge_rising`, `badge_rising_fast`, `badge_flat`, `badge_falling`,
`badge_falling_fast`, `badge_no_badge` are **live**. `index.html.j2` renders
the Badge scorecard's first column as `data-i18n="badge_{{ row.badge_key }}"`,
assembled at render time from `_BADGE_ORDER` in `dashboard/badges.py`, so
grepping the templates for `badge_rising_fast` finds nothing. Caught in code
review before merge; restored with a comment at the definition site saying why
grep misses them.

**The verification that should have caught it was itself broken, which is the
more useful lesson.** The check ran in the browser as
`if (window.SV && !(k in window.SV))` — but `_i18n.html.j2` declares
`var SV = {}` inside a closure, so `window.SV` is `undefined`, the condition
short-circuited, and the loop tested nothing. It reported "0 missing" and that
clean result was quoted as evidence for the deletions. A green check that
cannot fail is worse than no check: same shape as the FinBERT failure that
rendered identically to a deliberate skip and went unnoticed for 10 scans.

**Guard added** — `tests/test_i18n_coverage.py`, three static tests, no
browser. It checks the two dictionaries **separately**, because
`_i18n.html.j2` resolves `data-i18n`/`-aria`/`-title` from `SV` but
`data-i18n-html` from `SV_HTML`; merging them hides a real class of bug. Any
attribute assembled at render time must be registered in `_DYNAMIC_ATTRS` with
the keys it can produce — an unregistered one **fails** rather than being
skipped, since silently skipping is precisely what made the badge keys look
dead. Confirmed to fail when the deletion is re-applied, rather than assumed
to work.

Writing it that way immediately found a third dynamic form nobody had listed:
`buildBandCutRowHtml()` builds `data-i18n="' + p.key + '"` and
`"' + eyebrowKey + '"` as a **JavaScript string at runtime**, so even a search
for Jinja's `{{` misses it. Its five `band_*` keys are now registered and
guarded.

**A second review pass found the guard's own scan was too narrow**, in a way
that mattered: it covered `data-i18n="literal"` attributes in templates only.
Two gaps followed from that, both closed the same day:

- **Wrong scope.** `data-i18n` is also written from `dashboard/*.py`
  (`breakdown.py`) and `dashboard/assets/*.js`, not templates alone.
  Widening the scan immediately surfaced `lastScan` — injected at runtime by
  `scan-history.js`, no Swedish entry anywhere — a real gap the first version
  of the guard could not have seen.
- **Wrong attribute form.** `setAttribute("data-i18n", X)` call sites were
  invisible to a regex expecting a literal `attr="value"` string. This left
  `BADGE_I18N`'s `badge_entry`/`badge_hold`/`badge_exit` — the leaderboard's
  actual Enter/Hold/Exit badges, reachable only via `index.html.j2`'s
  `badge.setAttribute('data-i18n', BADGE_I18N[kind])` — with **no guard at
  all**: deleting `badge_hold` left the full suite green. Fixed by matching
  both attribute forms and registering `setAttribute` sites carrying a
  variable in `_DYNAMIC_ATTRS`, same fail-loud rule as the Jinja and
  JS-string forms above.

A third pass found the dictionary parser itself never reset which
`Object.assign` block it was inside at a block's closing `});`, so a
key-shaped line after one block could be misattributed to it — and that the
bundle list should come from `_i18n.html.j2`'s own `{% include %}` lines, not
a directory glob, so a bundle written but never wired in cannot read as
"defined." Both fixed; each fix was verified by deliberately reintroducing the
bug it closes and confirming the suite goes red, not assumed to work.

**Three pre-existing gaps ended up frozen in `_KNOWN_BROKEN`** so they cannot
grow, and logged in Queued rather than fixed here: `bt_horizon`, `bt_policy`,
`bt_trades`, `bt_hold` have no Swedish entry at all; `note_sentiment` is
defined in `SV_HTML` but requested via plain `data-i18n`, so three tab notes
render English; and `lastScan` above. The test also fails if a frozen entry
starts resolving without being removed from the list.

**Left alone deliberately:** `switchCohort()` and its `<select>` are
unreachable — `cohorts()` hardcodes a single THEME cohort so
`{% if cohort_list | length > 1 %}` never fires — but the template comment
keeps the markup on purpose so a second cohort needs no template change.
Documented intent, not an oversight.

## Dead-code sweep — 7 orphans removed, most from the sector retirement (2026-09-03)

Follow-on from removing `save_theme_scan` (below): an AST sweep of all 289
top-level definitions in production Python for functions with zero non-test
references. Everything found is deleted here, and the sweep now comes back
clean.

**Orphaned by `1ff80d8`** (retire sector cohort, 2026-08-05) — the same commit
that stranded `save_theme_scan`. It deleted the driver
`scripts/walkforward_weights.py` but left its libraries behind:

- `src/backtest/walkforward.py` (136 lines) + `tests/test_walkforward.py`
  (13 tests) — reachable only from its own tests; `src/backtest/__init__.py`
  is empty and `backtest.py` imports just `replay`/`engine`/`results`.
- `src/backtest/regime.py` (50 lines) + `tests/test_regime.py` (7 tests) —
  same situation, from the regime-conditional-weighting spike.

Both were **research** code, not accidents: the walk-forward question was
answered and recorded as PARK ("walk-forward selection never beats fixed
0.50/0.50", 2026-07-26), with findings written up in the notes repo. The
conclusion survives there; only the implementation is gone, and git has it if
the question ever reopens.

**Redundant THEME wrappers**, left over from cohort unification once
`DEFAULT_REGIONS = (THEME_REGION,)` made the general readers theme-scoped:

- `get_theme_signals_for_latest_scan` — `build.py` uses the general
  `get_signals_for_latest_scan`.
- `get_theme_rrg_history` — `build.py` calls `get_rrg_history()` directly.

Their sibling `get_theme_scan_history` is **live** (`src/alerts.py:211`) and
untouched.

**Small leftovers:**

- `backup_database()` — the legacy local-CSV backup *writer*, superseded by
  `backup_to_storage`. Had zero tests as well as zero callers. Its sibling
  `restore_database()` is still used by `restore.py` and stays.
- `load_universe()` (`src/data/prices.py`) — both real callers
  (`scan.py`, `dashboard/build.py`) open `universe.yaml` themselves.
- `compute_rs_slope()` — the pipeline only uses `latest_rrg`; not dispatched
  by name anywhere either.

**Coverage kept rather than dropped.** Two tests were rerouted instead of
deleted, since they cover shared machinery rather than the removed functions:
the `_latest_scan_query` ORDER BY regression (earned by a real production
ordering bug, 2026-08-02) now runs against `get_signals_for_latest_scan`, and
`test_theme_readers_exclude_sector_rows` keeps its region-filter assertions via
the surviving `get_theme_scan_history`.

Also removed the imports the deletions orphaned (`yaml` in `prices.py`, `numpy`
in `relative_strength.py` — `compute_rs_slope` was its only user) and the
`.gitignore` rules for research output whose generator scripts no longer exist.

Net: 1367 → 1343 tests (24 removed, exactly the count of the deleted tests),
19 skipped unchanged.

## `save_theme_scan` removed — orphaned since the sector cohort was retired (2026-09-02)

Dead code, found incidentally while fixing a stale docstring on it (see the
stale-reference entry below). No production caller since `1ff80d8` ("retire
sector cohort from scan, backtest, reports and config", 2026-08-05), which
deleted both the import and the call from `scan.py`.

**Why it existed and why it stopped mattering.** It was the theme half of the
two-cohort era: sectors persisted through `save_scan()`, themes through
`save_theme_scan()`. Cohort unification (PRs 1-5, 2026-08-01→04) made the
shared `scores`/`signals`/`sentiment_signals` tables the single source of
truth, with this function dual-writing `region='THEME'`. Retiring the sector
cohort then left themes as the only cohort, so `scan.py` called `save_scan()`
directly and this path was simply left behind.

**It was not a pure duplicate** — it stamped `region=THEME_REGION` (where
`save_scan()` requires `region` to already be a column) and renamed sentiment's
`theme` → `gics_sector`. Both were reimplemented inline at the call site
(`scan.py:238-242`) rather than reused, so the logic lived in two places and
only the `scan.py` copy ever ran. That copy is covered by
`tests/test_theme_sentiment.py`, so deleting this lost no live-behaviour
coverage.

**Tests:** removed the six `save_theme_scan` tests and their three exclusive
helpers from `tests/test_theme_state.py` (its ~13 reader tests and the
`_FakeConn`/`_FakeCursor` harness they share are untouched). Rerouted
`test_same_day_rerun_leaves_one_set_of_theme_rows` in `tests/test_state_smoke.py`
onto `save_scan`, preserving its replace-don't-duplicate coverage on the path
that actually ships.

`scripts/theme_tables_drop.sql`'s mention is left alone — it is a historical
account of how rows reached the shared tables, and still true.

## Review panel no longer leaks guest-inappropriate controls (2026-09-02)

Fixes both bugs found 2026-08-31 and verified live as a signed-out guest. The
panel's *intent* (guest sees a bare date, no book-specific controls) was
already correct; these were two independent implementation slips leaking
signed-in-only controls anyway.

1. **CSS specificity.** `.rp-lock { display: inline-flex; ... }` in
   `_tables.css.j2` beat the UA `[hidden] { display: none }` rule —
   `renderReviewPanel()` correctly set `lockWrap.hidden`, but the "Lock book
   until the review" checkbox rendered anyway. Fixed with an explicit
   `.rp-lock[hidden] { display: none; }` override, following the same
   pattern already used for `.filter-group[hidden]` and four other
   `display`-bearing classes in this codebase.
2. **JS ordering.** `renderReviewPanel()` set `doneBtn.hidden = !status.due`
   before the guest early-return, so the `Done ✓` button unhid for guests
   too whenever a review was due. Fixed by defaulting `doneBtn.hidden = true`
   up front and only setting it from `status.due` after both early returns
   (stale calendar, guest) — so it unhides only once a real book exists.

Verified live in the built dashboard as a signed-out guest on a day with
`status.due === true` ("Review due · Aug 31"): both `lockWrap` and `doneBtn`
now report `hidden === true` and `getComputedStyle(...).display === "none"`,
and the panel visually shows only the bare due-date line.

## `long` moved to a bi-monthly cadence — the presets finally differ (2026-09-02)

Closes *Re-sweep TOP_N/BUFFERS under the fractional band scheme* (split off
2026-08-31), and fixes the complaint that drove it: `medium` and `long` were
too similar. Both were monthly, so switching preset changed the hold band but
handed the reader the **same review date** — the one thing a horizon choice
should visibly change.

**One field moved:** `long.rebalance` M -> 2M. `top_n` (5) and `buffer_frac`
(0.444444) are unchanged, so the band is identical and `exit_rank` is still 13
at 18 themes.

Full-history artifact (2008-2026), `long` before -> after (before-figures
re-read from the pre-change committed artifact, not retyped from memory):

| | CAGR | Sharpe | max DD | trades/yr | median hold |
|---|---:|---:|---:|---:|---:|
| M/5/8 (was) | 12.1% | 0.70 | -38.1% | 10.5 | 182d |
| **2M/5/8 (now)** | **15.2%** | **0.78** | **-36.1%** | **6.5** | **303d** |

`medium` is unchanged mechanism, ~20.5 trades/yr / 92d both before and after
(small day-to-day drift from fresh price data, not from this change).
Churn separation goes 1.96x -> **3.15x**, hold separation 1.95x -> **3.29x**,
and the review calendars now actually diverge: medium monthly, long every
other month (verified in the built page — long's dates are a strict subset of
medium's, so the cadences nest rather than drifting past each other).

**The max DD column above is mostly a sampling artifact, not a real risk
reduction — do not read it as "this preset got safer."** `max_drawdown` runs
on the rebalance-sampled equity curve, and 2M has half as many sample points
as M over the same span. Verified directly: sub-sampling `medium`'s own
UNCHANGED curve to every other point (no strategy change at all) moves ITS
reported max DD by +1.85pp (-47.58% -> -45.74%) — almost the entire +2.0pp
`long` shows here. The true peak-to-trough excursion between two 2M sample
points is real and simply isn't captured at this sampling frequency. CAGR and
trades/yr are unaffected (they don't depend on path granularity); Sharpe
plausibly is affected in some direction by the coarser return series but
wasn't isolated the same way, so treat it as directional evidence, not a
clean number.

**Why `long` slowed instead of `medium` speeding up.** A sweep of every
sub-monthly cell — W, 2W, and a purpose-built 3W cadence added for the
question — over two DISJOINT windows (2019-2021, 2022-) found 96 cells live
on both and **zero** that beat `medium`'s M/4/5 on both. 3W is not a middle
ground: it is worse than 2W, not between 2W and M. Faster review is not
available on this universe at this cost. 3W is NOT in the shipped
`REBALANCE_FREQS`/`scripts/horizon_sweep.py::CADENCES` — it was added
temporarily to answer this question and reverted; reproducing that specific
part of the sweep needs re-adding it the same way (a two-line, two-file
change, see git history around this commit for the exact diff) rather than
being rerunnable from `scripts/horizon_sweep.py --start ...` as shipped.

**A real, previously-latent bug shipped alongside this**, found and fixed in
review before merge: `src/backtest/replay.py::forward_rebalance_dates` (the
client-facing calendar `review_dates` reads, separate from the backtest's own
`rebalance_dates`) anchored its every-Nth-period thinning at `since` (the
build date) rather than a fixed epoch. Harmless for every step=1 cadence ever
shipped (W, M, Q — `[::1]` is a no-op), but `long`'s new 2M is the first
step=2 preset, and its phase — which months count as "on" — silently flipped
depending on which day CI happened to rebuild: `since=2026-09-02` gave the
reader Aug/Oct/Dec/Feb, `since=2026-09-05` (3 days later) gave Sep/Nov/Jan/Mar,
a disjoint calendar. Fixed by anchoring at `FETCH_START`, the same epoch
`rebalance_dates` already uses — now stable across build dates and matches
the phase the backtest actually measured (verified: both produce 2026-01-30,
03-31, 05-29, 07-31, 09-30, 11-30 for 2M).

**Known cost, accepted:** `long`'s Sharpe on the 2019-2021 window falls
1.34 -> 1.07 for flat CAGR there (31.8% -> 31.0%, inside the ~2.2pp noise
floor) — same return, bumpier ride on that window. The 2022- window and the
full history both improve on return, Sharpe and churn; max DD's apparent
improvement is caveated above.

**Two tests were deliberately overturned**, not deleted:
`test_presets_share_one_cadence` -> `test_presets_do_not_share_a_cadence`, and
`test_shipped_presets_agree_on_review_dates` ->
`test_shipped_presets_have_distinct_review_calendars`. The old rule's real
concern — a faster-cadence preset trading LESS than the slower one — is now
pinned directly and generically by the new
`test_the_faster_cadence_preset_is_not_the_lower_churn_one`, which derives
cadence order from `REBALANCE_FREQS` rather than hardcoding which preset is
faster.

## `long`'s horizon chip now reports live churn, not a stale config figure (2026-08-31)

Closes *`long`'s published churn figures understate what the reader will
actually trade* (code review, 2026-08-30). Rather than re-sweeping
`TOP_N`/`BUFFERS` and re-publishing a fresh but still-static number in
`config/weights.yaml`, `Horizon` no longer carries `cagr`, `trades_per_year`,
or `median_holding_days` at all — those three fields are removed from the
dataclass entirely, not defaulted to `None`. `dashboard/build.py` now wires
the horizon chip to read them live from `backtests/summary.json` instead, the
same artifact the Backtest tab was already sourcing its own numbers from, so
the chip and the tab can no longer disagree with each other or drift out of
sync with whatever the universe actually did.

The preset-ordering risk this item flagged — a fair re-measurement making
`long` churn *more* than `medium`, inverting the chip's implied ordering —
was checked against the regenerated data rather than assumed away:
`medium` runs 20.6 trades/yr with a 92.0-day median hold, `long` runs 10.5
trades/yr with a 182.0-day median hold. The ordering holds. No re-sweep or
preset re-selection was needed or done — `top_n`/`buffer_frac` are unchanged
for both presets; this was purely a matter of the chip reading a live number
instead of a stale one.

## Health panel now names which theme is missing and why, for all three causes (2026-08-31)

Closes *Health panel has no signal for themes missing for reasons other than a
stale as-of drop* (code review, 2026-08-23). A new `dropped_themes` JSONB
column on `scans` replaces the "one dedicated column per cause" pattern that
note flagged: `{theme name: reason}` pairs are written for every theme the scan
drops, covering all three known causes — `prices_failed` (ticker fetch
failed), `asof_dropped` (dropped by `align_cohort_asof` for lagging the
cohort's as-of date), and the previously untracked `signal_calc_failed`
(`compute_signals_for_sector` returned `None` despite the ticker being present
in `prices`, e.g. insufficient history for a signal calculator). A scan that
loses a theme to reason 3 now shows up in the health panel instead of reading
clean on all existing badges.

This also fixes a second, independently useful gap alongside the primary one:
the panel previously showed only *counts* for the two already-tracked causes,
never which theme. The footer's new "Missing" line names every dropped theme
next to its reason (`fetch failed` / `stale as-of` / `signal calc failed`),
sourced from the same column, and stays invisible when nothing was dropped.

Historical scan rows are unaffected — `dropped_themes` is `NULL` on every scan
taken before this shipped, and the health panel/footer treat a missing or
`None` value as "nothing dropped" rather than erroring.

See `sector_momentum-notes/specs/2026-08-31-health-panel-dropped-themes-design.md`.

## Fractional hysteresis band — the hold band scales with the universe (2026-08-31)

Closes the "Consider a fractional band" remainder of *The backtest's early
years cannot exercise the hold band at all* (2026-08-26/30). `buffer` — an
absolute rank count — is replaced by `buffer_frac`, a fraction of the scored
universe: `Horizon.exit_rank(universe_size)` now resolves
`top_n + round_half_up(buffer_frac * universe_size)` fresh at every point of
use (backtest simulation, live badge/alert gating, the alerts-horizon modal,
`scripts/horizon_sweep.py`'s own grid) instead of reading a number baked in at
whatever universe size happened to exist when the preset was picked. The two
shipped presets' `buffer_frac` values (`medium` 5/18, `long` 8/18) were chosen
to reproduce today's exit ranks exactly, so the migration is a no-op at
rollout — only future universe growth diverges from what absolute ranks would
have done, which is the whole point: the band no longer needs manual retuning
every time a theme is added or removed.

**Explicitly out of scope at the time:** a re-sweep of `TOP_N`/`BUFFERS`
under the new fractional grid. Since resolved (2026-09-02, see Done): the
re-sweep ran over two disjoint windows and every cadence, and moved `long`
to a bi-monthly cadence — `top_n`/`buffer_frac` were left where this
migration put them.
Separately, and already resolved (2026-08-31, see Done): the *display*
half of the staleness this paragraph originally marked PROVISIONAL —
`config/weights.yaml` no longer publishes cagr/trades_per_year/
median_holding_days at all; the horizon chip reads them live from
`backtests/summary.json` instead, so a re-sweep decision no longer needs
to race a display deadline.

See `sector_momentum-notes/specs/2026-08-30-fractional-hysteresis-band-design.md`.

## The backup bucket now prunes itself after every successful upload (2026-08-30)

`backup_to_storage` uploaded a full DB zip before every scan and nothing ever
deleted one. Not urgent — measured 2026-08-30 at 8.5 MB, ~0.85% of the 1 GB
free tier, modeled ceiling ~2028-06 — but the fix was already fully specified
in the queued item (retention tiers + `delete()` in the storage client), so
built it now rather than waiting for it to become urgent.

**Shipped:**

- `src/storage_backup.py::delete(names, bucket)` — the Storage API's
  bulk-delete contract (`DELETE {base}/storage/v1/object/{bucket}` with
  `{"prefixes": names}`, the same shape storage-js's `remove()` uses). A no-op
  for an empty list — never sends the request, so nothing can ever ride on an
  empty selector meaning "everything" at the API layer.
- `src/backup.py::select_objects_to_prune(names, now)` — pure, no network:
  keep every backup within `RETENTION_DAILY_DAYS` (14) of `now`; beyond that,
  the newest one per calendar week for `RETENTION_WEEKLY_WEEKS` (8) weeks;
  beyond that, the newest one per calendar month. A name it cannot parse as
  `backup_<ts>.zip` is never a deletion candidate, however old the rest of the
  bucket looks — fails safe on anything foreign in the bucket (the retired
  `trends-cache` bucket's contents, if ever mixed in, or a manual upload).
  22 tests, including the boundary-exactness of the daily cutoff, that
  duplicate-scan-day backups are ALL kept inside the daily window (not
  deduped — see the sibling item below), and that a full year of daily
  backups collapses to under 40 kept objects.
- `src/backup.py::prune_storage_backups()` — lists, selects, deletes. Wired
  into `scan.py` in an `else:` clause after a successful `backup_to_storage`
  call, never before and never on a failed upload — the item's own rule:
  "the whole point is that a backup exists at every instant." A prune failure
  logs its own distinct warning rather than being folded into "Pre-run backup
  failed," since the backup this run needed already landed by the time prune
  runs; a prune failure is stale-object cleanup falling behind, not a backup
  problem.
- Fixed 10 existing `test_scan_smoke.py` tests that would otherwise have
  logged a spurious `SUPABASE_SERVICE_KEY is not set` warning on every run
  once wired in (the new prune call fires whenever those tests' mocked
  `backup_to_storage` succeeds) — mocked `prune_storage_backups` alongside,
  matching the project's "test output should be pristine" convention.

**Not verified against the live bucket in this session.** No
`SUPABASE_SERVICE_KEY` on this machine (it's CI-only, same constraint noted
when this item was first measured), so `delete()`'s exact request shape is
implemented per Supabase's documented bulk-delete contract but was not
exercised against production. The retention *selection* logic — the
consequential half, deciding WHICH objects are even candidates — is
exhaustively unit-tested and needs no network. Worth watching the first live
prune's log line (`Pruned N old backup(s) from Storage: ...`) after this
ships, the same way the restore drill's first live run was watched.

## Rescore path no longer flattens the Trend badge to a bare glyph (2026-08-30)

Found while re-measuring the 2026-08-09 audit's badge/trend P1 (see Done,
2026-08-22). Was dormant, not live — recorded so it wasn't rediscovered from
scratch, now fixed.

`updateRows()` in `dashboard/templates/index.html.j2` did:

```js
if (traj) { traj.className = "traj-badge traj-" + r.trajectory_state; traj.textContent = r.trajectory_label; }
```

`textContent` replaces the badge's children, destroying the
`<span class="traj-glyph">` / `<span class="traj-word">` pair every other
builder emits — the badge survived as a bare `↑` with no word, stripping the
tooltip too.

**Fix, per the queued suggestion:** extracted `Rescore.trajBadgeHTML(state,
label, word)` and `Rescore.trajBadgeInner(label, word)` in `rescore.js`,
shared by the two JS builders (`auth.js`'s `trendInner`, which used to build
it inline, and `updateRows()`, now via `.innerHTML = trajBadgeInner(...)`
instead of `.textContent =`). Along the way found a second, related bug in the
same code path: `rescore()`'s returned object never included
`trajectory_word` at all (only `label`/`state`), so even a correctly-written
two-span fix would have rendered an empty word. Both fixed together — they're
the same bug wearing two faces.

**Not fully consolidated, and said so rather than overclaimed.** Confirmed
with `node` that the count of real emitters was 2 JS builders, not the "four
builders" the queued item guessed — `scan-history.js` deliberately renders no
trend badge at all (a past scan never had one) — but `index.html.j2`'s Jinja
loop (the server-rendered badge every visitor sees before any JS runs) still
hand-writes the identical markup independently, in HTML, and was NOT folded
into the shared function. Two sources of truth remain, not one. (Also
corrected in the same pass: `dashboard/rows.py` was misidentified as a third
builder in this item's original text — it emits no such markup at all;
checked directly.)

Verified live in a real browser (Playwright, `tests/test_trend_badge_rescore.py`)
by rendering with the sentiment-ranking control force-enabled — its only
current caller, still withdrawn in production — and toggling it: confirmed
BOTH spans and the tooltip survive a real rescore, and confirmed the test
actually catches the regression by re-running it against the pre-fix
`textContent` code (2 of 3 tests failed, as expected).

**Code review found a second, live-verified bug in the same function**:
`updateRows()` repainted the badge but never updated the row's `data-trend`
attribute, which `_matchesTrend()` reads for the Trend filter chips — so a
reader with a filter active could see a rescored badge disagree with what the
filter showed or hid. Fixed (`tr.dataset.trend = r.trajectory_state`),
confirmed the added regression test fails without the fix and passes with it.
Also fixed: `_rescore_traj_badge_source()` (a review-flagged test helper) used
to recover `rescore.js`'s markup by slicing source text rather than running
it — inconsistent with `test_rescore_parity.py`'s own Node-driven pattern in
the same PR, and fragile to reformatting. Now runs the real functions under
`node` instead.

7 new Playwright/parity tests total, 3 existing source-text tests updated to
follow the shared-function indirection rather than expecting the markup
inline in `auth.js`.

Still dormant: `sentiment_ranking_enabled` is `False` in production, so this
fix has no live effect until *Restore the sentiment blend control* (still
declined pending its own forward-return validation) ships. [That control was
discontinued and removed on 2026-10-12, so this fix and its code went with it.] Diffed a build
before/after against `main`: the only differences are the changed `updateRows`
source itself (now dead code on this path) and the cache-busting hashes that
follow from it — every server-rendered row's `.traj-badge` markup is
unchanged, confirming the always-live path was not touched.

## UCITS monitor: FX-adjust the diff, add correlation/tracking error (2026-08-30)

Found the same day `scripts/ucits_tracking_monitor.py` shipped (see Done
below), while its PR was still open — fixed before merge rather than as a
separate follow-up.

**The FX bug.** The shipped design decision ("compare in each listing's own
currency — a return is dimensionless, no FX rate needed") does not hold for an
unhedged fund: a EUR-quoted UCITS fund holding USD assets has EUR price ≈ USD
NAV × EUR/USD, so a PERFECT tracker still shows a raw return gap equal to the
FX move. Measured impact the day it was found: **+0.1pp**, uniform across every
pair, because EUR/USD moved only −0.5% over the trailing year — the shipped
numbers were fine by luck (a quiet FX year), not by method. `diff_*` now
FX-adjusts the UCITS side to USD (`fx_adjust_to_usd`, fetching `EURUSD=X`
through the existing `fetch_prices` path) before subtracting, so a future
15%-FX year does not read as every UCITS equivalent breaking at once. The
`US`/`UCITS` columns still show each listing's own native-currency return,
unconverted, for the reader — only `diff` changed. A missing FX fetch degrades
gracefully to the old (raw, unadjusted) behavior with a `⚠` in the report
rather than aborting.

**The metric upgrade.** Weekly-return correlation and annualized tracking
error (both FX-adjusted, both standard industry definitions) added as report
columns. Verified against the monitor's first live pull that they order the
hand-assigned `match` labels correctly where the realized-gap metric did not:

| match | median correlation | median tracking error | median \|realized-gap\| (old metric) |
|---|---:|---:|---:|
| `exact` | **0.93** | 9.0% | 2.6pp |
| `close` | **0.84** | 18.2% | 11.1pp |
| `partial` | **0.54** | 15.1% | 5.8pp |

The old metric ranked `close` as worse than `partial` — backwards. Below
`MIN_JOINT_WEEKS` (26) of overlapping weekly returns, both report `None`
rather than a number computed from too few points to trust.

**Correction to something reported as a finding before this shipped:** Quantum
Computing's 65 weeks of history is NOT a defect — re-verified directly against
the cached data (QUTM's first bar is 2025-05-26, so a trailing 1y lookback as
of 2026-08-28 only needs a price from 2025-08-28, three months after a real
launch, not an inception-day artifact) and 65 weeks clears the 26-week floor
with room to spare. The earlier framing of this as a "history guard" bug
conflated a throwaway analysis script (which needed the fund's *entire*
history for its own reasons) with the shipped code's actual requirement (just
the lookback window). Uranium & Nuclear's 0 weeks (Yahoo holds 5 days of
`URNU.DE` history) is the one real case the guard exists for, and it already
reported `None` correctly even before this change — `trailing_return`'s
existing insufficient-history check already covered it.

**Not built:** an automated label-disagreement flag (e.g. auto-flag a `close`
pair scoring below the `partial` median) — split out as its own queued item,
deliberately, since acting on a single snapshot is the wrong call regardless of
how clean the measurement looks.

12 new tests (25 total in the file), TDD. Review found and fixed 3 real
issues before merge: `tracking_stats` could return the literal string "nan"
for `correlation` (pandas' `.corr()` returns NaN, not an exception, when
either leg has zero variance in the window — the `n < min_weeks` guard didn't
catch this); the FX-adjustment applied `EURUSD=X` to every UCITS pair with no
check that the pair is actually EUR-quoted, which is the exact bug class this
fix exists to close, silently reintroduced for a future non-Xetra entry — now
gated by `assumed_currency()`, a suffix allowlist that refuses (falls back to
the raw diff for that pair, with a warning) rather than assumes; and a dead
conditional (`uc_r_adj if fx is not None else uc_r`) whose branches were
always equal, simplified away. 4 more tests added for the currency guard,
29 total.

## GKG bulk warning no longer asserts caller behaviour (2026-08-30)

One bullet of *Deferred polish from the GDELT bulk-fetch reviews* (the other
two remain queued, both explicitly "revisit if X"). `fetch_bulk_headlines`
logged `no slices could be read — falling back to the API`, which is a claim
about what the *caller* will do next. True for the only production caller,
wrong for anything using the function directly, and not something this function
can know. Now states its own fact — `returning no headlines` — matching the
sibling warning two lines below it, which already only reported its own
(`coverage degraded this run`).

Message-only; no behaviour change and no test pinned the wording.

## UCITS tracking-difference monitor (2026-08-30)

`config/themes.yaml` records a hand-assigned `match` quality (exact/close/
partial) per UCITS equivalent, but nothing ever measured whether the EU-buyable
listing actually tracks the US one this project scores. Jonas: compare in each
listing's own currency — a percentage return is dimensionless, so a US ETF's
USD return and its UCITS equivalent's EUR return are already comparable with no
FX rate, which sidesteps the currency question entirely rather than answering
it with a conversion.

**Shipped:** `scripts/ucits_tracking_monitor.py` — pairs every theme's US
ticker with its UCITS candidate(s), fetches both via the existing
`fetch_prices` cache, and reports trailing 3m/6m/1y return difference
(UCITS − US) per pair, grouped by `match`. 13 tests, TDD.

**Run live against production data, 2026-08-30** (34 tickers, all fetched):

| finding | 1y diff | reads as |
|---|---:|---|
| AI & Robotics (`close`) | **+40.2%** | XAIX far AHEAD of BOTZ — a `close` match should not diverge this much |
| Quantum Computing (`close`) | **−22.5%** | QUTM well behind QTUM |
| Biotech (`partial`) | **−24.4%** | large, but `partial` already said not to expect tracking |
| AgTech & Food Innovation (`exact`) | −3.8% | same ticker both sides (KROP/KROP) — the `exact` label is literally true, small residual is fine |
| Uranium & Nuclear | **no data** | Yahoo has only 5 days of history for URNU.DE — not a code bug, see below |

So the tool did what it was built for: two `close`-labelled pairs show
1-year divergence that a "close" label does not lead a reader to expect, while
one `exact` pair (literally the same fund, cross-listed) shows almost none —
confirming the metric is measuring something real rather than noise. **Not
acted on yet** — a single snapshot is one data point, and 1y windows for newer
UCITS listings partially predate the fund's own inception, which the numbers
above do not distinguish from genuine tracking error. Re-run monthly for a few
cycles before relabeling anything.

**Uranium & Nuclear has no comparable data, and this is a real gap, not a
tool defect.** `URNU.DE` resolves and fetches cleanly, but Yahoo Finance holds
only 5 days of history for it — confirmed directly against `yfinance`, not an
artifact of this project's cache. The monitor's contract is exactly built for
this: it reports `None`/`—` rather than crashing or fabricating a number, same
as it would for a fetch failure. Revisit once Yahoo backfills more history, or
if a different data source is ever justified for this one ticker.

## Backup restore drill — prove the newest object restores (2026-08-30)

`tests/test_backup_drill.py` round-trips dump→write→read→load against a
disposable Postgres, but it builds its own archive. Nothing ever checked the
object production actually uploaded, and `scan.py` swallows upload failures as
non-fatal — so a broken backup fails silently, and the first symptom would be
discovering it during a restore.

**Shipped:**

- `src/backup.py::verify_backup_archive(data)` — structural validation before
  anything is restored: readable zip, every `_ARCHIVE_MEMBERS` present, CSV
  columns still matching `_COLUMNS` (via `read_backup`, so schema drift raises),
  manifest row counts agreeing with the CSVs beside them, and a non-empty
  `scans` table. Deliberately no stricter than the restore path it guards:
  tables `read_backup` treats as optional may be absent, and a manifest naming
  a retired table (`theme_*`) is not a disagreement — otherwise drilling an
  older object by name would report "broken" for an archive `restore.py`
  restores fine. Returns the parsed tables so the caller restores *exactly what
  was verified* rather than extracting a second time.
- `scripts/restore_drill.py` — downloads the newest `backup_*.zip`, verifies it,
  restores into a throwaway DB with `force=True`, then reads the row counts back
  **out of the database** (`table_row_counts`) and asserts they match the
  archive per table. Exits non-zero on any mismatch. Code review caught the
  first version comparing `load_tables`' return value, which is the length of
  the frames it was handed — a number compared with itself, green even if
  nothing landed.
- It also refuses when the bucket listing comes back at the API page limit:
  `list_objects` sends `limit=1000` unpaginated and sorts ascending, so a full
  page means "newest" may not be in it, and silently drilling the 1000th-oldest
  backup while reporting PASSED is precisely the silent-green failure this job
  exists to prevent.
- `.github/workflows/restore-drill.yml` — monthly (1st, 04:00 UTC) plus
  `workflow_dispatch`, on a `postgres:17` service container, with an ntfy alert
  on failure matching `scan.yml`'s pattern.
- 27 tests in `tests/test_restore_drill.py`, TDD.

**The safety design, which is the part worth re-reading before touching this.**
The drill deletes every row in whatever `DATABASE_URL` names, which is the exact
shape of job that wiped production on 2026-06-25. Two independent guards:

1. `assert_disposable_target()` refuses any host that is not localhost, and
   fails safe on an empty or unparseable URL (same posture as
   `tests/test_state_wipe_guard.py`). It runs **before** the bucket is listed or
   downloaded — pinned by a test asserting nothing was fetched on refusal.
2. The workflow never receives `secrets.DATABASE_URL` at all. The drill does not
   need it: bucket access is HTTPS via `SUPABASE_URL` + `SUPABASE_SERVICE_KEY`,
   so the production credential has no reason to exist in that job's
   environment.

**One-time setup required:** the workflow reads `vars.SUPABASE_URL` (a repo
*variable*, not a secret — the project REST origin is already shipped publicly
to every dashboard visitor). Until it is set the job fails loudly with
`cannot resolve Supabase URL`, which is the intended failure mode rather than a
silent skip. `SUPABASE_SERVICE_KEY` was already a repo secret.

**Not covered:** the DB leg cannot run locally (no Postgres/Docker on the dev
machine), so the download→restore path is first exercised by CI. The archive
verifier, the target guard, and the script's full orchestration (newest-object
selection, `force=True`, connection close, partial-restore detection, guard
ordering, corrupt-archive abort) are all covered by tests that need no database.

## Rank-based cross-sectional standardization — tested, rejected (2026-08-30)

The queued item proposed replacing `zscore_cross_section`'s mean/std with a
normal-score transform (rank cross-sectionally, map through the inverse normal
CDF), on the grounds that both estimators are noisy and non-robust at n=18 and
that one extreme theme inflates the std and compresses every other theme toward
zero. **The premise is correct. The conclusion does not follow — it measures
worse, consistently, and should not be shipped.**

**The premise, verified.** With a single 500 among values 1-7, `zscore` squeezes
the seven ordinary points into a spread of **0.034** — mutually indistinguishable
— while the normal-score transform keeps them **2.421** apart. The compression
the item describes is real and reproducible.

**The A/B.** Both standardizers run through the full backtest on the two
DISJOINT windows this repo now uses (A: 2015-2021, n=84 rebalances; B: 2022-,
n=56), at the configured 100 bps, over the 21 monthly cells whose band is live
throughout (`exit_rank <= 10`, per the liveness guard shipped the same day).
Paired per-cell comparison, which cancels the common noise:

| | window A 2015-2021 | window B 2022- |
|---|---:|---:|
| median CAGR, zscore → rank | 13.7% → 13.2% | 14.0% → 12.6% |
| **paired median ΔCAGR** | **−1.01pp** | **−1.95pp** |
| cells where rank wins | 8/21 | 6/21 |
| median Sharpe | 0.71 → 0.68 | 0.72 → 0.66 |
| median max drawdown | −27.0% → **−30.0%** | −19.4% → **−21.9%** |

Every sign agrees across two disjoint windows, on all three metrics, including
drawdown — which the transform was supposed to help. The shipped `medium` cell
(M/4/5) is hurt well past the 2.2pp noise floor on both: **18.0% → 14.0%**
(Sharpe 0.98 → 0.74) on A and **19.9% → 16.9%** (0.93 → 0.79) on B.

**Why, mechanically — this is the part worth keeping.** The compression is not a
defect; it is load-bearing. When one theme is running away from the field,
z-scoring says exactly that: *one name is a breakout and the rest are a wash*.
The normal-score transform replaces that with evenly-spaced scores by
construction, so it discards magnitude and keeps only order. For a **momentum**
strategy, magnitude is the signal — how far ahead a theme is, not merely that it
is ahead. Robustness to outliers costs the very information the ranking exists
to read, because in this cohort the outlier is usually the trade.

**Consequence for the sibling item.** *Composite structure — 4.2 effective
signals of 8* is still a separate, unanswered question about redundancy
*between* signals; this result says nothing about it either way. But it does
retire the "estimator applied *to* each signal" axis: the estimator was tested
on the protocol the item itself specified, and lost.

Reproduce by swapping `src.scoring.zscore_cross_section` for a normal-score
transform (`norm.ppf((rank - 0.5) / n)`, same NaN→0.0 contract) and re-running
`scripts/horizon_sweep.py` on both windows. No code shipped; the experiment was
a scratch harness.

## Sweep: flag cells whose SELL line cannot fire (2026-08-30)

Resolves the queued *"`long`'s preset sits at both grid edges, so it was never
bracketed"*, and options 1-3 of *"The backtest's early years cannot exercise the
hold band at all"*. **The answer is not the one the queued item expected.**

Widening `BUFFERS` from 0-8 to 0-10 and re-running found no better cell — and
the reason is a measurement error the sweep was making, not the returns. Bands
are absolute ranks, so nothing can rank past `exit_rank = top_n + buffer` until
the scored universe is larger than it, and the universe grew from 10 priced
themes in 2015 to 18 in 2023. On a 2015- monthly calendar:

| exit_rank | share of rebalance dates the SELL line can fire | first fires |
|---:|---:|---|
| 9 (`medium`, M/4/5) | **100%** | 2015-01-30 |
| 13 (`long`, M/5/8) | **68%** | 2018-09-28 |
| 15 | 50% | 2020-10-30 |
| 18 | **0%** | never |

So the high-buffer cells are part buy-and-hold by construction, and in a bull
market that made them look like the *best* cells on the board — the old
return/churn frontier, which rewards low churn, was selecting the most
degenerate ones outright (M/5/13 at 0.4 trades/yr and no closed positions at
all). The apparent "M/5/9 and M/5/10 beat `long`" result that motivated a wider
grid is this artifact, not a finding.

**Shipped:** `_band_live_share()` and a `live` column in the sweep report, a ⚠
on any cell under `MIN_LIVE_SHARE` (90%), exclusion of those cells from the
frontier (still listed in the main table — the number is the finding), the
widened 0-10 buffer grid, and a dated confidence block in `config/weights.yaml`
recording all of it per preset. 7 new tests in
`tests/test_horizon_sweep_band_liveness.py`.

**Also measured, and the most useful number to come out of this: the noise
floor.** On two DISJOINT windows (2015-2021, n=84; 2022-, n=56) the same cell's
CAGR moves by a median of **2.2pp**, against a within-window cell-to-cell spread
of ~9pp and a cross-window rank correlation of only **+0.33**. Two cells less
than ~2pp apart are indistinguishable. This retroactively deflates the queued
item's own evidence — it cited M/5/6 beating `long` by 1.2pp CAGR, which is
inside the noise. It also means picking a window's argmax overfits: the best
cell in 2022- ranks 10th of 26 in 2015-2021.

**`medium` survives all of it** — best cell in 2015-2021, 4th of 26 in the
disjoint 2022-, band live on 100% of both. It was not changed and there is now
much better evidence for it than there was. **`long` was not changed either**,
deliberately: its band is dead for a third of the window, so this sweep cannot
say whether M/5/8 is optimal, and the cells around it are measured even worse.
Fixing that properly needs option 4 of the early-years item (a fractional band),
which is still queued.

## Audit every UCITS entry for Avanza availability (2026-08-30)

`config/themes.yaml`'s 17 UCITS entries had only ever been verified to *exist*
(justETF, 2026-08-05) — never that Avanza would actually sell them, the gap
that let the SML4 incident (2026-08-25) through. Jonas manually re-checked all
17 against Avanza's own instrument search: all confirmed orderable. Shipping
remains the only theme with no UCITS equivalent at all, unchanged.

Recorded as a single dated header comment at the top of the `ucits:` block
(`config/themes.yaml`), matching the file's existing Diversifiers-header
convention — a per-entry override comment wins over it, same as that section.
No config schema change: this pass found no SML4-shaped exception, so the
"does buyability need a third state" question the queued item raised stays
open but doesn't block anything today. Goes stale silently, same as any
manual verification — re-run on the same worry that motivated this one
(a swap, a new theme, or just enough time passing).

## Only one row/card is expanded at a time (2026-08-29)

Requested 2026-08-25. `toggleBreakdown()` (desktop table) and each mobile
card's click handler each toggled only the row/card they were called on, so
a reader could expand every theme at once and then had to collapse each one
by hand. Both now collapse whatever else is open before expanding.

The desktop side reuses `_collapseBreakdown()` rather than clearing the
class inline, so "close a panel from outside its own toggle" -- which also
has to reset `aria-expanded` on the row -- stays in one place;
`applyFilters()` has always used it for exactly that.

The two views keep their independent open-state, as the queued item asked
to recheck. Deliberate, and now commented: cards carry their breakdown
inline while the table keeps it in a sibling `#bd-<id>` row, so there is no
common element a single shared helper could operate on, and the two are
never visible at once anyway.

Covered by `tests/test_single_expand_accordion.py` -- real headless-Chromium
tests, not source-text assertions. The property is "opening B closes A", a
relationship between two elements across two click events; a source scan can
confirm a collapse call exists but not that it fires on the right element at
the right time. Includes a regression guard that the plain open/close toggle
still works, and that an auto-collapsed row stops reporting
`aria-expanded="true"`.


## Assets are cache-busted, so a deploy can't serve a mixed old/new page (2026-08-29)

**Found the day the book-lock shipped, by the lock silently not locking.**
The lock code was correct — verified against the deployed artifacts, and it
blocked correctly in a cold browser. The failure was the deploy: GitHub
Pages serves `docs/assets/*.js` with `cache-control: max-age=600` and
nothing in the URL changed between deploys, so Safari paired its cached
pre-deploy `positions.js` (which knew nothing about `SMBookLock`) with the
freshly-deployed page that rendered the lock UI. New HTML, old JS. The UI
claimed a safety feature was on while the code enforcing it was absent —
the worst shape this failure can take. Confirmed by the reader: worked in a
fresh browser, failed in Safari, fixed by a hard reload.

Every script tag now goes through `asset_url('name.js')`, which appends a
short **content hash** (`?v=10c670b9`). Content-derived, not a build id or
timestamp, and that distinction is load-bearing: the scan runs daily, and
`plotly.min.js` (1.4 MB) plus `supabase.min.js` (203 KB) essentially never
change — a per-build id would have made every reader re-download ~1.6 MB
every day. Verified both directions: touching `positions.js` changes its
hash while `plotly.min.js` keeps its own.

This does not make deploys instant — `index.html` has its own 10-minute TTL,
so a reader can still get a page up to 10 minutes old. What it removes is
the *mixing*: whatever page you get, its scripts match it.

Two things fell out of the change, both worth keeping:
- The `{{ plotly_bundle }}` context-variable special case is gone; plotly
  uses the same one mechanism as everything else.
- `register_asset_url()` is exported from `build.py` and used by the nine
  test files that build their own Jinja `Environment`. Those tests each
  constructing an env by hand is exactly why this change broke 25 of them
  at once — a test that renders differently from production has stopped
  describing production.


## Review cadence, book state, and the position lock (2026-08-27)

**Second attempt at a problem whose first fix shipped and did not work.** The
2026-08-14 item added a "Review due / Next review" chip and `.muted` badges;
Jonas nonetheless traded on every rank change for weeks. Asked directly, he
named two causes — never registered the chip, and did not know the muting meant
anything — which share a root: **both were relative signals.** The chip had to
be noticed among four competing stats; the muting was detectable only by
comparison against an active badge that is not on screen. Everything here is
required to be absolute instead.

Also found a deeper structural cause the first attempt never addressed: **the
dashboard knew the band rule but never the book rule.** `_compute_setup` maps a
rank to Enter/Hold/Exit with no knowledge of holdings, while
`strategy._select` decides purchases by `free = top_n - len(keep)`. On a board
with four healthy holdings the page rendered a green Enter on rank 4 while the
strategy would buy nothing.

Shipped: `Rescore.selectBook` (JS mirror of `_select`, Node parity-tested,
including the over-held / under-held / unbuyable-slot cases); badges that state
their own timing (`▲ Enter · 31 Aug`) and slot availability (`▲ Enter · no
slot`); a prominent review panel replacing the inline chip, with the derived
Sell/Buy action list and an explicit "no changes" state; book count with
surplus marking; and a Supabase-backed position lock that blocks star toggles
with a one-click override.

Two things recorded as deliberate, so a future reader does not mistake them for
measured results:

- **"Sell the worst-ranked" is our rule, not the strategy's.** `simulate` never
  over-holds (`free` goes negative, so nothing is added and nothing trimmed),
  so the backtest has no opinion on which position to drop.
- **The lock is friction and a record, not enforcement.** A lock that could not
  be cleared would let the dashboard stop Jonas recording a trade actually made
  at the broker, leaving the board wrong — a worse failure than the impulsive
  trade.

Sizing, from the sweep: trading on every change approximates `buffer 0`, which
returns 5.6% CAGR / -51.6% maxDD against the shipped cell's 15.6% / -30.8%
(2004- window), and 10.1% / -29.4% vs 17.5% / -24.1% (2015-). Roughly 7-10pp of
CAGR a year.

**Post-merge manual step: run `scripts/book_locks_migration.sql` in the
Supabase SQL editor.** The lock silently does nothing until the table exists.


## `--end` bounds the horizon sweep's evaluation window (2026-08-26)

`scripts/horizon_sweep.py` took `--start` but no upper bound, so every run
evaluated "from X to the last bar". Any two runs therefore OVERLAPPED, which
made the standing justification for the shipped presets — "M/4/5 is the best
cell on both the 2004 and 2015 windows" — much weaker than it reads: 2015- is
a *subset* of 2004-, so the two shared most of their data and agreement
between them was substantially arithmetic.

Added `--end` (inclusive, defaults to the last bar so every previously
recorded result keeps its meaning), threaded through as a new `until=`
parameter on `replay.rebalance_dates()` that mirrors the existing `since=`.
Both bounds filter AFTER the period grouping, for the same reason `since`
already did: multi-period cadences ("2M") count every Nth period end from the
start of the index, so slicing the index first silently shifts which months
are review months. `since=X` / `until=X` now partition a calendar exactly.

Rejects an empty or inverted window rather than clamping, matching
`validate_eval_start`'s existing "a silently-moved bound produces a report
header naming a window the run never evaluated" rule, and the report header
now names both ends.

11 new tests. The first disjoint run it enabled immediately found something —
see "Fractional hysteresis band — the hold band scales with the universe" in
Done (shipped 2026-08-31; originally tracked in Queued as "The backtest's
early years cannot exercise the hold band at all").


## Mobile card list still double/triple-renders from several other entry points

Fixed 2026-08-25. The 2026-08-24 review found the star-tap fix (below) left
four more entry points double/triple-rendering the mobile card list:
auth.js's sign-in path (3-4x), scan-history.js's "back to latest" (2x), the
sentiment-weight slider (2x), and switchHorizon() while a past scan is open
(1 wasted pass). Rather than patching each pairwise call site — the same
scaling problem as the guard pattern the star-tap fix used — coalesced at
the actual point of redundant cost: `renderMobileCards()` itself now wraps
its rebuild in a dirty-flag + microtask-flush coalescer, so any number of
calls within one synchronous tick collapse into a single real rebuild. Every
one of the four call sites converges on this same function (traced and
tabled in the design spec), so the fix needed zero changes to auth.js,
scan-history.js, or applyRanking() — only `renderMobileCards()` in
index.html.j2 changed.

Also added this bug class's first real automated regression test
(`tests/test_dashboard_render_coalescing.py`, Playwright/Python): previously
this was only ever caught by live, uninstrumented browser counting. The test
counts actual writes to `#leaderboard-cards`'s `innerHTML` rather than
naming an internal function, so it works unchanged whether the fix is
present or not.

See `sector_momentum-notes/specs/2026-08-25-mobile-render-coalescing-design.md`
and `sector_momentum-notes/plans/2026-08-25-mobile-render-coalescing.md`.

## Healthcare Providers UCITS swapped to QDVG — SML4 unbuyable on Avanza (2026-08-25)

The theme's recorded UCITS equivalent was Invesco US Health Care Sector UCITS
ETF (SML4, IE00B3WMTH43). It cannot be bought on Avanza, so the drill-down
panel was naming an instrument the reader cannot act on.

Verified before changing anything, rather than assumed: SML4 is **not** dead —
justETF on 2026-08-25 shows it active, EUR 476m, TER 0.14%, trading as SML4
(gettex), XLVP/XLVS (LSE), plus Borsa Italiana and SIX. So this is not the
Shipping case and the theme is **not** `unbuyable`. That flag means *no UCITS
product exists* — `dashboard/breakdown.py` renders "None exists" and
`index.html.j2`'s badge says "No UCITS equivalent exists" — and it also removes
the name from `strategy.simulate`'s book. Setting it here would have printed a
falsehood and changed measured backtest results to describe a broker's catalogue.

Replaced with **iShares S&P 500 Health Care Sector UCITS ETF (Acc)** — QDVG on
Xetra/gettex/Stuttgart (IUHC/IHCU on LSE), IE00B43HR379, TER 0.15%, EUR 2,675m,
**physically** replicated. Confirmed available on Avanza. Costs +1bp of TER for
5.6x the fund size and a physical basket instead of SML4's swap structure — the
likeliest reason Avanza carries one and not the other.

`match` stays `partial`, unchanged and for the unchanged reason: IHF tracks the
narrow providers/managed-care slice (insurers, hospital operators) and every
UCITS option is broad US healthcare including pharma and devices. No UCITS ETF
tracks IHF's slice. That gap is real and unfixable, not an oversight — recorded
in the config comment so the next reader does not re-litigate it.

Config-only; the dashboard reads the `ucits:` block at build time and nothing
hardcodes a ticker. Scoring is untouched (the US listing IHF is what is scored;
UCITS rows are reference instruments only), so no backtest or ranking change.

Surfaced a gap this did not fix: no UCITS entry has ever been checked against
Avanza's catalogue, and the config cannot express "exists but not orderable
here". Both filed as a Queued item.

## Deduped the double-render on every mobile star tap (2026-08-24)

Code review, 2026-08-24, on the mobile-holdings-toggle fix (see below).
Pre-existing, not introduced by that fix: `applyHorizonBadges()` called
`applyBandBoundaries()` directly, then also called `applyFilters()`, which
ends with its own `applyBandBoundaries()` call — so every
`sm:positions-changed` event ran the full `renderMobileCards()` rebuild (a
`container.innerHTML` wipe + rebuild of every card) **twice** in the same
tick, for an identical end state (the second call's own "remove any
band-cut rows I inserted last time" step discards the first call's output
before anything ever paints). Guarded the direct call on `applyFilters()`
being unavailable — the one case nothing else would call it.

Live browser verification of that first fix found it incomplete:
`window.applyLang()` (`_i18n.html.j2`'s `apply()`) unconditionally ends with
its *own* `applyFilters()` call ("re-render the filter count in the new
language", its own comment says), so the explicit `applyFilters()` called
right after it, unconditionally, was a **second**, independent source of
the identical bug — instrumenting `window.renderMobileCards()` and calling
`applyHorizonBadges()` still showed 2 renders with only the first guard in
place. Guarded that call too, on `window.applyLang` being unavailable.

2 new tests (`tests/test_dashboard_js.py`), one per guard, both
sabotage-verified (each caught the guard being removed, or inverted to skip
the wrong branch). Live-verified in the browser: instrumented
`window.renderMobileCards()`, confirmed exactly 1 call per
`applyHorizonBadges()` invocation and per real `sm:positions-changed`
event, both before-fix (2) and after (1); confirmed the language toggle and
filter count still work correctly. All four truth-table combinations of
`(applyFilters defined, window.applyLang defined)` traced by hand — every
combination now yields exactly one `applyBandBoundaries()` call, never
zero, **for a call originating inside `applyHorizonBadges()` itself** — see
below for why that scoping matters and isn't a page-wide guarantee.

**8-angle follow-up review, same day, found more — three things fixed in
the same branch, one recorded separately:**

1. Both guards' comments overstated their own callees as calling
   `applyBandBoundaries()`/`applyFilters()` "unconditionally" — both are
   actually `typeof`-guarded internally too, just always-true in practice
   today. Reworded to say so precisely, and both comments now scope the
   claim to "calls originating here," since two independent angles (cross-
   file tracer, efficiency) traced the identical double/triple-render
   pattern to several call sites *outside* `applyHorizonBadges()` that this
   fix does not touch (see the new Queued item below).
2. The "exactly once, never zero" guarantee held only because
   `window.applyFilters = applyFilters;` happens to execute before
   `_i18n.html.j2`'s include in the file — nothing enforced that order.
   Reordering them would make *both* guards skip in the same call:
   `applyBandBoundaries()` never running at all for that invocation, a
   silent regression from "renders twice" (wasteful, still eventually
   correct) to "never renders" (silently stale). Added explicit warning
   comments at both lines plus a dedicated test
   (`test_apply_filters_assigned_before_i18n_include`) pinning the order,
   sabotage-verified.
3. Angle G separately confirmed no correctness bug in the two guards
   themselves for the case they target — the fix is right as far as it
   goes, just narrower than its original framing implied.

## Mobile leaderboard cards can mark/unmark holdings again (2026-08-24)

Reported live: a signed-in mobile reader could not mark or unmark holdings,
and could barely tell a held position from an ordinary row. Root cause:
`positions.js`'s star toggle (`decorateRow()`) only ever decorated
`<tr class="leaderboard-row">` elements, inserting the button as a SIBLING
of `.theme-name` inside the theme-cell `<td>`, not a child of it.
`renderMobileCards()` (Stage 3, 2026-08-20) rebuilds mobile cards by reading
`.theme-name` specifically — so the star, and the `.position-held`/
`.position-warn` classes marking a held row, never reached the card view at
all. Not a regression from Stage 3 itself; positions.js (an earlier phase)
was simply never updated for the card rewrite.

`renderMobileCards()` now reads `.position-toggle`, `.position-held` and
`.position-warn` off the source `<tr>` and copies them onto the card. The
card's own button is a click delegate to the real table row's button —
positions.js owns all held/persist/revert state; the card forwards the tap
and re-renders via the existing `sm:positions-changed` →
`applyHorizonBadges()` → `applyBandBoundaries()` → `renderMobileCards()`
chain, so no state machine is duplicated (matches the "no card-specific
reimplementation" rule this function already follows for sorting, filtering,
band cuts, and badges).

CSS: `.leaderboard-card.position-held`/`.position-warn` mirror the desktop
row's background/box-shadow treatment (held wins over in-band's background
when both apply — declaration order, since a holding often stays inside the
buy band while held and the two are independent channels on desktop but
compete for the same card background on mobile). `.position-toggle` gets a
44px touch target scoped to `.leaderboard-card .position-toggle` specifically
— not the shared `@media (pointer: coarse)` block — so a touchscreen device
wide enough to still show the desktop table isn't affected.

12 new tests in `tests/test_dashboard_js.py` (source-pin style, matching this
file's existing convention for `renderMobileCards()` — no JSDOM in this
suite). Sabotage-verified: broke the `outerHTML` read, the delegation
click-forward, the `stopPropagation` guard, and the CSS declaration-order
precedence — each caught by its matching new test, restored and re-verified
green. Browser-verified live against a real build at 375px: read-projection,
visual styling (star + warning glyph + background), and click delegation
(confirmed it does NOT also trigger the card's own breakdown-expand handler)
all confirmed via direct DOM inspection.

**Follow-up in the same branch**: code review (8-angle, 4 angles
independently converged on this) found that the click delegation above is
the FIRST thing that can trigger `renderMobileCards()`'s full rebuild from
*inside* a card — every earlier trigger (sort/filter/badge-refresh) fired
from outside any card. Without a fix, tapping a star silently collapsed
whatever breakdown the user had open (that card or any other — every
rebuilt card always hardcoded `aria-expanded="false"`) and dropped
keyboard/AT focus to `<body>` with no restoration, since the focused button
is destroyed and replaced mid-click. `renderMobileCards()` now captures
open `data-sector-id`s and the focused element's card/sectorId before the
`container.innerHTML` wipe, and restores both by sector id (not DOM
position — sort/filter can reorder cards between rebuilds) after
rebuilding. 2 more tests, sabotage-verified, browser-verified live
(confirmed a card opened before a star tap on the SAME card stayed open
with `aria-expanded="true"` restored, and focus landed back on a
`.position-toggle` button rather than `<body>`).

Two smaller findings from the same review are real but out of scope for
this fix — recorded in Queued rather than patched on top: a nested
`<button>` inside an expandable card's `role="button"` container (an ARIA
concern on some AT/switch-control setups, not a functional click bug), and
a pre-existing double-render in the badge/band-boundary chain that this fix
makes newly reachable from a hot mobile-tap path.

## Holding-period panel now measures in market days, not scans (2026-08-23)

`validation._holding_stats` measured top-5 run lengths in scan-index units —
not a time the reader can act on, and not a constant interval (seven scans a
week against five market days, with up to three of those seven able to share
one market date outright since the byte-identical-scans pattern).

`get_scan_history` now selects `scans.prices_asof` alongside `run_at`. New
`_market_day_index()` in `dashboard/validation.py` maps each scan_id to an
index that collapses consecutive scans sharing a `prices_asof`, so
`_top5_runs`'s `duration` counts distinct market days instead of raw scan
count. A scan with unknown `prices_asof` (missing column, or NaN on old scan
rows) never merges with anything — each keeps its own index, so two
unrelated gaps in history can't silently collapse into one.

Panel copy updated (EN + SV): "Duration of contiguous top-5 rank streaks (in
market days)." 12 new tests across `tests/test_validation.py` (dedup
behavior, unknown-never-merges, missing-column fallback, a dedicated
`_market_day_index` unit-test class) and `tests/test_state_health.py` /
`tests/test_state_smoke.py` (SQL-text pin + a real-DB round-trip on
`prices_asof` reaching `get_scan_history`'s result set). Sabotage-verified:
broke the collapse condition, the unknown-never-merges guard (two ways), and
the SQL SELECT — each caught by its matching new test, restored and
re-verified green. Browser-verified against a real build: the Backtest
tab's holding-period panel renders the updated copy and real numbers
(median 8, mean 9.6, min 1, max 25 — this local DB's scans don't carry
duplicate `prices_asof` values, so the numbers are unchanged from before;
the dedup logic itself is covered by the sabotage-verified unit tests).

## Surfaced when scans share a market date (2026-08-23)

Three of seven weekly scans land on the same market date (06:00 UTC cron
fires before the US close, so Sat/Sun/Mon all score off Friday's bar). A
naive fix (skip persisting scores/signals on the duplicate-date scan) was
investigated and rejected — real blast radius, see the rewritten Queued item
for the details (several Python "latest scan" readers plus a live Supabase
view granted to `authenticated`, all keyed off `MAX(scan_id)` rather than
"scan with real data"). Went with surface-only instead, matching the option
picked when this was scoped down mid-implementation.

New `get_same_asof_streak(conn, scan_id)` in `src/state.py` counts
consecutive scan_ids, ending at and including `scan_id`, that share its
`prices_asof`. `dashboard/build.py` computes it from `latest_scan_id` (the
already gating-resolved scan_id — no separate recap needed, unlike
`health_row`/`rrg_df`, since `lb_scan_id` itself is never reassigned inside
the lag-gating block) and passes it into `build_health_context`. The health
panel's Prices row notes it when 2+: "as of 2026-08-21 (shared with 2 prior
scans)" — informational only (`health-muted` styling), never a badge color,
since a shared as-of is correct behavior, not a fetch failure.

7 new tests for `get_same_asof_streak` (`tests/test_state_health.py`), 8 for
the footer rendering + `build_health_context` wiring + a source-pin on the
`build.py` call sites (`tests/test_health.py`). Sabotage-verified: broke the
streak-counting mismatch check, the template's `> 1` guard, and the
`build.py` → `build_health_context` wire, each caught by its matching new
test, each restored and re-verified green.

## Skipped the pre-run backup when as-of is unchanged (2026-08-23)

Three of seven weekly scans land on the same market date (06:00 UTC cron
fires before the US close, so Sat/Sun/Mon all score off Friday's bar) —
each one still uploaded a full backup zip of data identical to the previous
scan's. `scan.py`'s pre-run backup step now checks the prior scan's
`prices_asof` (via `get_latest_health`) against this run's just-computed
as-of date; if they match, the upload is skipped. A failure determining the
prior as-of (e.g. `get_latest_health` raising) defaults to backing up
anyway — the safe side of "not sure".

New `_same_market_date()` helper normalizes `prices_asof`'s type (str,
`datetime.date`, or `pandas.Timestamp`, depending on driver/pandas version)
before comparing. 6 new tests in `tests/test_scan_smoke.py`: skip-when-
unchanged, backup-when-changed, backup-on-no-prior-scan, backup-on-health-
check-failure, and a direct unit test of `_same_market_date` across all
three input types. Sabotage-verified: inverting the skip condition and
disabling the `str` branch of the type-normalization each failed the
matching new test as expected.

Deliberately scoped to only the backup half — the duplicate-row-write half
of the same finding is still Queued (see "Three of seven weekly scans still
persist duplicate scores/signals"), pending a decision on what a `scan_id`
should mean when nothing changed.

## Stripped Plotly's default template from every serialized figure (2026-08-23)

Every serialized figure carried Plotly's full default-styling `template`
object — 26 copies, describing defaults for `choropleth`, `scatter3d`,
`mesh3d`, `parcoords`, `scatterternary` and 20 other trace types the project
never draws. Only `scatter`, `bar` and `heatmap` are real. Nothing in
`dashboard/` reads from `layout.template` — every color, font and layout
value is set explicitly — so the template was purely restating Plotly.js's
own built-in default.

Fix: one chokepoint, `_fig_to_json()` in `dashboard/figures.py`, calling
`fig.update_layout(template=None)` before `pio.to_json(fig)`. Replaced 11
independent `pio.to_json(fig)` call sites in `figures.py`. `dashboard/
correlation.py` had its own, separate `pio.to_json` call site — not part of
`figures.py` and easy to miss — found by grepping the whole `dashboard/`
tree rather than trusting the 11-site count in `figures.py` alone; imports
`_fig_to_json` from `figures.py` instead (it already imported `_base_layout`
from there, same precedent), and its now-unused `import plotly.io as pio`
was removed.

**Measured precisely, matching the backlog item's own prediction almost
exactly**: built the pre-fix commit in an isolated git worktree against the
same live scan data for an apples-to-apples comparison (not gzip estimates
computed separately at different times) — `index.html` raw
805,084 → 617,931 bytes (187 KB / 23.2%), gzipped 117,280 → 111,525 bytes
(5.8 KB / 4.9%). The wire saving stays genuinely small, exactly as this item
warned when it was written — the real payoff is 187 KB less JSON for the
browser to parse before the first chart draws.

5 tests added in the new `tests/test_figures_template_strip.py`: a direct
unit test on `_fig_to_json`, a size-ratio test (stripped output under 10% of
unstripped), and three end-to-end tests proving real builder output — in
*both* `figures.py` and the separate `correlation.py` — actually routes
through the helper rather than calling `pio.to_json` directly. Sabotage-verified
both fixes independently (the `template=None` call removed from the helper;
`correlation.py` reverted to a raw, re-imported `pio.to_json`) — each caught
by a different test, confirming the two chokepoints are independently real,
not one test accidentally covering both.

Verified live in a browser: all six chart tabs (RRG, drill-down, movers,
history, backtest, correlation) render with every trace populated and
`layout.template` empty; dark-theme re-theming still works (all 20 History
lines survive `theme.js`'s recolor pass with correct dark hex values).

## Swept 3 small cleanups: modal dedup, XSS hardening, cache double-read (2026-08-23)

Grouped, from the 2026-08-23 project sweep — none individually justified its
own PR.

**`_modal.js.j2` was inlined three times per page** (~12 KB). The
`window.SMModal = window.SMModal || (...)` guard made it idempotent, not a
bug, but three copies of a focus-trap implementation that had to stay
byte-identical. Both `index.html.j2` and `sentiment.html.j2` already included
it once directly, ahead of `_footer.html.j2` and `_methodology.html.j2` in
document order — removed the two redundant includes inside those partials,
which now rely on `window.SMModal` already existing.

**Unescaped `innerHTML` interpolation** in `auth.js`'s `renderLatestRows()`
and `scan-digest.js`'s `fmtChip()` — both interpolate theme/sector names by
string concatenation with no escaping. Not exploitable today (names come from
`config/themes.yaml` via the pipeline, never from a reader), hardening only.
Added a local `escapeHtml()` to each file (no shared always-loaded JS module
exists to put one helper in — matches the codebase's existing per-file IIFE
convention) and wrapped the two interpolation sites.

**Each price parquet was read twice per scan.** `_cache_is_fresh` did a full
`pd.read_parquet` just to inspect the index; `fetch_prices` then immediately
read the identical file again on every cache hit — 20 tickers × 2 reads.
Renamed to `_load_fresh_cache`, returning the DataFrame it already loaded
(`None` when stale) instead of a bare bool. `_cache_is_fresh` stays as a thin
bool wrapper (`_load_fresh_cache(...) is not None`) — kept specifically
because it already had ~20 pinned tests exercising every freshness-boundary
edge case (weekend bridges, holiday gaps, the 2026-08-09 Thursday-twice bug),
and rewriting all of them for a return-type change would have been a much
bigger, riskier diff than the fix itself. `fetch_prices` now calls
`_load_fresh_cache` directly and reuses its frame.

5 new test functions in `test_prices.py` (direct `_load_fresh_cache` tests,
plus an end-to-end test asserting `pd.read_parquet` is called exactly once
per cached ticker via a real — not mocked — cache file) and 7 existing
`fetch_prices`-integration tests in the same file re-pointed from mocking
`_cache_is_fresh` with booleans to mocking `_load_fresh_cache` with frames.
3 new test functions in `test_dashboard_js.py` (a Node-execution test
proving `escapeHtml()` itself neutralizes `<script>` tags correctly, plus
source-pinned call-site assertions for both files). 2 existing tests
rewritten in `test_alerts_modal.py`/`test_methodology.py` — their
literal-include / "Escape" text assertions no longer held once the include
moved, replaced with assertions on the actual contract,
`window.SMModal.bind(...)` being called, with Escape-handling itself already
pinned directly against `_modal.js.j2`'s own source by an existing
`test_dashboard_js.py` test.

Sabotage-verified: escaping removed at either call site, and the double-read
reintroduced, all caught by name.

Verified live in a browser, both pages: `window.SMModal` exists globally,
opening the methodology modal moves focus inside it (focus trap engaged), and
a dispatched `Escape` keydown closes it — on `sentiment.html.j2` too, proving
its own direct `_modal.js.j2` include (unchanged) is what now supplies
`window.SMModal` to the `_footer.html.j2`/`_methodology.html.j2` partials it
pulls in later, rather than either partial's own now-removed copy.

**Full-branch code review (8 finder angles) caught a real gap, then live
verification found a more serious one behind it:**

- **CONFIRMED — a third file had the identical unescaped interpolation.**
  `scan-history.js`'s `renderScanLeaderboard()` builds the History tab's
  past-scan rows with the exact same pattern as `auth.js`/`scan-digest.js`
  — its own comment even cites `auth.js`'s `r.gics_sector` by name — but
  the original sweep missed it. Fixed the same way: local `escapeHtml()`,
  wrapped call site, source-pinned test.
- **A deeper bug, found only by testing the fix live rather than trusting the
  passing test suite.** Verifying the `scan-history.js` fix in a browser by
  injecting an adversarial theme name (`<img src=x onerror=...>`) into
  `SCAN_HISTORY` still executed the payload — even though a debug-instrumented
  rebuild proved `escapeHtml()` itself was correctly producing
  `&lt;img ...&gt;` at that exact call site. The real bug: `renderMobileCards()`
  and `renderBuyBand()` (`index.html.j2`) both **re-derive** their output from
  the leaderboard table's own rendered DOM, reading `themeName.textContent` —
  which DECODES HTML entities back to plain text — and reinjecting that
  decoded string into a *new* `innerHTML` assignment a few lines later. This
  silently undid the escaping every table builder had just done, in two more
  places neither the sweep nor the code review caught, because both operate
  purely on source text and neither exercises the actual render pipeline.
  Fixed by reading `.innerHTML` instead of `.textContent` — the same content,
  re-serialized with entities intact, safe to reinject; `.theme-name` holds
  only a single text node in every table builder, so this is a pure fix with
  no behavior change for real data.

3 more test functions added to `test_dashboard_js.py`: 1 for the
`scan-history.js` call site (plus extending the existing Node-execution test
to cover it as a third parametrized case), 1 pinning the mobile-card/buy-band
`.innerHTML` fix (source-level — `renderMobileCards()`/`renderBuyBand()` read
throughout from `tr.querySelector(...)`, so a real behavioral test needs a
DOM, which is not part of this project's JS test infrastructure; the live
browser verification below is what actually proves it), and 1 pinning that
`index.html.j2` includes `_modal.js.j2` *before*
`_footer.html.j2`/`_methodology.html.j2` —
review separately flagged that removing their redundant includes traded an
idempotent, order-independent safety net for a document-order dependency
enforced only by a comment; this closes that gap without reintroducing the
duplication the whole item exists to remove.

Sabotage-verified: escaping removed at the `scan-history.js` call site, the
`.innerHTML` fix reverted at either site, and the include order swapped — all
four caught.

**Verified live in a browser** — this is the part that actually caught the
deeper bug, not just confirmed it after the fact: injected an adversarial
theme name into a past scan's `SCAN_HISTORY` data and clicked through to it
(`scan-history.js`'s live path), then separately tampered with the current
leaderboard's live DOM and re-ran `renderBuyBand()`/`renderMobileCards()`
exactly as a sort/filter/horizon-switch would (the live-scan path). Both
confirmed clean after the fix: zero live `<img onerror>` elements in the DOM,
the payload appearing only as inert escaped text in the table, the mobile
card view (at a 375px viewport), and the buy-band summary pills.

**A second, multi-angle review round on the resulting branch caught two more
real gaps, both fixed, plus one considered and declined:**

- **The ticker symbol was left unescaped**, in the exact same `innerHTML`
  string as the now-escaped theme name, in both `auth.js` and
  `scan-history.js` — the theme name got the fix, the ticker beside it in the
  same line did not. Same source (`config/themes.yaml` via the pipeline), same
  "not exploitable today, hardening for the day it isn't" rationale already
  stated for the theme name. Fixed the same way (`escapeHtml(ticker)`), with
  a dedicated pinned test per file.
- **`_modal.js.j2`'s own header comment went stale.** It still said
  `_methodology.html.j2` includes this partial directly — true before this
  branch, false after. Every other touched file's comments were updated to
  describe the new include-once-per-page shape; this one, the file the whole
  mechanism actually lives in, was missed. Rewritten to describe the current
  shape and point at the test that now enforces the ordering it depends on.
- **Declined: centralizing the three `escapeHtml()` copies into
  `rescore.js`.** Multiple review passes flagged the duplication (auth.js,
  scan-digest.js, scan-history.js all carry byte-identical copies) and
  suggested moving it into `rescore.js`'s shared `Rescore` namespace, which
  `auth.js` and `scan-history.js` already depend on for other helpers and
  which loads before both on `index.html.j2`. Checked before acting on it:
  `sentiment.html.j2` never loads `rescore.js` at all, but does load
  `auth.js` (via `_footer.html.j2`) — centralizing would silently break
  `auth.js`'s escaping on that page (`Rescore.escapeHtml` undefined) unless
  `rescore.js` were also added there, which is a bigger, unrelated change for
  a 6-line pure function. Left as three local copies, matching every other
  file's existing per-file-IIFE convention.

2 more test functions added, pinning the ticker call site in both files,
matching the existing theme-name pin pattern. Full suite green throughout
(1114 passed at the end, 13 new test functions total across this whole item's
three rounds); the ticker fix was verified live in the same browser session
as the `.innerHTML` fix above — real ticker symbols (`CIBR`, `GDX`, `BOAT`)
still render correctly post-escaping.

## Persisted align_cohort_asof's dropped-theme count to health (2026-08-23)

`align_cohort_asof` already computed `asof_dropped` (the sorted list of
tickers it drops for lagging the cohort's modal as-of date by more than
`MAX_ASOF_LAG_DAYS`) into its `stats_out` dict, but `scan.py` never carried it
into the persisted `_health` dict — only `asof`/`asof_spread_days` made it in
earlier the same day. A dropped ticker removes its whole theme from the run;
the 80% coverage guard in `scan.py` tolerates up to 3 of 18 themes vanishing
that way and still shipping the scan, with nothing on the health panel saying
so. `prices_failed` doesn't cover it — a drop is a stale cache, not a fetch
failure, the same distinction `scan.py`'s `_prices_fetched` comment already
draws for the coverage guard itself.

Same shape as `prices_asof`/`asof_spread_days`: a self-migrating `scans`
column (`asof_dropped_count INTEGER`), threaded through the single shared
`_HEALTH_COLUMNS` list so `init_db()`'s ALTER loop, `save_scan`'s INSERT, and
both `get_latest_health`/`get_health_for_scan`'s SELECTs stay in sync by
construction. New badge in `dashboard/health.py` — green at 0, red for any
drop, deliberately **no amber tier** (unlike `prices`): a drop isn't a fetch
failure with a fuzzy severity, it's `align_cohort_asof` deciding a theme's
price series is too stale to score at all, which is binary. Rendered in the
Themes row of the health footer, next to the existing coverage badge.

11 tests added across `tests/test_scan_smoke.py` (the `_persist_scan` health
dict, including a dedicated test that a real dropped-ticker *list* persists
as its *count* — the scans column is `INTEGER`, not the list),
`tests/test_state_health.py` (write→read round trip with a real value, plus
the shared column-list tests inherited it for free), and `tests/test_health.py`
(badge logic, `build_health_context` wiring, and a real Jinja render). All
four layers sabotage-verified (scan.py never sets the key, the column dropped
from the shared list, the badge hardcoded green, the footer line removed) —
each caught by a different test.

Verified live against the real built page: an old scan (predating this
column) renders `badge-unknown` in the Themes row — not a false green, not a
crash.

**Full-branch code review (8 finder angles) caught two real issues before
merge, both fixed:**

- **The footer's fallback read a genuinely-unknown value the same as a
  confirmed healthy zero.** The first draft used `{{ health.asof_dropped_count
  or 0 }}`, so an old scan row (predating this column, value `None`) rendered
  "0 dropped" — a reader skimming the number rather than the grey badge color
  reads that as a clean bill of health, exactly the false-green trap this same
  file's `finbert` badge comment already warns against. Now
  `{{ ... if ... is not none else '?' }}`, matching the coverage badge's own
  `'?'` convention for the identical state one line above it in the same row.
  Safe specifically because `_health_row_from_df` (shared by
  `get_latest_health`/`get_health_for_scan`) always includes this key —
  never Jinja `Undefined` on the real render path, which is what made
  `prices_asof`'s own guard (right above it) avoid the same `is not none`
  form for a different, older reason.
- **`tests/test_health.py` copy-pasted its Jinja-render harness.** The new
  `TestAsofDroppedDisplay` duplicated `TestPricesAsofDisplay`'s `_render`/
  `_base_health` verbatim — its own docstring said "mirrors
  TestPricesAsofDisplay" without acting on it. Factored into a shared
  `_FooterRenderHelper` base class both now inherit.

Two redundant assertions were also trimmed (one in `test_scan_smoke.py`, one
in `test_health.py`) that re-proved a fallback branch or a generic `any()`
fold already covered elsewhere — flagged by the review's simplification
angle.

**One review finding recorded rather than fixed here** — see *Health panel
has no signal for themes missing for reasons other than a stale as-of drop*,
below: a real scope question (a general "why did this theme not produce a
signal" mechanism vs. one column per cause), not a defect in what shipped.

**One review finding declined**: no structural/typed link ties `align_cohort_asof`'s
`stats_out` key names to what `scan.py` reads and what `_HEALTH_COLUMNS`
expects — correctness rests on the test suite, not the type system. Real, but
identical to the pre-existing exposure on `prices_asof`/`asof_spread_days`
(shipped the same day, same pattern, no structural link either) — hardening
just the newest field would be inconsistent altitude, not a real fix.

## Added scope="col" to every <th> — WCAG 1.3.1 (2026-08-23)

Found live in a browser 2026-08-23: `#leaderboard-table` alone had 107 `<th>`
elements, zero with a `scope` attribute; the nested drill-down instruments
table (which sits *inside* leaderboard rows), the scan-index, backtest, and
badge-scorecard tables on `index.html.j2`, both tables on `_validation.html.j2`
(forward-return and holding-period), and the News table on `sentiment.html.j2`
were all the same.

**One correction to how the item was originally scoped:** it named `auth.js` /
`scan-history.js` as row builders needing the fix. Checked before touching
them — neither emits a `<th>` at all. Both only ever rebuild `<tbody>` rows
(the signed-in live-upgrade path and the History tab's client-side render);
every `<thead>` on both pages is baked once by Jinja and never rebuilt
client-side. The actual fix touched four Jinja templates
(`index.html.j2` ×4 tables, `_validation.html.j2` ×2, `sentiment.html.j2` ×1)
and one Python HTML builder (`dashboard/breakdown.py`'s
`_build_instruments_html`, which is not reachable by resolving `{% include %}`
directives — it's injected as a pre-rendered string via `row.breakdown_html`,
not a Jinja include, so it needed its own test).

3 tests added to `tests/test_a11y_landmarks.py`. Sabotage-verified against 4
mutations (one leaderboard `<th>` unscoped, the include-only-reachable
validation table, the Python-built breakdown table, the sentiment page) — all
caught. Verified live in a rebuilt browser: 239 `<th>` on the leaderboard page,
0 unscoped; clicking a sortable header still re-sorts correctly (scope has no
effect on `auth.js`'s `thead th[onclick]` selector, confirmed by clicking one
and watching rank order reverse).

The rest of the 2026-08-23 a11y sweep stays **clean** — no missing `alt`, no
control without an accessible name, no duplicate `id`, and
`documentElement.lang` correctly flips to `sv` on the language toggle.

## Indexed signals/scores/sentiment_signals on (scan_id, region) (2026-08-23)

Confirmed live against production 2026-08-23 that these three tables — the
only ones every scan-scoped read/write touches — had zero non-primary-key
indexes: `pg_indexes` for schema `public` returned exactly four rows, all PKs
(`alert_prefs_pkey`, `alert_prefs_ntfy_topic_key`, `positions_pkey`,
`scans_pkey`). Postgres does not auto-index a foreign-key column, so the
same-UTC-day replace's `DELETE FROM signals WHERE scan_id IN (...)` and every
`WHERE scan_id = %s AND region = ...` read in `dashboard/build.py` were
seq-scanning `signals` (21k rows / 1.5 MB, growing ~250 rows/day) on every
scan and every build.

Three `CREATE INDEX IF NOT EXISTS ... (scan_id, region)` statements added to
`init_db()`'s existing self-migrating loop — the same idempotent pattern
already used for every `scans` health column. The composite covers both real
query shapes via the leftmost-prefix rule: the scan_id-only `DELETE`, and the
scan_id+region reads.

4 tests added: 2 mocked-cursor (SQL text + idempotency, mirroring
`test_init_db_adds_health_columns`), sabotage-verified against 4 mutations
(loop removed, `IF NOT EXISTS` dropped, region dropped from the index, only
one of three tables indexed — all caught); 1 real end-to-end test querying
`pg_indexes` directly against the throwaway test database via the existing
`db_conn` fixture, which already calls the real `init_db()` — no mocking. No
local Postgres was available to run it by hand; it runs for real in CI's
`postgres:17` service container.

## RRG tab rendered an empty chart for every guest (2026-08-23)

PR #242 (the Plotly bundle bump) merged first and, as flagged when this branch
was opened, its Done entry's mention of this bug had queued a section for it
without fixing it. Merging `main` into this branch reproduced exactly the
"item in both Queued and Done" symptom `/backlog-sync` exists to catch — no
conflict markers (BACKLOG.md's `merge=union` driver combined both additions
silently), caught instead by the drift check CLAUDE.md prescribes after any
merge touching this file. The now-redundant Queued section was deleted as
part of this merge.

`dashboard/build.py`'s content-gating block re-caps every per-scan data source
to the lagged scan a guest actually sees. `all_scores_df` and `history_df` are
fetched with `n_scans=20` — comfortably wider than the ~7-scan lag `LAG_DAYS=7`
produces against daily scans — so filtering them to `scan_id <= lb_scan_id`
still leaves rows. `rrg_df` was fetched with `n_scans=6`, **narrower** than the
lag, so the same filter discarded every row every time. Confirmed live:
`get_rrg_history(conn)` returned 108 healthy rows (6 scans × 18 themes, zero
NaN in `rs_ratio`/`rs_momentum`) — the data was fine, it was fetched as the
wrong 6 scans and then discarded.

This was the steady state, not an edge case — the RRG tab has rendered empty
for every guest since content gating and the 6-scan RRG window first
coexisted, silently.

**Fix:** `_recent_scan_filter` (src/state.py) gained an `end_scan_id`
parameter that anchors "last n_scans" to end AT a given scan rather than at
the true newest one — `WHERE scan_id <= %s ORDER BY scan_id DESC LIMIT %s`
instead of the unbounded `ORDER BY ... LIMIT %s`. `get_rrg_history` (and its
`get_theme_rrg_history` wrapper) expose it. The gating block in `build.py` now
re-fetches `rrg_df = get_rrg_history(conn, n_scans=6, end_scan_id=lb_scan_id)`
instead of filtering the unrelated newest-6 window — the same "re-fetch
anchored at the rendered scan" shape as the `signals_df`/`sentiment_signals_df`/
`health_row` re-fetches immediately above it in the same block.

7 tests added across `tests/test_theme_state.py` (SQL/param shape of
`end_scan_id`, including a direct unit test on `_recent_scan_filter` pinning
the `(end_scan_id, n_scans)` param order — a swap silently caps the scan COUNT
at the scan ID and vice versa, invisible to a query-text-only assertion) and
`tests/test_health.py` (source-scan of the gating block itself, mirroring the
existing `TestHealthPanelGating` pattern for the same class of leak). Five
sabotages confirmed caught: filter-only revert (the original bug),
re-fetch-without-`end_scan_id`, call-but-assign-elsewhere, import removed, and
params swapped inside `_recent_scan_filter`.

Verified against the real database, not just source-scanned: rebuilt the gated
page and confirmed `COHORT_CHARTS.THEME.rrg.data` went from 0 traces to 19 (18
themes + benchmark), 6 points each; a real browser screenshot shows the RRG
scatter fully populated with quadrant labels. Also rebuilt with
`SUPABASE_PUBLISHABLE_KEY` unset (the ungated/local path) to confirm it was
already correct and stays unaffected — 19 traces, 6 points, same as before.
## Plotly bumped 2.27.0 → 3.7.0; vendored bundles now verified by SHA-256 (2026-08-23)

The served plotly.js had drifted **two majors** behind the plotly.py writing the
figure JSON — `plotly-cartesian-2.27.0` (©2023) against plotly.py 6.9.0, whose
`get_plotlyjs_version()` reports 3.7.0. Nothing errored, because an older
runtime silently ignores attributes it does not know; the skew was invisible
until measured.

Shipped together, since they share the same ~40 lines and the bump invalidates
any recorded digest:

- **`PLOTLY_CDN` → `plotly-cartesian-3.7.0.min.js`**, with
  `test_plotly_cdn_version_matches_the_installed_plotly_py` pinning the two in
  step — the next `plotly` bump in `requirements.lock` now fails a test instead
  of drifting again.
- **`_ensure_plotly_bundle` / `_ensure_supabase_bundle` collapsed into one
  `_ensure_bundle(..., required=)`**, keyed on **content hash, not file
  existence**. Pinning a version pins a URL, not an artifact; these bytes are
  served to readers, and `supabase.min.js` runs with access to a signed-in
  reader's auth session. A digest mismatch is fatal for *both* bundles and the
  bytes are never written to disk — caching them would serve them on the next
  build before the check could run again. `required=False` still softens a
  download *failure* (no login beats no dashboard), which is a different
  condition from a substitution.

Hash-keying is also what makes a bump *land*. `dashboard/assets/` is gitignored,
so the old existence check meant any machine holding 2.27.0 kept serving it
forever after the constant moved — the bump would have taken effect in CI (cold
cache every run) and on no developer's laptop. Confirmed on the real rebuild:
the stale bundle was detected and replaced automatically.

**Verified in a browser, both themes, 1400×1000** (a collapsed viewport makes
Plotly size charts to 2px and emit `<text> attribute y: "-Infinity"` — an
artifact that cost some time to rule out):

| chart | on 3.7.0 |
|---|---|
| Drill-down | 5 traces, 5 lines + 65 points |
| Movers | 18 bars |
| History | 20 traces, 20 lines + 239 points |
| Backtest | 2 lines, legend and axes intact |
| Correlation | 18×18 heatmap, colorbar, both axes labelled |

Dark/light re-theming round-trips (`paper` `#F5F0E6` ↔ `#2A2619`, trace
`#5A6F49` ↔ `#A9C48E`, all 20 history traces surviving the `newPlot` re-theme),
and a clean tab sweeping all six chart tabs in both themes logs **zero console
errors**.

Two things were A/B'd against 2.27.0 on an otherwise byte-identical page rather
than assumed:

- the **correlation heatmap's narrow aspect** (304×304 inside a 1296px svg) is
  **pixel-identical** on both bundles — pre-existing layout, not a 3.x default
  change;
- the **empty RRG tab** is empty on both — a real bug, but a pre-existing data
  one. Logged as its own Queued item rather than folded into this PR.

**12 test cases added** — 2 static in `test_build_assets.py`, 10 in the new
`tests/test_bundle_integrity.py`. Sabotage-verified: existence-check-instead-of-hash,
write-before-verify, mismatch-tolerated-when-not-required, version-reverted, and
plotly-wired-to-the-supabase-digest are each caught by the intended test.

**Review caught a real gap in that set.** The original sabotage list claimed
"digests-swapped", but only the *call site* had been sabotaged; swapping the two
constants' **values** moved both sides of every assertion together and left
12/12 green. Nothing tied a pinned digest to the bytes its own URL serves.
Closed by two tests reading the vendored artifact itself —
`test_pinned_digest_is_the_digest_of_the_vendored_artifact` (parametrized over
both bundles) and `test_vendored_plotly_is_the_version_plotly_cdn_names`, which
chains URL → digest → bytes so a self-consistent but wrong pin cannot read as
healthy. Both skip when the artifact is absent (clean checkout), where
`_ensure_bundle` fails the build loudly anyway. Re-running the reviewer's exact
sabotage now fails both parametrized cases.

- **The price as-of date is now persisted, and shown in the health panel** (2026-08-23).

  Closes the last remaining bullet of the "As-of alignment — remaining
  consumers and observability" Parked item, which is deleted with this change.

  `align_cohort_asof` (`src/data/prices.py`) already computed `asof` and
  `asof_spread_days` into its `stats_out` dict, and `scan.py` already read
  that into a local `_price_stats` dict — but never carried the two values
  into the `_health` dict that `save_scan` actually persists. "Which date was
  this snapshot scored on?" was answerable only from a scan's log line, or —
  how the weekend cache-staleness bug (Done, 2026-08-22) was actually found —
  by hand-diffing the price cache against `date.today()`.

  Not a Supabase migration: this repo's convention for a new `scans` column is
  entirely code-side. `init_db()` runs an idempotent `ALTER TABLE ... ADD
  COLUMN IF NOT EXISTS` for every health column on each scan/build run, so
  adding `prices_asof DATE` and `asof_spread_days INTEGER` to that list is the
  whole migration — no CLI, no view, no RLS surface, since `get_latest_health`
  reads `scans` directly over the same privileged connection that writes it.

  The health panel's existing "Prices" row now appends `· as of 2026-08-06 (2d
  spread)` when the column is populated — verified live by simulating the
  fragment client-side, since the DB's current latest scan predates this
  column and legitimately has nothing to show yet (confirmed: no literal
  "None" leaks, the row degrades to its pre-existing three fields). Guarded on
  `health.prices_asof` truthiness rather than `is not none`, deliberately: old
  scan rows carry the column with a null value, not a missing key, and Jinja's
  Undefined is falsy the same way None is — so the truthiness check is the one
  guard that is correct whether the key is null or genuinely absent.

  **Deliberately not built: a colored staleness badge.** The backlog text said
  persisting this "would have made the weekend bug visible in the health
  panel" — a bare informational value already delivers that (a reader on a
  Saturday scan seeing "as of Thursday" is the same mismatch caught earlier by
  hand-querying SQL). Green/amber/red thresholds and whether weekends need
  special-casing are a real design decision the backlog text never asked for;
  shipped the plain value and left the badge as a follow-on rather than
  silently inventing thresholds.

  **Code review's own sabotage-verification caught a real coverage gap.**
  Removing the two columns from `get_latest_health`'s `_health_cols` list left
  every existing test in `test_state_health.py` green, because every test that
  exercises that function mocks `_read_sql` wholesale and hands back an
  already-complete row — none of them inspect the constructed SQL text, so a
  column silently dropped from the SELECT (which a real DB would then simply
  never return) had no test watching for it. Added a test that reads the
  actual query `_read_sql` was called with, mirroring how
  `test_init_db_adds_health_columns` already checks `init_db`'s executed SQL
  rather than trusting a mocked return value.

  Also added: a `_persist_scan` unit test (scan.py), which had zero coverage
  at that granularity before this change.

  **Code review found a real content-gating leak this change would have made
  worse, and it's fixed.** `dashboard/build.py`'s lag-gating block re-caps
  every other per-scan data source (`all_scores_df`, `history_df`, `rrg_df`,
  `signals_df`, `sentiment_signals_df`) to the lagged scan a guest actually
  sees — `health_row` was the one source never touched by it.
  `get_latest_health(conn)` ran once, unconditionally, before the gate, so a
  guest's health panel showed the **true** latest scan's `run_at` regardless
  of the 7-day lag — and, once this branch added `prices_asof`/
  `asof_spread_days`, would have leaked the true price as-of date too. Same
  class of leak the `sentiment_signals_df` re-fetch already exists to
  prevent, with an explicit comment saying so — the health panel was missed
  when that fix landed.

  Fixed with a new `get_health_for_scan(conn, scan_id)`, mirroring the
  existing `get_signals_for_scan`/`get_sentiment_signals_for_scan` pattern,
  called from inside the gating block. **Verified live, both directions**:
  reverted the fix, rebuilt with gating active (auth configured locally) —
  the panel showed `2026-08-23T07:04:01` (today's true latest scan, scan_id
  170); restored the fix, rebuilt again — the panel showed
  `2026-08-16T08:09:22` (scan_id 163, the lagged scan `apply_leaderboard_lag`
  actually selected for this build). Confirmed in the browser as well as the
  built HTML.

  Review's second finding — the three-way hand-duplicated `_health_cols` list
  across `init_db`, `save_scan` and `get_latest_health` — is fixed in the
  same change: extracted to a single module-level `_HEALTH_COLUMNS`, shared
  by `save_scan`, `get_latest_health` and the new `get_health_for_scan`
  (`init_db`'s own DDL loop keeps separate `(name, type)` pairs, since a
  plain name list can't carry the SQL type and the two lists can't
  meaningfully diverge — `init_db` only ever *adds* columns). A new test
  reads the actual SQL `get_health_for_scan` sends, asserting it requests
  every name in `_HEALTH_COLUMNS`, so the two functions can't silently drift
  apart on which columns they read.

- **Desktop now shows the scan id/date on the Sentiment page** (2026-08-23).

  Split off the "Sentiment page pinned to lag" item once its copy-fix half
  shipped (2026-08-22): the empty state named the snapshot, but the *populated*
  state — sentiment actually showing — still didn't, on desktop. There was no
  desktop element for it at all: `index.html.j2` gets its date from the Stage 4
  summary strip (`.strip-subline`), but `sentiment.html.j2` has no strip of its
  own, and the shared header's own comment claiming "the desktop meta-cluster
  chips already carry the scan id/date" was stale — they carry SPY/VIX only.

  Added a `.desktop-scan-meta` span to `_header.html.j2`, guarded on
  `active_segment != "sectors" and scan_date` — the same guard, same place, and
  same reasoning as the market-context chips the Stage 4 review restored to
  this header for the identical reason (the sentiment page sharing a header but
  not a strip).

  **The obvious move — reuse `.scan-meta` — was the trap.** That class already
  exists (the auth email label's style) and is hidden at `max-width: 420px`.
  Reusing it here would have shown the scan date TWICE between 421px and
  600px: once from `.mobile-scan-meta` (hidden above 600px), once from a
  wrongly-still-visible `.scan-meta`. Gave it its own class instead, hidden at
  the exact complement of `.mobile-scan-meta`'s boundary — verified live at
  600px (mobile) and 601px (desktop): exactly one visible at each, no gap, no
  overlap. Also confirmed `index.html.j2` renders no duplicate — its own strip
  still covers it there.

  Renamed `mobile_scan_prefix` → `scan_prefix` in the same change: it now
  labels three renderers (the mobile echo, the strip subline, and this new
  desktop indicator), and the old name would have been actively wrong the
  moment a desktop element used it.

  **A CSS regex test-authoring bug, caught before it shipped.** The first
  version of the boundary tests used `[^}]*` to scope a check inside
  `@media (max-width: 600px) { ... }` — which cannot cross the closing brace of
  `.mobile-scan-meta { ... }`, a sibling rule inside the *same* media query, and
  the file has **four** separate `@media (max-width: 600px)` blocks, so a
  looser match would have silently landed in the wrong one. Same block-boundary
  hazard CLAUDE.md documents for BACKLOG.md's `## ` scan, hit here in CSS
  instead of Markdown. Fixed with a matcher that only accepts a closing `}` at
  column 0 (real rules are always indented) and enumerates every matching
  block rather than trusting the first one found.

  **Code review found two real cleanup defects, both fixed.** `.desktop-scan-meta`
  had been given a byte-identical, second copy of `.scan-meta`'s four
  declarations rather than sharing them — three independent review angles
  flagged it, since nothing tied the two rule bodies together and a future
  visual tweak (e.g. the dark-theme retint already on the backlog) could hit
  one and silently miss the other. Merged into one comma-selector rule; the
  two classes still get separate `display` rules in `_responsive.css.j2`,
  which is the only thing that legitimately needs to differ between them.
  Fixing this broke `test_scan_meta_meets_floor` — its `_rule_font_size()`
  helper required a selector to be followed immediately by `{`, which a
  comma-selector list never is. Generalized the helper to accept `,` or `{`
  and added `test_desktop_scan_meta_meets_floor` alongside it, so the new
  class carries its own floor assertion rather than inheriting one silently.
  Separately, the page-scoping guard (`active_segment != "sectors"`) was
  checked twice — once per conditional block in the meta-cluster — instead of
  once around both; consolidated into a single wrapping `{% if %}`, each inner
  block keeping only the condition specific to it. Both fixes verified live
  (chips and scan-meta both still render correctly at 1440px) and pinned by
  new regression tests, each sabotage-verified.


- **Sentiment empty state now explains itself** (2026-08-22).

  Reported as a bug — the Sentiment tab read "No news sentiment for this
  snapshot" while the leaderboard beside it looked live. It was not a bug: the
  7-day content gate was dragging an 11-day hole in the data across the page
  (FinBERT was dead for scans 153–163, 2026-08-06→08-16), and the page was
  faithfully reporting an absence. It just could not explain itself.

  Three things made it unreadable, and the last one is why the copy alone was
  not the whole fix:

  - It said "the snapshot shown here" while **never naming the snapshot**. On
    desktop this page shows no date anywhere: `.mobile-scan-meta` is
    `display:none` above the mobile breakpoint and the lag banner is
    index-only.
  - It implied a fresher view existed ("or when this page is showing an earlier
    scan than the most recent one") without saying that **signing in cannot
    reach it here** — while the leaderboard beside it visibly does jump to
    today. The empty state is a build-time Jinja branch, so that element cannot
    change per reader. (This entry first said the page "loads no auth.js at
    all"; review proved that false — `_footer.html.j2` loads it under
    `{% if auth %}`. Sign-in does work here; what is missing is any client-side
    re-fetch of `sentiment_signals`, since `upgradeLeaderboard()` returns early
    without a leaderboard table. The reader-visible claim in the copy is
    unaffected.)
  - It pointed nowhere. Because of the lag, this page reflects an outage about
    a week late. The health panel flags one the same day (a FinBERT failure
    records `0/N` and scores a red badge — see the 2026-08-16 entry), so that
    is where a reader asking "is it broken *now*?" belongs.

  The gated branch now names the scan and date, states the gate rule from
  `gating.LAG_DAYS` (passed through as `lag_days`, never written into the copy
  as a literal), says signing in will not move it, and points at the health
  panel. The first draft said "runs N days behind the newest scan", which
  review caught as wrong: `_pick_lagged_scan` takes the newest scan at least N
  days old *relative to now* and never measures against the newest scan, so if
  scans stop the lagged pick becomes the newest scan and the data can be weeks
  stale while the copy still claims exactly N days — wrong in exactly the
  outage the copy exists to explain. Now phrased as the rule ("the newest scan
  at least N days old"), which stays true however stale the data gets. Guarded on `auth`: an unconfigured build has `lag_active = False` and
  renders the *latest* scan, where every word about lag and signing in would be
  false — that branch keeps the "source recorded nothing" wording.

  Interpolated values sit outside the `data-i18n` spans, following the lag
  banner's prefix/value/suffix split: `applyLang()` replaces an element's whole
  `textContent` from the SV table, so a scan id inside one would be wiped the
  moment a reader switched language.

  **A defect the tests missed and the browser caught.** All assertions passed
  while the page rendered *"which runs 7days behind"* — each test checked its
  own substring in isolation and none looked at the seam between an
  interpolated `<strong>` and the span after it. Fixed with a text node between
  the elements (not leading whitespace inside the translatable span, which the
  SV string would drop), and pinned by a test that strips tags and rejects a
  digit running into a word. Verified live in both languages afterwards: the
  scan id, date and lag survive the EN→SV switch intact.

  The signed-in-upgrade half of the original item was **declined**, not
  deferred — see Queued for the reasoning.


- **Non-scan price consumers: correlation aligned, forward-return windows capped** (2026-08-22).

  Ships two queued items that turned out to touch the same files — and the
  backlog was wrong about one of them, which changed what got built.

  **"Same defect, lower stakes" did not hold.** The as-of item listed
  `correlation.py`, `badges.py` and `validation.py` together as consumers that
  should call `align_cohort_asof`. But that function slices every series to a
  shared as-of date and **drops** tickers lagging the cohort by more than
  `MAX_ASOF_LAG_DAYS` (4). That is right for a cross-section and wrong for
  `badges.py`/`validation.py`, which measure per-ticker forward returns from
  past scan dates: aligning them would delete themes from the sample and
  shorten its newest forward windows. Applying it there would have been a
  regression dressed as a fix.

  All **seven** `fetch_prices` callers, checked individually:

  | caller | `end` | shape | outcome |
  |---|---|---|---|
  | `scan.py` | today | cross-sectional | already aligned |
  | `correlation.py` | today | cross-sectional | **now aligns** |
  | `macro.py` | today | two indices vs own history | neither needed |
  | `backtest.py` | today | replay over history | neither needed |
  | `scripts/horizon_sweep.py` | today | replay over history | neither needed |
  | `badges.py` | +15d | per-ticker forward returns | **`end` clamped** |
  | `validation.py` | +30d | per-ticker forward returns | **`end` clamped** |

  **The clamp — and where it lives.** New `capped_end()` in
  `src/data/prices.py`, called by **`fetch_prices` itself** rather than by each
  caller. `end` is exclusive and is the mechanism keeping an in-progress session
  out, while `_cache_is_fresh` never receives `end` and always measures against
  today — so *one* caller passing a future `end` poisons the shared
  `data/cache/` for every other caller, `scan.py` included. Enforcing it at the
  chokepoint makes that structural instead of a rule seven call sites have to
  remember.

  It was written the opt-in way first, and review is what moved it: the initial
  audit said "five callers" and **missed two** (`backtest.py`,
  `scripts/horizon_sweep.py` — both safe, both already `end=today`, but the
  table presented itself as exhaustive). Undercounting the callers of an
  invariant while implementing it per-caller is precisely the failure mode the
  chokepoint removes.

  One claim that did not survive review either: "clamping returns identical
  data" is false after the close. `end` is exclusive, so a post-close cache miss
  now forgoes today's completed bar and one forward-return observation. That is
  the same bar `scan.py` gives up, for the same reason — nothing downstream can
  distinguish a partial candle from a real close once it is cached — but the
  justification was wrong and is now stated properly in `capped_end`.

  **The alignment.** `_compute_correlation_matrix` builds `pd.DataFrame(closes)`
  across the **union** of every ticker's dates, then takes `returns.tail(60)`.
  One series running three days past the rest contributes three rows that are
  NaN for everyone else, so each pair gets fewer than 60 usable observations —
  silently, because `.corr()` drops NaN pairwise and still returns a number.
  Verified live after the change: today's cohort logs *"all 18 ticker(s)
  already as-of 2026-08-21"*, so the matrix is unchanged and the guard is in
  place for when they do stagger. (That 2026-08-21 as-of on a Saturday is the
  weekend-staleness fix from earlier the same day working.)

  Two things found while doing it, both recorded rather than glossed:

  - `correlation_date` is computed and returned in the page context but **no
    template renders it**, so switching it from `max(all_dates)` to the aligned
    as-of has no visible effect today. Fixed anyway (the correct value is free
    now) and the test says plainly that it is currently unrendered — the first
    draft of that test claimed it "labels the heatmap", which is not true.
  - The module docstring asserted "Callers pass `end=today`" as a flat fact
    while two callers did not. Rewritten to state the invariant *and* name the
    two callers that need `capped_end` to hold it up.

  Sabotage-verifying the new tests caught two of them passing when they should
  have failed — the same comment-trap that bit repeatedly during the leaderboard
  work. Deleting the real `capped_end(...)` call left "See capped_end()." in the
  comment beside it, and deleting the `align_cohort_asof(prices)` call left the
  name in the import line. Both now strip `#` comments and match on the call
  (`align_cohort_asof(prices`), not the bare name.


- **Trend badge moved beside the setup badge; Trend column removed** (2026-08-22).

  Closes the last open finding of the 2026-08-09 design audit ("badge/trend
  hierarchy is inverted against the copy"), which completes that item — its
  Queued section is deleted with this change.

  **The finding as written was stale.** It described `▲ Enter` as a loud tinted
  pill against a Trend column reduced to "a 9.84px arrow". Re-measured in the
  browser before touching anything: the setup badge is 60.4×22.4px (1351px²,
  12.25px/600) and the Trend badge is 49–63×24px (**1185–1523px²**, 12px/600) —
  identical weight, identical tint alpha, and Trend is the *larger* of the two
  in the rising state. The `.traj-badge` restyling had already closed the
  loudness gap the audit measured. Nothing to fix there.

  **What was actually wrong was distance, not weight.** `_methodology.html.j2`
  does not treat the pairing as a contradiction — it prescribes it: the badge
  describes the *band*, "a theme collapsing fast but still ranked first will
  read Enter", and "the separate Trend column is what tells you it is
  deteriorating — the two are meant to be read together." That makes adjacency a
  layout requirement, and desktop failed it: the two badges measured **651–763px
  apart** at 1440px wide, four columns between them. Mobile already had it right
  (77–82px, inside one card).

  Worse, the two disagreed about which signal led. Desktop gave the
  name-adjacent slot to the setup badge and put Trend in column 6; the mobile
  card put *Trend* on line 1 beside the theme name and demoted the setup badge
  to a row below. Same two signals, opposite priority, same product.

  The badge now renders inside `.theme-cell` after the setup badge, and the
  Trend column is gone (6 → 5). Measured after: **8px apart, same row**, no
  horizontal overflow at 1440px or 375px.

  Three things that made this far smaller than it looked, all verified rather
  than assumed:

  - Every `cells[...]` reference in the codebase addresses index **0 or 1**, so
    removing the *last* column shifted nothing.
  - The Trend `<th>` carried no `onclick`, so `sortTable(0..4)` was untouched;
    the trend filter chips read `tr.dataset.trend`, not the column.
  - `renderMobileCards()` finds both badges by **class**, not cell index —
    mobile needed **zero** changes and re-measured byte-identical (77px gap,
    Trend still on line 1). The new
    `test_mobile_cards_find_both_badges_by_class_not_by_cell_index` pins that,
    because addressing the cells positionally is the obvious "simplification"
    that would re-break it on the next column change.

  Two details that would have been silent losses:

  - The removed `<th>` held `title="Rank slope over last 3–5 scans"` — the only
    on-page explanation of what Trend measures. Rehomed onto the badge as
    `title` + `data-i18n-title="trend_tip"` (new SV string; `col_trend` deleted
    as dead).
  - `.traj-word`'s `font-family: var(--font-body)` existed to undo
    `tbody td:nth-child(n+4)`'s mono, which no longer applies at column 2. Rule
    kept as defensive, its comment rewritten — it had become actively
    misleading about why it exists.

  Also found while measuring, and **not fixed here** — logged as its own queued
  item: the rescore path's `traj.textContent = ...` destroys the badge's inner
  spans and would degrade Trend back to a bare glyph, which is precisely the
  audit's original complaint. Dormant only because the control that triggers it
  is withdrawn.

  `colspan` went 6 → 5 in four places; the fifth `colspan="6"` in the file
  belongs to the History *scans* table, which genuinely has six columns and was
  verified before being left alone. Two pre-existing tests
  (`..._emit_the_same_column_count`, `..._colspans_match_the_column_count`)
  already guard the cross-builder invariants and stayed green throughout.

  **Code review caught three regressions, all in the paths the first live check
  could not see.** Worth recording because two of them were invisible precisely
  *because* of how the badge is gated:

  - `applyHorizonBadges()` appended the setup badge to the theme cell, landing
    it **after** the Trend badge. On the build that ships this is the only
    writer — `badges_gated` bakes no badge — so production would have had the
    reverse of the order this change exists to create, while an ungated build
    had it right. The first live verification missed it because the check
    hand-injected the badge in the intended position instead of letting the
    real function place it; re-verified afterwards by driving
    `applyHorizonBadges()` itself, which is what the fix is pinned on.
  - `auth.js` fell back to `"—"` when a row had no trajectory. Harmless in its
    own `<td>`; inside the theme cell it is a bare text node, and
    `.theme-cell > * + *` spaces only *elements*, so it rendered jammed onto the
    ticker as `URA—`. Now empty — absence of a badge is already how the board
    says "no trend", which is the same reasoning that dropped
    `scan-history.js`'s placeholder in this change.
  - The rehomed tooltip was added to the template but not to `auth.js`, so the
    explanation would have been missing for exactly the readers who see a setup
    badge to pair Trend with. The test now asserts it across both builders
    rather than the template alone.


- **Weekend scans scored Thursday's close, not Friday's** (2026-08-22).

  `_cache_is_fresh` (`src/data/prices.py`) took `expected` =
  `_expected_latest_close(today)` and then applied a 1-day grace on top. On a
  weekday the two agree exactly — `end` is exclusive and callers pass
  `end=today`, so a cache fetched today legitimately ends yesterday, and the
  grace is what makes that pass rather than slack. On a **weekend** `expected`
  had already walked back to Friday, a COMPLETED session, and the grace then
  walked back one more — so a Saturday or Sunday run accepted a cache written
  Friday morning (last bar: Thursday) and never fetched Friday's close.

  Fixed by requiring the last completed session strictly before today
  (`_expected_latest_close(today - 1 day)`) with no grace. Verified this
  preserves all six pre-existing freshness behaviours exactly: on a weekday the
  new boundary and the old grace boundary are the same date, so the only
  behaviour that changes is the weekend one that was wrong.

  **No market-hours/timezone logic was needed**, which the Queued item had
  assumed ("a correct rule has to be market-hours aware"). Because `end` is
  exclusive, a session's bar only becomes obtainable the calendar day *after*
  that session regardless of what time the run happens — so "newest obtainable
  close" is a pure calendar question. The holiday grace turned out not to be
  load-bearing either: the pre-existing
  `test_cache_stale_friday_on_tuesday_after_holiday` already asserted that a
  Monday holiday causes a refetch and called it harmless.

  **Confirmed live on the production cache**, on the Saturday this shipped:
  20 of the 50 cached tickers held Thursday 2026-08-20 as their last bar while
  Friday 2026-08-21 was a completed session — all 20 would have been served
  stale to that day's scan under the old rule, and are correctly refetched
  under the new one. 1014 passed.

- **Desktop controls row — curated filter chips + a "More filters"
  disclosure** (2026-08-22). Plan:
  `sector_momentum-notes/plans/2026-08-22-controls-row-chip-curation.md`.

  - **One "Controls row" per the spec, not two.** The old horizon row and
    filter-bar row merge: HORIZON control and four stats stay left, three
    curated chips (`Top 5`, `↑ Rising`, `Composite > 0`) plus a dashed
    `More filters` chip sit right-aligned. The full nine-chip set moves,
    unmodified, into a new `<details class="more-filters">` — the same
    native disclosure `.rank-settings` already used one control over,
    right down to its popover positioning and mobile full-width override.
  - **Two structural decisions resolved with the user before planning,
    not guessed**: curated chips are duplicates sharing state with the
    full set (not a physical move — that would leave the Trend group
    showing only `Flat`/`Falling` and the Threshold group showing only
    `Positive change` once disclosed), and `More filters` is a native
    `<details>`/`<summary>`, matching `.rank-settings` beside it.
  - **The sync mechanism**: `_wireFilterChips()`/`clearFilters()` widen
    from `#leaderboard-filter-bar .filter-chip` to any element carrying
    `data-filter-group`/`data-filter-value`, and a new `_syncChipState()`
    updates every element sharing a group/value pair — clicking either a
    curated chip or its full-set counterpart updates both.
    `applyFilters()`'s own matching logic is untouched.
  - **Two follow-on fixes the restructuring itself required**:
    `setFilterBarVisible()` (guest/history gating, `scan-history.js`) now
    also hides/shows the curated chips, not just the disclosed set — past
    scan rows carry no filter data-attributes, so a curated chip left
    visible would silently do nothing. `filter-count`/`filter-clear` move
    out of the disclosure into the always-visible row, so collapsing
    `More filters` after picking a full-set-only chip doesn't hide the
    only sign a filter is active.
  - **Stage 3's mobile scroll hack for `.filter-bar` is retired**, not
    just superseded quietly — the full set is behind a disclosure now,
    not always visible, so wrapping reads better than a forced
    horizontal scroll. `BACKLOG.md`'s own note on this item predicted the
    exact reversal when Stage 3 shipped the stopgap.
    `test_control_row_scrolls_horizontally_not_wraps` is deleted, not
    skipped — the property it guarded is no longer true by design.
  - **Four bugs found and fixed live, none by the plan's own tests**: a
    regex requiring `\S+` broke against the two-word Swedish translation
    "Fler filter"; a sync-mechanism test checked the wrong function's
    body for the selector construction (the implementation extracted it
    into a sibling function, `_syncChipState`, that
    `_wireFilterChips()` merely calls); a `@media (max-width: 600px)`
    block-delimiting regex matched clean across a boundary into an
    unrelated `@media (pointer: coarse)` block, since this file has
    several separate `max-width: 600px` blocks; and `.control-chips` had
    no `flex-wrap` of its own, so its six children overflowed 7.66px past
    a 375px viewport instead of wrapping — measured via
    `getBoundingClientRect()`, since `document.documentElement.scrollWidth`
    read 375 throughout and never flagged it.
  - **Three more bugs found by a whole-branch review pass, after both
    tasks were green:** `.control-chips` had no right-alignment
    mechanism (`.horizon-row` is a plain flex-wrap row with no
    `justify-content`) despite this same Done entry's own text above
    claiming the chips "sit right-aligned" — fixed with `margin-left:
    auto`, measured live: an 811px gap at 1280px before the fix.
    `.control-chip`/`.more-filters summary` were missing from the
    `pointer: coarse` 44px touch-target rule every sibling control in
    the row already gets. `clearFilters()` hand-rolled its own copy of
    the `_syncChipState()` pressed-state toggle — extracted into a
    shared `_setChipPressed(el, active)` both now call. 1010 passed.
  - **Deliberately left as follow-up, not fixed here:** `.more-filters`'s
    popover CSS duplicates `.rank-settings`'s almost verbatim instead of
    sharing it (the missing-touch-target bug above is a direct
    consequence of that duplication already drifting once) — a real
    DRY opportunity, but merging them touches `_sentiment.css.j2`,
    untouched by this branch, for a currently-cosmetic gap. Two
    independent `<details>` popovers (`.more-filters`, `.rank-settings`)
    have no mutual-exclusion, so both could render stacked if opened
    together — currently unreachable, since `.rank-settings` only
    renders when `SENTIMENT_RANKING_ENABLED` is true. Neither is worth
    the risk of touching more surface area for an inactive path.

- **Leaderboard horizon segmented control — Stage 5 of the leaderboard
  redesign, the last stage** (2026-08-22). Plan:
  `sector_momentum-notes/plans/2026-08-22-leaderboard-redesign-stage5-horizon-control.md`.

  - **`.horizon-btn` pill buttons (Medium/Long) replace the visible
    `<select id="horizon-select">`**, matching `.theme-toggle`'s pattern
    under new class names (`.horizon-toggle`/`.horizon-btn` — not literally
    shared, so a future `.theme-btn` change doesn't silently reach the
    horizon control). The `<select>` stays in the DOM, `display: none` —
    `switchHorizon()` reads it back internally at two points, so removing it
    would mean rewiring those reads (Stage 1's spec had already resolved
    this: keep it, visually hidden). A click forwards to the existing
    `switchHorizon(key)` unchanged; a new `updateHorizonToggleUI(key)` keeps
    the buttons' `aria-pressed` in sync from both `initHorizonSelect()` and
    `switchHorizon()`, so a programmatic call (a deep link, a test, the
    hidden select's own `onchange`) never leaves the two controls
    disagreeing. `label` became a plain eyebrow `<span>` (the element it
    labelled is no longer the focus target), which also meant dropping the
    trailing colon from `horizon_label`'s copy — restyled as an eyebrow, not
    a form label.
  - **A fourth backtest stat, "sell past rank N".** Reuses
    `Horizon.exit_rank` (`src/horizons.py`, already `top_n + buffer`) rather
    than re-deriving the formula a third time in JS — threaded through
    `horizons_json` alongside the three fields already there. Stats now
    render in the spec's exact order: held, sell past rank, trades/yr,
    median hold (the pre-Stage-5 order was held, median hold, trades).
  - **Two test bugs found and fixed while executing the plan, not by the
    plan's own review:** a `text.count(...)` assertion that always read 1
    against raw Jinja template source, since a `{% for %}` loop appears once
    textually no matter how many horizons it renders; and a sabotage-verify
    pass that passed against commented-out code, because the substring it
    checked for survives inside the comment itself — the same "comments are
    page content" trap Stage 3 (once) and Stage 4 (twice) already hit, a
    fourth time now.
  - **Dead CSS caught while reviewing the plan, before writing any code:**
    `.horizon-row label` styled the `<label>` this stage removes; left
    behind it would have no matching element.
  - **A fourth dead-CSS find, this time by whole-branch review after both
    tasks were green:** `#horizon-select` was still listed in the
    `pointer: coarse` 44px touch-target rule (`_responsive.css.j2`) even
    though it is now permanently hidden — dead weight on a control that no
    longer needs it, while `.horizon-btn`, the real tap target, was never
    added. The regression test hit "comments are page content" a fifth
    time while being written: its own explanatory comment named both
    selectors in prose, so a bare substring check on either assertion
    passed against the comment alone — fixed by stripping `/* */` block
    comments before asserting. 994 passed.

  Deliberately out of scope, split into its own Queued item so it isn't
  lost: the desktop "Controls row" filter-chip curation (a curated `Top 5` /
  `↑ Rising` / `Composite > 0` subset + a "More filters" disclosure) the
  same spec section describes — the spec's own "Suggested order of work"
  list separates Stage 5 as "the horizon segmented control + the four
  stats" only, matching the 1:1 mapping every prior stage followed between
  a Suggested-order-of-work bullet and what it shipped.

- **Leaderboard summary strip — Stage 4 of the leaderboard redesign**
  (2026-08-21). Plan:
  `sector_momentum-notes/plans/2026-08-21-leaderboard-redesign-stage4-summary-strip.md`.

  - **A 3-cell strip between the command bar and the tab bar.** Cell A
    "Today's read", Cell B "In the buy band", Cell C "Market context" — a
    1px grid gap over a `--border` background draws the dividers, so no cell
    carries its own border and none doubles at the seams.
  - **The sentence rule departs from the spec, deliberately.** The spec
    suggested naming "the top-2 themes' shared character if the top 4 share a
    tag". **No tag concept exists** — `config/themes.yaml` themes carry only
    `ticker`, `gdelt_keywords`, `unbuyable` — so that branch had no data
    behind it, and inventing a taxonomy would have made the headline sentence
    assert groupings the data cannot support, which is the exact failure the
    spec's own risk note warns about. The shipped rule states only what the
    data supports: the rank-1 theme leads, and the second clause is the sign
    of the mean change score across the bottom half, with a `DRIFT_EPS = 0.05`
    dead band so the cell does not flip between "picking up" and "sliding" on
    noise. `dashboard/digest.py`, 17 tests.
  - **Python returns facts, never prose** (`{"lead_theme", "drift"}`). Every
    word lives in the template behind a `data-i18n` key. This is not style: the
    i18n pass has no variable-interpolation mechanism, so a sentence assembled
    in Python could not be translated at all without inventing a `data-i18n-*`
    attribute the pass does not read — which is silently inert. Theme name
    first, since theme names are never translated and theme-first reads
    correctly in both EN and SV.
  - **Cell B cannot be baked, and isn't.** Buy-band membership depends on the
    *active* horizon — client-side state the reader switches at runtime — so
    baking it would be wrong for every reader on Long and stale the moment
    anyone switched. `renderBuyBand()` reads `.in-band-rail`, which
    `applyHorizonBadges()` already writes from the active horizon's `top_n`,
    and hangs off the same `applyBandBoundaries()` funnel Stage 3's
    `renderMobileCards()` uses. Verified live: Medium → 4 pills, Long → 5
    (Defense joins), filters and sorts followed, all without a reload.
  - **Three bugs found at the browser gate, none by the test suite:**
    (1) `applyLang()` inside `renderBuyBand()` recursed —
    `applyFilters()` → `applyBandBoundaries()` → `renderBuyBand()` →
    `applyLang()` → … until the stack blew. Reachable *only* by filtering the
    band empty, so nothing else would have hit it. The empty-state note is now
    baked into the template and toggled, needing no runtime translate call.
    (2) Pills followed table order, so sorting by Theme rendered "1 2 4 3" —
    each pill prints its own rank, so that reads as a bug rather than as the
    sort. The band is a set; it is now always rank-ordered.
    (3) The strip's subline repeated the scan id and date that
    `.mobile-scan-meta` already prints a couple of hundred pixels above it on
    a phone; hidden at that width, same reasoning as Cell C.
  - **The mobile header overflow is fixed as a side effect** — the Queued item
    for it is deleted rather than rewritten. `.meta-cluster` was 484px of
    children in a 375px header, blowing the layout viewport out to 499px and
    rendering the whole page at ~75% scale. Moving the 201px chips button into
    Cell C leaves three children at 274px: measured 375/375, no overflow.
  - **Comments are page content, and three source-scanning tests proved it.**
    Stage 3 already lost a round to a leaderboard-row tag inside a JS comment;
    this stage hit it twice more — `applyLang` inside a comment matched a test
    forbidding the call, and "Scan #161" inside a CSS comment parsed as the hex
    colour `#161` for `test_no_hardcoded_hex_outside_foundation`. The JS test
    now strips `//` lines before asserting; the CSS comment avoids a literal
    id. Worth remembering for Stage 5.
  - **Three more bugs found by a whole-branch review pass, after the plan's
    own tasks were already green:** (1) `todays_read()` was called with
    `leaderboard_rows` (all cohorts) instead of `theme_rows` (THEME-only) —
    ranks are per-cohort, so an unmixed call could have named a retired
    US/EU sector as the lead theme had a scan_id ever mixed cohorts. Not
    exercised by current data; fixed defensively, since this is exactly the
    failure mode CLAUDE.md's `region` warning describes. (2) Cell C's inner
    `{% if macro %}` only hid the chips, not the eyebrow trigger around
    them — the outer `{% if macro or auth %}` the old header block had was
    dropped when Cell C replaced it, so a build with neither still rendered
    a "what these mean" button with nothing beside it to explain. (3) The
    bigger one: `sentiment.html.j2` shares `_header.html.j2` but has no
    summary strip of its own — the plan's Task 2 file list never mentioned
    it, so deleting the header's SPY/VIX/Live chips for Cell C's sake
    silently removed them from the Sentiment page too, with no replacement.
    Restored as a header-only echo gated to non-leaderboard pages
    (`active_segment != "sectors"`), reusing the same `#market-context-chips`
    id `markLive()` already targets. All three caught by the review's own
    finder angles, not by the plan's tests — a reminder that a plan's Task N
    tests only ever check what Task N's author thought to check.

  Deliberately out of scope, left for Stage 5 or their own items: the `.card`
  wrapper drop and panel/tab-bar padding (spec Screen 1 items 3–4), the footer
  `Data health` link (item 9), and Cell B's signed-in Enter/Exit counts line —
  that one needs the gating rules `applyHorizonBadges()` applies, and guessing
  at them is how a guest-safe variant leaks. 984 passed (after the review fixes above).

- **Leaderboard table redesign — Stage 3 of the leaderboard redesign**
  (2026-08-21). Plan:
  `sector_momentum-notes/plans/2026-08-20-leaderboard-redesign-stage3-mobile-cards.md`.

  - **Mobile cards replace the pinned-column table.** `renderMobileCards()`
    (`index.html.j2`) reads the table's own live DOM
    (`.leaderboard-row`/`.band-cut-row`) and rebuilds `.leaderboard-cards`
    below 601px — a read-projection of the table, not a fourth independently
    built row-format, which is what keeps sort/filter/horizon-switch/band-cuts
    working on mobile with no card-specific reimplementation of any of them.
    The old pinned-first-two-columns treatment (`#leaderboard-table
    td/th:nth-child(1)/(2)`) is deleted from `_responsive.css.j2`.
    Wired from the single `applyBandBoundaries()` funnel point (verified
    before implementing, not assumed, that `sortTable()`/`applyFilters()`/
    `applyHorizonBadges()` all already call it) plus directly from
    `scan-history.js`'s `showScan()`, which never calls
    `applyBandBoundaries()` — the same reason Stage 2's band cut rows needed
    their own wiring there.
  - **Real, browser-verified bugs found and fixed during implementation:**
    the composite bar rendered at 0 width (`.cbar-wrap`'s `flex: 1` had no
    flex-container parent once only `compositeCell.innerHTML` was copied,
    not `.composite-cell` itself — fixed by making `.card-line2` a flex
    container); the embedded breakdown copy overflowed ~130px at 375px
    (`.breakdown-grid`'s internals are wider than a card even collapsed to
    one column — fixed with a scoped `overflow-x: auto` fallback, a full
    breakdown redesign judged out of scope for this stage); and
    `applyBandBoundaries()`'s early `return` for non-rank sorts would have
    made the new `renderMobileCards()` call unreachable on those sorts —
    restructured to an `if (rankOrder) { … }` block instead, found by
    tracing control flow rather than trusting a substring-match test.
  - **Mobile header scan-meta row, scrollable control row, stacked footer.**
    A new `.mobile-scan-meta` row (`_header.html.j2`) echoes the desktop
    chips' scan id/date/SPY/VIX below 600px, guarded on `scan_date` (slicing
    an undefined `scan_date` raises in Jinja, unlike a bare `{{ }}` reference
    — caught by `test_leaderboard_filters.py`'s minimal render context, which
    passes no `scan_date`). `.filter-bar` scrolls horizontally as one row
    instead of wrapping across several (`.horizon-row` deliberately excluded
    — it carries prose, not chips). `.site-footer` stacks vertically instead
    of squeezing the disclaimer text against the Methodology/Alerts buttons.
  - **Review finding, verified live and fixed:** every card was emitted with
    `role="button"`/`tabindex="0"`/`aria-expanded` and a toggle handler
    unconditionally, but `scan-history.js`'s past-scan rows carry no
    `data-sector-id` and emit no `.breakdown-row`, so `bdContent` is always
    empty on exactly the path this stage newly wired. Confirmed at 375px on
    scan #159: all 18 cards announced themselves as expandable disclosures and
    revealed a 0px-tall empty panel. The disclosure affordances and the
    `.card-breakdown` div now hang off one `expandable` condition, and the
    click handler is scoped to `[role="button"]`. Three tests pin it (all
    three fail against the pre-fix template). Worth noting for Stages 4–5:
    the first draft of the fix put a literal leaderboard-row tag in a JS
    comment, which `test_badge_gating.py`'s row-tag regex matched in the
    rendered page — template comments are page content, not source-only.

- **Leaderboard table redesign — Stage 2 of the leaderboard redesign**
  (2026-08-20). Plan:
  `sector_momentum-notes/plans/2026-08-20-leaderboard-redesign-stage2-band-cut-rows.md`.

  - **Labelled band cut rows** replace the old invisible `border-bottom`
    cut lines. `applyBandBoundaries()` now inserts real
    `<td colspan="6">` rows reading "BUY BAND ENDS" / "SELL LINE" after the
    horizon's top_n and exit-rank rows, idempotently (removes its own
    previously-inserted rows before recomputing, since sort/filter/horizon-switch
    all call it repeatedly). The `#band-legend` swatch legend is gone —
    redundant now that the rows self-label.
  - Wired into the scan-history view (`showScan()`), which genuinely lacked
    any band cut before this — its rows deliberately carry no `data-rank`
    attribute, so the shared `applyBandBoundaries()` DOM pass can never find
    them; `scan-history.js` now computes its own cut positions from its
    in-memory rank data and builds the row markup via a new shared
    `window.buildBandCutRowHtml()`. The signed-in path needed **no new
    wiring** — `applyHorizonBadges()` (already triggered by
    `sm:leaderboard-upgraded`/`sm:positions-changed`) already called
    `applyBandBoundaries()` at its own end; the plan's premise that this was
    missing was a research error, caught and reverted by whole-branch review.
  - **Real, browser-verified bugs found and fixed during implementation:**
    a first-pass `calc(100% - 260px)` rule width wrapped the note onto two
    lines (switched to a flex `<div>` wrapper inside the `<td>`, not the
    `<td>` itself — avoiding Stage 1's flex-collapse trap); the band-cut
    text was resetting to English on every sort/filter for a Swedish reader,
    since `applyBandBoundaries()` reruns far more often than the
    once-per-row-rebuild cases the existing `data-i18n`-and-wait pattern was
    designed for — fixed with a new `window.translate(key, fallbackEn)`
    helper that bakes in the correct language at build time; and the mobile
    pinned-column CSS (`#leaderboard-table td:nth-child(1)`) was catching the
    new row's single `<td>`, pinning a full-width banner into a 44px sticky
    box — fixed the same way `.breakdown-row` already handles this,
    `position: static` on `.band-cut-row td`.

- **Leaderboard table redesign — Stage 1 of the leaderboard redesign**
  (2026-08-19). Design spec:
  `sector_momentum-notes/specs/2026-08-18-leaderboard-redesign-design.md`;
  plan:
  `sector_momentum-notes/plans/2026-08-18-leaderboard-redesign-stage1-tokens-and-table.md`
  (private companion repo).

  - **6 columns, down from 8**: dropped the always-empty Sentiment column
    (sentiment is alpha and excluded from the ranking, so it was "—" in every
    row) and merged the separate Level and Change columns into one
    stacked-bar cell.
  - **Rank pill with a left rail**: the rank cell got a pill badge plus a
    3px in-band rail, replacing the plain numeral.
  - **Composite bar rescaled 1.5 → 1.6**, values signed with U+2212 (not
    ASCII hyphen) instead of the unsigned formatting the old bar used.
  - **Trend badge gained a word** ("surging", "rising", "flat", "falling",
    "sliding") alongside the existing glyph (↑↑/↑/→/↓/↓↓).
  - Three independent places build leaderboard row HTML and had to change
    together: `dashboard/rows.py` (baked), `renderLatestRows()` in
    `dashboard/assets/auth.js` (signed-in), and the row loop in
    `dashboard/assets/scan-history.js` (past-scan view). A new
    `window.THEME_TICKERS` global (build.py → template → JS) lets all three
    show the theme's US ETF ticker.

  Stages 2–5 of the redesign (band cut rows, mobile cards, summary strip,
  horizon control) are still queued/not yet planned — see the design spec
  for the full roadmap.

- **Acted on 3 of 6 deferred GDELT bulk-fetch polish findings** (2026-08-17)
  — see Queued for the 3 that remain deferred.

  - **Partial-slice-failure warning**: `fetch_theme_headlines_bulk` now logs
    `logger.warning` when `0 < ok < len(urls)`, not just at total failure
    (`ok == 0`). A degraded-but-not-dead day (e.g. 3 of 96 slices unreadable)
    previously only showed up in the `ok/total` INFO line. Sabotage-verified:
    reverting the new branch made the new test fail with the expected
    assertion error, confirming it actually exercises the code path.
  - **Dead code removed**: `GDELT_SECTOR_THEMES` (an 11-GICS-sector theme-code
    map, left over from the sector-cohort retirement) and `_build_query`
    (superseded by `_build_keyword_query`) deleted from `news_sentiment.py`,
    along with the one test class that existed purely to assert on the dead
    constant.
  - **http → https checked, not switched**: confirmed *not* free, contrary to
    the original finding's "switch if free." `data.gdeltproject.org` serves
    HTTPS on port 443, but the certificate is issued for
    `*.storage.googleapis.com` (the GCS bucket fronting it), not for the
    GDELT hostname — every request fails
    `SSLCertVerificationError: Hostname mismatch`. Verified directly with
    `requests` (the library the code uses), not just `curl`. `GKG_BASE`
    stays on `http://`; the comment in `gdelt_gkg.py` explaining why was
    already accurate, just unconfirmed.
  - **Not touched**: `csv.field_size_limit()` global mutation (the original
    review already verified it harmless — no code change was ever indicated,
    just a note) and the "no slices could be read" warning wording — both
    still fine to defer, no new information changes that.

  `pytest -q` → 898 passed, 17 skipped (same total as before: 2 tests
  removed with the dead code, 2 added for the new warning).

- **Widened `gdelt_keywords` for the two themes still below `MIN_ARTICLES`
  after the GDELT bulk-fetch shipped** (2026-08-17) — the cheap lever named
  in *GDELT source alternatives* (see Queued), tried before reaching for
  BigQuery.

  **AgTech & Food Innovation** (`agtech`, `precision agriculture`, `food
  technology`, `vertical farming` — 0 matches) had jargon too narrow to
  appear in general headlines. Added 7 broader terms mapping to KROP's
  actual holdings: alt-protein, indoor farming, ag biotech. Measured against
  the live bulk GKG feed: **0 → 36 headlines** in one run, comfortably above
  the floor (a later run measured 11 — the 24h window is a rolling feed, so
  the exact count varies run to run; both are well above 0).
  **Deliberately excludes "food security"**, tried and then dropped: plain
  substring matching (not topic classification) pulled 4 of that run's 36
  matches from war/famine/geopolitics headlines ("Russia cutting off
  Ukraine's grain exports") with nothing to do with KROP's holdings —
  contamination the widening's own goal argues against. Code review caught
  this.

  **Shipping** (`container shipping`, `freight rates`, `shipping industry`,
  `tanker rates` — 1 match) turned out to be keyworded for the wrong freight
  market: BOAT tracks Baltic Exchange **dry-bulk** futures
  (Capesize/Panamax/Supramax), not container or tanker shipping. Added 7
  dry-bulk-specific terms on top of the existing ones (kept, not removed).
  Measured: **1 → 3 headlines** on the bulk pass — better, but still below
  the `MIN_ARTICLES = 5` floor. The DOC API fallback reads the same widened
  list; a live probe confirmed the longer query (233 chars, 11 OR-clauses,
  up from ~90 chars/4 clauses) is not rejected as malformed — got GDELT's
  429 rate-limit body, not a 400/414 — but could not confirm actual result
  content: this IP is still under the same long-window throttle documented
  in the GDELT bulk-fetch work, independent of this change. Shipping may
  simply be a structurally thin news topic some days regardless of keywords.

  Bulk measurements taken with `src.data.gdelt_gkg.fetch_theme_headlines_bulk`
  against the real 24h GKG window (20s, no rate limit) — the same tool the
  daily scan uses. No test pins the theme keyword lists' content, so nothing
  needed updating beyond `config/themes.yaml`.

- **Sentiment table leaked past the guest lag gate; empty-state copy blamed a
  source outage that wasn't one** (2026-08-17) — a follow-up from the GDELT
  bulk-fetch fix. Once sentiment started working again (scan 164), the Data
  ⇄ Sentiment scatter (built from `history_df`, capped to the lagged scan for
  guests) and the News-sentiment table below it (read via
  `get_sentiment_signals_for_latest_scan`, always the true latest scan)
  disagreed about which scan "latest" meant: a guest could see today's
  News-sentiment table sitting above an empty scatter captioned "usually a
  temporary source outage or rate limit," when the real cause was simply that
  the site's 7-day content lag hadn't reached that scan yet.

  Added `get_sentiment_signals_for_scan(conn, scan_id)` (`src/state.py`),
  mirroring the existing `get_signals_for_scan` pattern (including its
  `sentiment_signals`-table `ORDER BY`, per `_latest_scan_query`'s
  documented rationale), and wired it into `dashboard/build.py`'s lag block
  so `sentiment_signals_df` is re-fetched at `lb_scan_id` alongside
  `signals_df` — the same scan the scatter was already capped to. Reworded
  the empty-state copy (EN + SV) to name both real causes — a genuine source
  gap that day, or the page simply showing an earlier scan — instead of
  guessing at "usually an outage."

  Verified against the live DB: the guest build (auth configured) now shows
  an empty scatter *and* an empty table at the same lagged scan (157); the
  auth-disabled local build still shows the full 18-theme table at the true
  latest scan (164), unaffected.

- **GDELT bulk GKG feed replaces the rate-limited DOC API as the primary
  sentiment source** (2026-08-16) — the daily scan's headline fetch spent
  ~87 minutes, 80% of it (70 min) waiting out 429 backoffs, with 7 of 18
  themes still coming back with zero headlines despite that.

  **Why the API was demoted.** GDELT's DOC 2.0 rate limiter is stateful over
  a long window: a client IP kept failing ~80% of requests even at GDELT's
  own documented 5s spacing, and GDELT's guidance is that high-volume users
  should move to the bulk feed instead. A `User-Agent` change that fixed
  this for another client was tested here too and made no difference
  (browser UA 0/4 successful vs default UA 1/4).

  **What shipped.** Bulk GKG files — published every 15 minutes, no rate
  limit — are now the primary source: 96 slices covering a 24h window
  download in parallel, get matched locally against title text plus GKG
  themes/orgs/names, and are deduped by URL and title
  (`src/data/gdelt_gkg.py`). The DOC API is demoted to a fallback, used only
  for themes still below `MIN_ARTICLES` after the bulk pass, itself bounded
  by a wall-clock budget so a throttled run can't regress to the old
  runtime (`src/data/news_sentiment.py::fetch_headlines`).

  **Live measured results** (2026-08-16, real GDELT): the bulk phase alone
  took 20 seconds, read 96/96 slices, and yielded 50,432 titles covering
  13/18 themes. With the bounded API fallback added on top, coverage
  reached 16/18 themes above `MIN_ARTICLES` (was 11/18), totaling 1,140
  matched headlines. A single slice measured 3.2 MB at 2.11 MB/s.

  **The honest caveat.** An *unbounded* fallback was also measured, and took
  ~89 minutes to rescue just 3 themes on a heavily-throttled IP — as slow as
  the pre-bulk baseline this change exists to fix. That's why the fallback
  carries a wall-clock budget rather than running to completion: the bulk
  path is the actual speedup, and the fallback is now bounded, not fast.

  **Deliberately out of scope**, and now tracked as their own Queued items
  rather than left as a footnote here: *GDELT source alternatives — Web
  NGrams and BigQuery* (both researched and ruled out for now, with the
  reasoning and the cheaper first lever — widening the two thin themes'
  keywords — written down), and *Deferred polish from the GDELT bulk-fetch
  reviews*, which carries the minor findings from the per-task and
  whole-branch reviews with their triage reasons.

  Spec: `/Users/jonasbarte/AI Projects/sector_momentum-notes/specs/2026-08-16-gdelt-bulk-fetch-design.md`.
  Plan: `/Users/jonasbarte/AI Projects/sector_momentum-notes/plans/2026-08-16-gdelt-bulk-fetch.md`.

- **FinBERT sentiment pipeline restored — dead for 10 days** (2026-08-16) —
  the Sentiment tab had shown no data at all since 2026-08-05. Investigated
  end to end (GDELT → FinBERT → persistence → build → render) after the tab
  was reported permanently empty.

  **Root cause.** The sector-cohort retirement (`1ff80d8`, 2026-08-05 11:04)
  deleted the module-level `_finbert_pipeline = None` from
  `src/data/news_sentiment.py` while leaving `_load_finbert_pipeline()`'s
  `global _finbert_pipeline` / `if _finbert_pipeline is None:` in place.
  Reading an unassigned global raises `NameError`, so **every** FinBERT call
  failed. Scan 152 ran 09:53 that morning and is the last scan with sentiment;
  scan 153 the next day was the first to fail. Confirmed in the production log
  for scan 162: `FinBERT sentiment failed (name '_finbert_pipeline' is not
  defined) — sentiment stays NULL for this scan`.

  **Blast radius.** Scans 153–162: `sentiment_signals` gained zero rows,
  `scores.sentiment_score` was 100% NULL, and the three `scans` health columns
  (`finbert_scored`, `finbert_total`, `gdelt_articles`) stayed NULL. The
  dashboard was never at fault — it correctly rendered its "no news sentiment
  for this snapshot" empty state, faithfully reporting the absence.

  **A second, latent bug behind the first.** The same commit also left
  `_compute_finbert_sentiment` concatenating theme-keyed rows (`theme`) into
  an accumulator seeded with `region`/`gics_sector` columns, so both key
  columns arrived NaN against `NOT NULL` schema columns. It had never fired in
  production only because the `NameError` skipped the code entirely — fixing
  the first bug alone would have swapped a silent failure for a failing
  INSERT. Fixed by re-keying the rows before the concat.

  **Why the suite stayed green through all of it.** Every test in
  `test_news_sentiment.py` patched `src.data.news_sentiment._load_finbert_pipeline`
  — mocking out the exact function that was broken. The fix is a test that
  stubs the **external** boundary (the `transformers` module in `sys.modules`)
  so our own loader body actually executes: mock what you don't own, run what
  you do. The stub helper deliberately does *not* create the missing global as
  a side effect, or it would paper over the very defect it exists to catch.
  Added 7 tests, including a real-DB test (`TEST_DATABASE_URL`-gated, runs in
  CI) that the built frame survives an actual `save_scan` INSERT — the layer
  where the second bug bites and where no unit test could have caught it.

  **The detection gap, closed.** Raised by `/code-review` and worth more than
  either bug fix: a FinBERT *failure* and a deliberate `--no-finbert` *skip*
  both left all three health metrics NULL, and `_footer.html.j2` renders that
  as a muted "Skipped" with no badge and no warning dot. The dashboard was
  reporting a 10-day outage as a user preference. A failure now records
  `0/N` instead of NULL, which scores a **red** badge through the existing
  `dashboard.health._badge` and trips `health_any_warn` — springing the health
  panel open on load. No schema change needed. `--no-finbert` still records
  NULL and still reads as "Skipped", so the two stay distinguishable. A second
  review pass caught two ways this could still go quiet — a 0 denominator
  (which makes `_badge` return None and the footer's `or 'green'` fallback
  paint an outage green) and hardcoding `gdelt_articles = 0`, which in the
  real 2026-08-05 shape would have blamed a healthy GDELT for a FinBERT bug.
  Both fixed. A third pass then found the *success* path could reach the
  same 0/0 state, so the final fix went one layer down instead of patching
  scan.py twice: `dashboard.health._badge` now returns **red**, never None,
  for a 0 denominator — covering every branch that reaches it, present and
  future. Finally, the shared root of all of it: `_footer.html.j2` defaulted
  every badge to `badge-green` when `_badge()` returned None — asserting
  health the data does not support. All three metrics (prices, coverage,
  finbert) now fall back to a neutral `badge-unknown`, so "cannot judge"
  never again reads as "healthy". Guarded by twelve tests, all
  sabotage-verified.

  **Also observed, not fixed:** GDELT rate-limits hard. Scan 162 spent
  **87 minutes** (06:49→08:16) fetching 1522 headlines with 60/120/240s
  backoffs, all discarded one line later by the `NameError`. The pacing is now
  at least buying something, but it remains the dominant cost of the daily
  scan — its own item if it becomes a problem.

  838 → 857 tests (20 new; one is `TEST_DATABASE_URL`-gated so it runs in CI,
  not locally). Verified locally end to end with GDELT/FinBERT stubbed: health
  metrics populate, `sentiment_score` fills, and the INSERT tuples carry zero
  NULLs. First real production output lands on the next daily scan.

- **Sub-12px typography floor** (2026-08-15) — closes the last open item of
  "Design review findings (2026-08-09 audit)": "474 elements render under
  12px." Full spec/plan at `sector_momentum-notes/specs/2026-08-15-sub-12px-typography-design.md`
  / `plans/2026-08-15-sub-12px-typography.md`.

  **Re-measurement.** A live, full-page browser walk (every tab, both pages)
  found 72% of the audit's 474-element figure lived inside the collapsed
  per-theme `.breakdown-row` drill-down panel — an opt-in expert view a
  reader only sees after clicking to expand a specific theme, not something
  rendered by default. Excluding it, the always-visible surface was 177
  elements, which collapsed to a small set of shared CSS rules since every
  offender is styled by a class or tag selector, not an inline style.

  **Fixed: 34 CSS rules across 6 files** (`_tables.css.j2`, `_chrome.css.j2`,
  `_guides.css.j2`, `_health.css.j2`, `_sentiment.css.j2`, `_charts.css.j2`)
  raised to a 12px floor — table headers, rank-delta arrows, the Trend
  badge, the filter bar, guide-modal subsection headings, the language
  toggle, market-context chips, the site footer, the gate/lag banner, the
  health panel, tab notes, cohort-selector labels, the signed-in email
  label, the auth email field and status message, the entire Alerts modal
  (intro/warn/status/hz-note/hz-warn/topic-code), the Methodology modal's
  inline code, the horizon-note/review-status/band-legend cluster, the
  scan-history "Showing" badge, and — the most consequential single fix —
  **`.setup-badge`** (the ▲ Enter / ▼ Exit signal badge, the leaderboard's
  single most important piece of UI) and `.unbuyable-badge`, both previously
  9.8px.

  **First pass measured 15 rules, missed 19.** The original design-phase
  measurement was one live browser session, signed out, no modals open —
  structurally blind to anything gated behind sign-in (`.setup-badge`,
  `.scan-meta`) or rendered only inside a closed modal whose markup still
  exists in the DOM (`.alert-prefs` cluster). Caught during this same PR's
  own Task 3 verification: a systematic *static* grep of every `font-size`
  declaration in every CSS file — not just what one browser session happened
  to render — found the remaining 19, cross-checked and confirmed against
  markup. Presented the corrected, doubled scope back before continuing
  rather than silently expanding the shipped plan; decided to close all of
  it in this PR rather than leave a known gap.

  **Two "deliberately quiet" exemptions decided, not defaulted.**
  `.alpha-badge` (9px) stays exempt — its own code comment documents it as
  deliberately the quietest thing in the command bar, and a floor would
  defeat that intent. `.unbuyable-badge` carries an almost identical
  comment but was bumped anyway: unlike alpha-badge (a short qualifier
  tag), it conveys substantive information ("⊘ Not buyable") a reader needs
  to read and understand, not just a decorative qualifier — quiet and
  illegible are different goals. Also exempt, unchanged: `.chevron`, the
  `thead th` sort-direction ▲/▼ glyphs, and `.cc-info` — icon glyphs
  recognized by shape, not read as text.

  **Verification.** New `tests/test_typography_floor.py` (35 tests: 31
  in-scope + 4 exempt, sabotage-verified per finding). Live in-browser
  re-measurement after the fix found exactly the 5 exempted selectors'
  known instances remaining on both pages, nothing else. Forced the Alerts
  modal open and simulated a signed-in ▲ Enter badge render (both normally
  invisible without a real session) to visually confirm no wrapping or
  cramped layout at the new sizes — screenshotted clean.

  803 → 838 tests (35 new: 16 from the first pass, 19 from the follow-up);
  16 skipped unchanged.

- **Deferred UI/code polish sweep** (2026-08-15) — the four small,
  deliberately-deferred findings recorded under "Deferred UI/code polish (small,
  grouped sweep)". Two were genuine and fixed; two were re-verified against
  the current code first and turned out already resolved by unrelated work
  since the finding was written — same "verify before trusting a queued
  claim" discipline as the P2 a11y pass below.

  **Fixed: position-star tooltips are now translatable.**
  `dashboard/assets/positions.js`'s ★/☆ toggle set `title`/`aria-label` to a
  literal English string with no i18n hookup — Swedish readers kept seeing
  "Held — click to remove" after a language switch, unlike every other
  control on the page. It now carries `data-i18n-title`/`data-i18n-aria`
  (new keys `position_held_tip`/`position_mark_held_tip` in
  `i18n/_core.js.j2`). New `window.applyLangToEl(el, lang?)` in
  `_i18n.html.j2` translates one element's title/aria-label in place — a
  scoped counterpart to `apply()`'s four document-wide `querySelectorAll`
  passes, added after `/code-review` (see below) flagged the first draft's
  page-wide `window.applyLang()` call as unencapsulated, easy to forget at a
  future call site, and needlessly re-triggering `apply()`'s own
  `applyFilters()` side effect on every star click. Verified in-browser: EN
  ↔ SV both directions, both held states, and confirmed `applyFilters` does
  *not* fire from the scoped path.

  **Fixed: one shared Supabase client instead of three.** `auth.js`,
  `positions.js` *and* `alert-prefs.js` — one more caller than the finding
  named — each called `window.supabase.createClient()` independently,
  producing Supabase's "Multiple GoTrueClient instances detected" console
  warning for every extra one (harmless — all three read/write the same
  localStorage-persisted session — but noisy). New
  `dashboard/assets/supabase-client.js` creates the one client, exposed as
  `window.SMSupabase`, loaded right after `supabase.min.js` and before any
  consumer; the three files now reuse it and no longer call `createClient`
  themselves. Verified in-browser: the warning is gone and
  `window.SMSupabase` is the one instance in play. 3 new tests guarding the
  no-second-caller rule, the script load order, and that `build.py`'s
  `docs_assets/` copy block (gated the same as its three consumers, under
  `if auth_ctx["auth"]:`) actually includes the new file — sabotage-verified
  against all three (`tests/test_build_assets.py`'s existing regression test
  also independently caught the missing-copy case for free).

  **Stale: "themes-page setup badges are lagged for signed-in users."**
  Written 2026-07-26 against a since-deleted `themes.html.j2` — a *separate*
  page from the sector leaderboard with its own table, retired 2026-08-04
  when every cohort was unified onto one page (`index.html.j2`). The
  Enter/Hold/Exit badge system itself (`applyHorizonBadges()`, with its
  `sm:leaderboard-upgraded` listener) didn't exist until 2026-08-10 — *after*
  both the finding and the unification — and was built explicitly to
  recompute every row's badge from live data after the sign-in upgrade
  rebuilds `#leaderboard-table`. Verified live in a browser rather than
  trusted from the code comments alone: forced a row's `data-rank` from 1
  (badged `▲ Enter`) to 999 and re-dispatched `sm:leaderboard-upgraded` — the
  badge correctly disappeared, proving the recompute is live, not lagged.

  **Stale: dead guard branches in `scripts/walkforward_weights.py`.** The
  file doesn't exist — deleted whole in `1ff80d8` ("retire sector cohort from
  scan, backtest, reports and config"), the same refactor that produced the
  above. Confirmed the named `bench_returns`/`base_bench` `None`-guards were
  genuinely in that deleted version (`git show 1ff80d8~1:scripts/walkforward_weights.py`)
  before concluding there's nothing left to remove.

  **`/code-review` (8 angles, 6 agents) round:** the `applyLangToEl` rework
  above came directly from it — three angles independently converged on the
  same root cause (full-page rescan doing one element's job) from different
  directions (duplication, coupling risk, wasted work), which is why it's the
  fix rather than a smaller patch. Also caught: a duplicated 4-line rationale
  comment pasted into all three shared-client consumers, collapsed to a
  one-line pointer; and that this branch's name and commit type didn't match
  CLAUDE.md's `feature:`/`fix:` convention — both real fixes were genuine bug
  fixes, so `chore/…` and `chore:` became `fix/…` and `fix:`. One finding
  didn't survive independent verification: a reviewer flagged this entry's
  test-count line as wrong (794→801/17 skipped, not 795→802/16), measured
  from a fresh worktree — checked against a from-scratch worktree build of
  `main` myself and got 795/16, matching the original claim exactly; the
  reviewer's worktree simply hadn't run `dashboard/build.py`, so
  `test_unbuyable.py`'s documented "docs/ not built" skip fired once more
  than it should have. Not a defect in this change.

  795 → 803 tests (8 new, all sabotage-verified); 16 skipped unchanged.

- **P2 landmark and heading-outline findings fixed** (2026-08-15) — the
  remainder of the 2026-08-09 design review that wasn't already resolved. Both
  claims re-verified against the code first (the audit's `↗`-link finding
  turned out stale — see Queued — and the sub-12px finding needed re-scoping
  rather than a blind fix).

  **Landmarks: `<footer>` was the page's only one.** No `<main>`, no skip
  link, `<div class="command-bar">` instead of `<header>`, and
  `<nav role="tablist">` — an explicit ARIA role always overrides an
  element's implicit one, so a tablist inside `<nav>` can never expose a
  navigation landmark, and this was the page's *only* `<nav>`. Fixed by
  demoting the tab bar to a plain `<div role="tablist">` rather than trying
  to reconcile the two roles (a tablist isn't page navigation in the
  landmark sense anyway — ARIA's own authoring practices don't nest it in
  `<nav>`), and adding `<main id="main-content" tabindex="-1">` +
  `<header class="command-bar">`. Verified in-browser: landmarks are now
  `HEADER`, `MAIN`, `FOOTER` on both pages (was `FOOTER` alone), and the tab
  bar's click-to-switch behaviour is unchanged (`.tabs`/`role="tablist"`
  were always what CSS and JS keyed off, never the tag name).

  **The skip link's target needed `tabindex="-1"`, not just an `id`.**
  Found by testing the real interaction, not just the markup: clicking a
  bare `<a href="#main-content">` against a `<main>` with no `tabindex`
  updates the URL hash and scrolls the viewport, but `document.activeElement`
  falls back to `<body>` — keyboard focus never actually moves, so a
  keyboard user would have to tab back through the whole header to reach
  content, defeating the skip link. `tabindex="-1"` makes the element a
  valid focus target without adding it to the normal Tab sequence. Verified
  with a real keyboard `Tab` press (not just `.focus()` — a synthetic
  `:focus-visible` doesn't always trigger from script) landing on the
  skip link, then a click moving `activeElement` to `<main>`.

  **Heading outline: `h2 → h4` inside the tab-guide modals, on both pages,
  and in the Swedish translation.** The guide modal's own title is `h2`;
  every subsection inside it was `h4` with no `h3` between. Fixed by
  renaming to `h3` in `index.html.j2`, `sentiment.html.j2` **and**
  `i18n/_guides.js.j2` — the last one is swapped in wholesale via
  `data-i18n-html` on language switch, so missing it there would have
  reintroduced the skip only after switching to Swedish, the exact shape of
  bug this codebase has shipped before (badge/label i18n gaps, twice).

  **Two more skips found while verifying the audit's literal claim, not
  named in it:** "Badge scorecard" and "News sentiment" were `h3` with no
  `h2` before them anywhere on their pages (`h1 → h3`). Promoted both to
  `h2`, pure tag renames with their original inline styles untouched — no
  visual change, since both were already using inline `style=` attributes
  rather than a CSS class that would need a matching selector rename (unlike
  the modal `h4`s, which did need `.tab-guide-body h4` → `h3` in
  `_guides.css.j2`).

  10 new tests (`tests/test_a11y_landmarks.py`), including a reusable
  in-order heading-level-skip checker. Sabotage-verified: reverting any one
  of the three structural fixes (the heading rename, the nav→div change, or
  the `tabindex`) independently fails its test with a clear message;
  restoring passes. Two test bugs caught and fixed during that process — a
  bare substring check for `"<nav"` (and later a naive tag-boundary regex)
  both matched this fix's own explanatory HTML comment, which mentions
  `<nav>` in prose; fixed by stripping HTML comments before searching.

  **Code review caught a real gap in the heading-skip checker's own
  coverage claim.** It scanned only each page's own raw template text, so a
  skip introduced inside an *included* partial — `_header.html.j2`'s `<h1>`,
  `_footer.html.j2`'s Alerts `<h2>`, `_methodology.html.j2`'s `<h2>`/`<h3>`
  sequence, `_validation.html.j2`'s two `<h3>`s — could not have been caught,
  despite the checker's own docstring claiming it was "general enough to
  catch this class of regression anywhere." Fixed with a small recursive
  `{% include %}` resolver so the test scans the sequence actually rendered
  on the page. Sabotage-verified against the exact gap: demoting the
  footer's Alerts `<h2>` to `<h5>` (deep inside a partial, invisible to the
  pre-fix version of the test) now fails with "heading level jumps from h3
  to h5 — skips h4"; restoring passes.

- **Badges mute between reviews instead of firing on every scan** (2026-08-15).
  Ships the one committed piece of the 2026-08-07 horizon spec that shipping
  stopped short of — "the dashboard states the next rebalance date and whether
  today is one" — using the design agreed 2026-08-13 (option B1) and recorded
  in `sector_momentum-notes/specs/2026-08-12-horizon-cost-and-cadence-design.md`
  § Thread B.

  **Server: a forward review calendar with no price data to derive it from.**
  `src.backtest.replay.forward_rebalance_dates` — last *weekday* of each period
  (pandas' business-day aliases), not last *trading* day: a future market
  holiday calendar doesn't exist to consult, and the design accepted that
  divergence (2024-03-29 was both the last weekday of March and Good Friday) as
  cheaper than a holiday-calendar dependency, given `due-until-acknowledged`
  only costs a review surfacing one day early. `since` is inclusive — a build
  running ON a review day says so rather than skipping to next period, verified
  by test. `src.horizons.review_dates()` wraps it per-preset and feeds
  `build.py`'s `horizons_json` (next 6 dates, ISO strings).

  **One design bullet turned out moot, not a mistake to carry forward:** "pin
  the `2M` parity explicitly" assumed a preset on a 2-month cadence, which
  existed when that direction was chosen (2026-08-13) but was gone by the time
  this shipped — the 2026-08-14 preset cut left both `medium` and `long` on one
  monthly cadence, a property `test_presets_share_one_cadence` already
  enforces. `forward_rebalance_dates` still supports `2M`/`Q`/etc. generally
  (tested), but nothing live exercises the parity concern that motivated the
  bullet.

  **Client: `Rescore.reviewStatus`** (Node-tested, no DOM) decides due vs.
  muted from the calendar + the reader's own clock + a per-preset
  `localStorage` acknowledgment — never baked, so it stays correct on a page
  built days ago. Between-reviews (no calendar date has come due yet) is the
  *expected* state on most days of the month and mutes correctly, not a
  failure; only genuinely missing/malformed input fails open to the
  pre-existing always-on behaviour, on the reasoning that a board stuck
  permanently quiet is a worse failure than one that never mutes.
  `applyHorizonBadges()` toggles a `.muted` class on `entry`/`exit` badges
  only — `Hold` never mutes ("do nothing" has no action to hold back) — and
  badge *text* is untouched, matching "mute, don't hide."

  **`.muted` drops the tinted background, keeps the border and text colour** —
  found, while implementing, that this makes contrast *better* than the active
  state, not worse: tinting a badge's background toward its own text colour
  (the idiom several 2026-08-11/12 WCAG fixes had to correct) always reduces
  contrast, so the muted state beats its own active state in both themes:
  entry 5.16:1/8.29:1 muted vs. 4.53:1/6.76:1 active, exit 4.76:1/6.06:1 muted
  vs. 4.53:1/5.72:1 active (light/dark). Pinned as a regression test, not just
  asserted.

  New UI: a "Review due [Done ✓]" / "Next review: <date>" chip beside the
  horizon note, i18n'd (Swedish was the exact bug class that shipped once
  already on `horizon_label`/`horizon_note` — added and tested this time, not
  discovered after the fact).

  25 new tests across 4 files (`test_rebalance_horizon.py`, `test_horizons.py`,
  `test_review_due.py`, `test_color_theme.py`); `test_dashboard_js.py`'s
  existing `horizons_json` fixture was also updated — its own docstring
  requires staying in step with `build.py`'s real construction, and it would
  otherwise have silently stopped catching a missing `review_dates` key. Two
  of the new tests sabotage-verified live in this session (the fail-open
  default, and the `.muted` CSS rule) — both caught their reverted bug and
  passed clean restored.

  **Code review caught two real bugs, both fixed in-branch, both with a
  sabotage-verified test:**

  - **`currentReviewStatus()` called `window.Rescore` with no guard**, unlike
    every other call site in this file (`applyHorizonBadges`, `auth.js`). It
    runs BEFORE `applyHorizonBadges()` in both `initHorizonSelect()` and
    `switchHorizon()`, so a stale cache or blocked script wouldn't just lose
    the review chip — it would throw and abort badge rendering, band
    boundaries and the Done-button binding too. Fixed with the same guard
    shape used everywhere else; `applyHorizonBadges()`'s own now-redundant
    guard was simplified since `currentReviewStatus()` guards itself.
  - **The review calendar was baked from the server's UTC date with no
    margin.** A reader whose LOCAL calendar date trails the server's (anyone
    west of UTC, for part of every day) could have the review date that is
    due *today* for them already excluded from the baked array — and since
    every later build's window only moves forward, it would never reappear
    for that cycle. `review_dates()` now pads `since` two days into the past
    before generating the calendar (long enough to absorb any timezone in the
    world, short enough that monthly-or-longer cadences can never pull in an
    extra, unwanted date). Centralised in `review_dates()` itself, not the
    caller, so a future second caller can't forget it and reintroduce the bug.

- **Preset provenance corrected in two places, both pointing at superseded
  evidence** — found by asking what is written down that a newcomer would trust
  and act on.

  - `config/weights.yaml` still said the cells were "chosen from the 2026-08-08
    sweep" and pointed at the 0/10 bps result files. Those describe the original
    three-preset selection; the live cells were re-picked 2026-08-14 on warm
    history at 70 and 100 bps. Corrected, with the old files labelled as history
    and the reproducing command given instead — a command beats a snapshot now
    that the harness is trustworthy.
  - `sector_momentum-notes/specs/2026-08-12-horizon-cost-and-cadence-design.md`
    was **actively misleading**: it called the starved 100 bps sweep "the most
    rigorous preset-selection work done so far", stated it would not
    second-guess it, and told the reader to choose between four "survivors"
    (`M/5/7`, `M/4/8`, `M/4/5`, `M/4/4`) that came from the invalid harness —
    plus a false claim that `long` survives. Anyone following it would have
    redone bad work and possibly adopted `M/5/7`. Now carries a SUPERSEDED
    banner at the top; its Thread A cost research is unaffected and says so.

  **Reading the whole file then found four more stale claims in
  `config/weights.yaml` alone**, none of which any test or renderer touches: the
  header still described the withdrawn sentiment blend control and called Google
  Trends an info-only source (it is removed entirely); the cost table concluded
  "the Short preset is the WORST of the three" for a preset that no longer
  exists; the minimum-fee caveat reasoned about when Short "starts winning
  again"; and the `default:` note pointed at the per-user horizon backlog item
  that was closed as deliberately-not-built. All corrected, with the cost table
  kept but labelled historical — its shape (the ranking inverts with cost) is
  still why the value is never 0 again.

  **`/handover` was extended as a result.** Its sweep only covered the three
  markdown files, so it could not have caught any of this. It now sweeps
  `config/*.yaml` comment blocks too, and adds a category for **provenance
  claims** — "chosen from the <date> sweep", "see <file> for results" — which
  outlive the decision they describe. Prefer naming the command that regenerates
  a result over pointing at a snapshot of it.

  Both `2026-08-08-horizon-sweep-results-*.md` files were checked and are
  **warm** (`--start 2003-01-01`, the fetch start), so they are wrong only about
  which lineup exists, not about their own numbers. The full warm frontier from
  2026-08-14 was deliberately **not** archived: it lives in a scratchpad that is
  gone, and a stale table is worse than a one-line command that regenerates a
  trustworthy one. *(2026-08-14)*

- **`/handover` verification pass — one real gap found and fixed** — ran the new
  command against merged `main` (60d95ed). State clean: no open PRs, one branch,
  757 tests passing, dashboard builds.

  **`SUPABASE_PUBLISHABLE_KEY` was missing from README's env-var table** while
  being read by `dashboard/build.py` and set in both CI workflows. It is in
  `.env.example`, so the omission was only in the table a newcomer actually
  reads when setting up — and the failure is **silent**: `_auth_ctx()` returns
  auth-disabled with no log when the key is absent, so a fresh install gets no
  sign-in, no badges, no position stars and no alerts, with nothing saying why.
  Documented, including that symptom, since "the dashboard looks feature-poor"
  is the shape the bug actually takes.

  Everything else verified correct, which is what makes the above worth
  trusting: no phantom CLI flags (the `--no-cache` hits are the sentences saying
  it is gone), every file named in the docs exists, `DATABASE_URL` and
  `SUPABASE_SERVICE_KEY` are read where claimed, theme count (18), signal count
  (8) and pillar split (50/50) match config, both presets' sell-past ranks (9 and
  13) match `top_n + buffer`, no duplicate Queued or Done headings, and the
  actionable-day item correctly labels `M/4/5` as shipped and `M/5/7` as not
  adopted.

  The command also caught two false positives in its own sweeps on first run
  (a missing entry point, and 23 phantom file misses from bare basenames), both
  fixed in `.claude/commands/handover.md` before it shipped. *(2026-08-14)*

- **Handover sync: docs and backlog audited against the code** — five PRs landed
  after the 2026-08-13 documentation pass, and `CLAUDE.md` had never been
  re-checked at all. Everything below was verified against the code, not
  inferred from the Done list.

  **`CLAUDE.md` was the worst of it, and it is the first file an agent reads.**
  Its Project overview still described the sector era — *"US SPDR (GICS 11) +
  STOXX Europe 600 sectors (14, incl. standalone sub-sectors)"* — for a project
  that has been 18 themes in a single cohort since 2026-08-05. It also
  documented a `trends-cache` bucket and a `--no-cache` flag for a **Google
  Trends pipeline that no longer exists anywhere in the code** (no module, no
  references, and `scan.py` has no such flag). Both corrected, with `region`'s
  load-bearing legacy role spelled out.

  **README** lost the same phantom `--no-cache` flag and the `trends-cache`
  bucket from its env-var table, and gained a line stating sentiment is alpha
  and moves nothing.

  **ARCHITECTURE**: §4 claimed *"the dashboard offers a client-side toggle to
  blend it at a chosen weight"* — that control was withdrawn the day before;
  §11 said per-user alert horizon was "queued" when it had been closed as
  deliberately-not-built; §12 described the dead `trends-cache` as live. Added
  the shared-modal note (methodology, tab guides, market-context chips, alerts)
  and the market-context and alerts-modal designs, and refreshed the stale
  "Last updated" stamp.

  **Backlog audit — two items were wrong:**

  - *Design review findings (2026-08-09) — P1/P2 remainder* listed two P1s that
    are fixed: mobile (sticky columns plus seven 44px rules, shipped
    2026-08-12) and the gate modal (`auth.js` now binds `SMModal`). It also
    cited "the ⚙ that changes ranking weights is 7×18px" — that control no
    longer exists. Rewritten to the genuine remainder; both P2s re-verified as
    still open (no `<main>`, no skip link, and `breakdown.py`'s `↗` link still
    has no accessible name).
  - *Badges don't say whether today is an actionable day* **carried a materially
    wrong number.** Notes in this repo said the cadence gap had narrowed to 4
    trades/yr after the preset re-pick. That was `M/5/7`, which was **not
    adopted** — `M/4/5` shipped, and its gap is **10** (22 acting weekly vs 12
    modelled) against the old preset's 11. The item's value is close to its
    original sizing, not a quarter of it. Corrected with the measured table.

  The other eleven queued items were checked against the code and are accurate:
  the sentiment flag is off, the composite still scores 8 signals, `region`/
  `gics_sector` are still in the schema, `positions.js` still hardcodes English
  star tooltips, yfinance is still the only price source (the stooq references
  are comments explaining its removal), the weekend cache grace is still there,
  and `correlation.py` still does not call `align_cohort_asof`. No union-merge
  artefacts. 757 tests pass. *(2026-08-14)*

- **Alerts now state which band they run on, and warn when it is not yours —
  instead of the per-user horizon column that was filed** — the queued item
  proposed a `horizon` column on `alert_prefs` plus per-user band-crossing
  evaluation in the scan. Checked before building, and the premise did not hold
  up well enough to justify it:

  - **The impact today is zero.** `horizons.default` is `medium` and Jonas runs
    Medium, so alerts and board already agree. The plumbing would have changed
    nothing that reaches the inbox.
  - **The item's own deferral rationale still stands** — *"one shared default is
    defensible until more than one person uses the dashboard"* — and it is still
    one person. A schema migration plus per-user evaluation is multi-user
    machinery for a single user, on the one code path where a bug means a missed
    or spurious email.
  - **The item was also wrong about where the behaviour lives.**
    `src/alerts.py` never names a horizon; `detect_badge_events` calls
    `_compute_setup(row)` with no horizon and that falls back to
    `default_horizon()`. Right conclusion, wrong location.

  The real risk is not multi-user, it is the single user's UI selection silently
  disagreeing with their alerts — the selector persists to `localStorage` and
  never reaches the scan. So the alerts modal now says which band is in force,
  and spells out the disagreement concretely when the reader has switched:
  running Long against Medium alerts, *"Alerts flag Exit past rank 9, where your
  board waits until 13, and Enter within the top 4 against your board's 5."*

  Recomputed on open, not once at load, since the reader can switch and reopen
  without a reload. Numbers live in their own nodes with the words carrying
  `data-i18n` — interpolating a whole sentence would be wiped on the first
  language switch, the same reason `renderHorizonStats()` is built that way.

  Fixed in passing: `sentiment_ranking_enabled` was **duplicated** in the sectors
  context and **absent** from the sentiment one, where it had been working only
  because an undefined Jinja variable is falsy.

  **Three self-inflicted bugs, all whitespace or comment handling, all caught in
  the browser rather than by reading the diff:** a fragment beginning with a word
  rendered as `top4 against`; the fix's `{#- -#}` comment stripped the very space
  it was preserving; and rewriting that comment to quote the delimiters
  terminated it early and **leaked a sentence of explanatory prose into the
  modal**. The last one is now a test that scans every template for comments
  containing comment delimiters — mutation-verified, and it would have caught the
  leak on its own.

  **A fourth bug, found while testing the finished feature:** `switchHorizon()`
  never synced the `<select>` — it is only set at init. The usual path is the
  select's own `onchange`, so it already matches, but any programmatic call (a
  deep link, a test) left the dropdown displaying one horizon while the stats
  strip, the band cut lines and this new alerts notice all described another.
  One line, and verified both ways round. 757 tests pass. *(2026-08-14)*

- **Alerts moved into a modal opened from the footer** — it had been a
  permanently-rendered block appended *below* the site footer, after the
  disclaimer and Methodology link: an odd reading order, and an odd home for a
  control only signed-in readers can use. Now it mirrors the Methodology
  treatment sitting beside it.

  Accessibility comes entirely from the shared `_modal.js.j2` helper —
  focus trap, Escape, backdrop close, focus restore — rather than a third
  hand-rolled implementation. That helper exists precisely because the
  2026-08-09 audit's P1 finding was a modal declaring `aria-modal="true"` and
  implementing none of it.

  **Both traps the queued item named were real and are handled:**

  1. `alert-prefs.js` owns `#alert-prefs`'s `hidden` attribute to mean *"alerts
     are available to this reader"*, while a modal overlay uses `hidden` to mean
     *"closed"*. The overlay is therefore a **new wrapper** with the existing
     section nested inside, so `alert-prefs.js` keeps working untouched.
     Verified in the browser: opening and closing the dialog leaves
     `#alert-prefs.hidden` exactly as it was.
  2. The footer link is inside `{% if auth %}`, so guests never see a link to a
     dialog that cannot exist.

  Went further than the item on one point: the link also **starts hidden and is
  revealed only once alerts are actually available**, because availability is
  only known after an auth round-trip. A signed-in reader whose `alert_prefs`
  table is missing would otherwise open an empty dialog. Availability is now
  written in one place — `setAvailable()` owns both the panel and the link, so
  they cannot drift — and the `#alerts` deep link fires from there rather than
  beside the trigger binding, since the hash arrives long before the data.

  The panel also lost its own card chrome (max-width, centring margin,
  background, border): the dialog already supplies all of it, and keeping both
  drew a box inside a box.

  **A test caught a bug in its own test, worth recording.** The auth-gate test
  passed under mutation — removing the real `{% if auth %}` did not fail it —
  because the *comment* explaining the gate contains the literal string
  `{% if auth %}`, and the search matched the comment. The test now strips Jinja
  comments before analysing. Prose inside a template is not inert to a
  source-scanning test.

  `tests/test_alerts_modal.py` (8 tests) pins the wrapper separation, the auth
  gate, the hidden-by-default link, single-writer availability, use of the shared
  helper, the accessible name, and the deferred deep link. 750 tests pass.
  *(2026-08-14)*

- **RSS/Atom feed removed** — a second public surface that had to stay correct as
  the product changed, with no known subscriber. It had already survived the
  sector→theme migration and the rebrand without anyone reading it. Deleted
  rather than maintained.

  Removed: `dashboard/feed.py` (122 lines) and `dashboard/templates/feed.xml.j2`;
  `build.py`'s import block and section 6, which rendered and wrote
  `docs/feed.xml`; the footer `RSS` link; the `<link rel="alternate">` tag in
  both page heads; and the `feed.py (Atom)` entry in ARCHITECTURE's module list.
  `dashboard_url` and `feed_url` lived inside section 6 and are used nowhere
  else, so nothing was stranded.

  One thing the queued footprint missed: a comment above the scan-index build
  named the feed as one of three consumers of `all_scores_df`. Corrected to two
  rather than left describing a module that no longer exists.

  **No tests referenced the feed**, which is exactly why this needed a build
  check rather than a green suite. Verified by deleting `docs/` entirely and
  rebuilding from scratch — the item warns that a stale `feed.xml` lingers in a
  gitignored local `docs/` and would mask the change. The fresh build completes,
  logs nothing about a feed, emits no `feed.xml`, and neither built page contains
  the string. Footer renders `Analytical tooling, not investment advice.
  Methodology`, the Methodology modal still works, and the console is clean.
  742 tests pass.

  **Accepted consequence:** GitHub Pages keeps serving the last-deployed
  `feed.xml` until the next CI run, and any subscriber that does exist then gets
  a frozen feed rather than a 404. Shipping a final "feed retired" entry first
  was considered and declined — nobody subscribes, and it is ceremony that would
  itself need the generator kept alive to publish. *(2026-08-14)*

- **Market-context chips are now one tappable control with a shared
  explanation** — `Live` / `SPY` / `VIX` were the first thing on the page and the
  least explained: a reader could not tell what they measured, what the colour
  asserted, or what to do differently because of them.

  The good framing already existed — *"They change no scores. They tell you how
  much to trust the board"* — but it was buried in the leaderboard tab guide,
  behind a modal, on one page only, reachable only if you already suspected there
  was something to learn. And the chips' `title` tooltips **do not exist on
  touch**, so since the mobile work shipped they were permanently unexplained on
  a phone. That is why this became a tap target rather than better tooltip copy.

  - The three chips are now a single `<button>` opening a dedicated
    `guide_body_market_context`, in a **shared partial** included by both pages —
    the header is shared, so the explanation had to be too. The leaderboard guide
    keeps a one-line pointer instead of a second copy.
  - The guide states what the old copy did not: what `Live` means (you are seeing
    the latest scan, not the delayed public snapshot), that rank is *relative*,
    and **why these are context and not signals** — SPY-vs-200-DMA was measured
    as a scoring input in July 2026 and deliberately parked, because no
    regime-conditional scheme beat the fixed 50/50 split in both regions. An
    evidence-backed decision not to act, rather than an omission.
  - `Live` was a hardcoded English word with no tooltip and no explanation
    anywhere. It now carries `data-i18n`/`data-i18n-title` and is inserted into
    the control rather than loose in the meta cluster.
  - Listed in the `pointer: coarse` 44px rule. It already measured 44px from the
    flex row; now that is guaranteed rather than incidental.

  **Two bugs caught by checking in the browser rather than trusting the diff:**

  1. The dialog heading became **"SPY +10.1% VIX 14.6 ⓘ"** — the shared guide
     dispatch titles the modal from the trigger's `textContent`, which here is
     live data. The dispatch now prefers an explicit `.cc-label`, a
     visually-clipped span that the existing `[data-i18n]` pass translates for
     free. Verified every other guide button still mirrors its own wording.
  2. **Two invented `data-i18n-*` attributes were nearly shipped dead.**
     `data-i18n-label` and `data-i18n-guide-label` are not implemented by
     `_i18n.html.j2`, so they do nothing — no error, the string just stays English
     for Swedish readers. Fixed by adding generic `data-i18n-aria` support
     (mirroring the existing title arm) and moving the heading into the span
     above.

  `tests/test_market_context_chips.py` (15 tests) pins all of it, including a
  general guard that **enumerates the attributes `_i18n.html.j2` implements and
  fails on any `data-i18n-*` in use that is not among them** — mutation-checked
  with a fake attribute. That is the test that would have caught (2) on its own,
  and it now protects every future control. Verified in both languages, on both
  pages, at desktop and 375px. 742 tests pass. *(2026-08-14)*

- **Union-merge resurrections in `BACKLOG.md` now have a named check on both
  sides of a merge** — `merge=union` (`.gitattributes`) keeps both sides' lines,
  which is correct for concurrent Done additions and has two silent failure
  modes: concurrent edits to one paragraph get concatenated, and **deletions get
  undone**. On 2026-08-14 that resurrected a 51-line queued item — #208 deleted
  it, #209 still carried the lines — leaving it in Queued *and* Done at once,
  after a merge git reported as clean.

  Two checks, because the symptom differs either side of the merge:

  - **`CLAUDE.md`** now carries the pre-merge check, a `diff` of the Queued
    section headings against `origin/main`. Every `>` line must be an item the
    branch intends to add; anything else is a resurrection. This is the one that
    actually caught it, and it belongs there rather than in the command because
    it applies to every branch that touches the file.
  - **`/backlog-sync`** gained step 3, an after-the-fact sweep for when it has
    already merged and there is no base left to diff: an item present in both
    Queued and Done (the resurrection signature), plus exact `sort | uniq -d`
    checks for a duplicated Queued heading and a duplicated Done headline. It
    runs before classification, and its findings are drift to fix in the pass
    rather than items to classify — where an item appears twice, the Done entry
    is the truth.

  The command's "When to run" section now points at the pre-merge check too, so
  the two are discoverable from each other rather than being separate folklore.

  **The check caught a real bug in the commit that added it.** Removing the
  queued item this replaces, the edit found the section's end by searching for the
  next `## ` — which matched inside the item's own fenced code block (`## ') \`),
  truncating the deletion and leaving a 33-line fragment as the first "item" in
  Queued. The heading diff flagged it immediately. `CLAUDE.md` now warns against
  ending a section-delete on a `## ` search for that reason, and notes that a
  flagged line which is not a plausible heading means a malformed edit rather than
  a resurrection.

  Filed and implemented in one change rather than left queued: the whole point is
  that the failure is invisible, so a check sitting in the backlog protects
  nothing. 721 tests pass (documentation only — no code paths touched).
  *(2026-08-14)*

- **Sentiment marked alpha, withdrawn from the ranking, and its column hidden**
  — the state of the FinBERT/GDELT output is not known well enough for it to move
  the board, so it now moves nothing and says so.

  - **The "Ranking" cogwheel is no longer rendered** (`SENTIMENT_RANKING_ENABLED`
    in `dashboard/build.py`). **Not hidden — absent.** The sentiment wiring in
    `index.html.j2` early-returns when the control is missing, and that is what
    stops the blend being re-applied on load from a stale
    `localStorage.sentimentEnabled`. A `display:none` would have hidden the
    control and left that path live. Verified in the browser by seeding
    `sentimentEnabled=true` and confirming the ranking still came up by pure
    composite.
  - **The leaderboard's Sentiment column is hidden by CSS**, deliberately rather
    than removed: the column indices are positional (`sortTable(6)`, `data-col`,
    `tbody td:nth-child(n+4)`), so dropping the cell would shift every reference
    after it. Confirmed `data-col="6"` still resolves to Rank Δ.
  - **An `alpha` badge** sits on the Sentiment nav segment on both pages, and the
    page's note was rewritten — it had claimed "Sentiment weighting affects the
    leaderboard ranking only", which stopped being true the moment the control
    was withdrawn: it now affects nothing.

  **The stored composite was already clean** and did not need changing: `scan.py`
  has always passed `blend_sentiment=False`, so `scores.composite` is pure price
  data and always was. Sentiment only ever reached the ranking through the
  client-side slider. `tests/test_sentiment_alpha_gate.py` now pins that
  invariant at its call site — mutation-checked by flipping it to `True` and
  watching the suite fail — alongside both directions of the flag, so the gate
  cannot silently become a deletion.

  One i18n trap caught on the way: the page note moved from `data-i18n` to
  `data-i18n-html`, and those resolve from **different bundles** (`SV` vs
  `SV_HTML`). Leaving the Swedish string in `SV` would have left it silently
  unused. Moved to `SV_HTML` in `_sentiment.js.j2`.

  An existing test asserted the control was present; updated to assert its
  absence, with a note that `RESCORE_DATA` and `rescore.js` stay unconditional —
  the slider is only one of their consumers, the badge rules and trajectory
  maths are the others. 727 tests pass. Restoring it is queued. *(2026-08-14)*
- **Fund costs (TER): closed with no model change — the item's premise was
  wrong, and the holdings question is answered** — filed on the reasoning that
  the backtest ignores an annual drag and should take "a flat annual haircut of
  roughly 0.5%", plus a smaller one on the benchmark.

  **That would have double-counted.** An ETF's price series is already net of the
  fund's expenses — NAV is struck after fees — so the modelled CAGR carries the
  US fund's TER and ACWI's series carries ACWI's. Subtracting a full TER on top
  removes the same cost twice. It would have looked like prudence and been an
  error, which is the reason this is recorded rather than quietly dropped.

  The correct quantity is the **UCITS-minus-US differential**. Measured across 9
  of the 17 themes with a recorded equivalent (public fund pages, 2026-08-14
  snapshot): BOTZ→XAIX −0.33pp, ICLN→IQQH +0.26pp, ITA→DFEN +0.17pp,
  QTUM→QUTM +0.15pp, LIT→LI7U −0.15pp, CIBR→W1TB −0.14pp, BLOK→DAVV −0.08pp,
  SOXX→VVSM +0.02pp, GDX→G2X +0.02pp. **Mean −0.01pp, mixed sign.** The
  assumption that the UCITS wrapper costs more does not hold — US thematic ETFs
  are frequently the pricier side. Nothing systematic to model, so no code
  changed.

  **The data question is answered (2026-08-14): the recorded UCITS entries ARE
  what is held.** Jonas buys the fund named on each leaderboard entry, so the
  differential table describes real costs and the queued config audit is
  unnecessary.

  One legacy exception, deliberately not acted on: the AI & Robotics exposure is
  **L&G ROBO Global Robotics** (0.8%/yr ongoing + 0.03% transaction), predating
  the project, where the config records **XAIX at 0.35%**. That flips this
  theme's differential from −0.33pp to about +0.12pp — roughly 0.45pp more drag
  than recorded on one of four or five equal-weight positions, so ~0.1pp of
  portfolio per year (~300 SEK on 300k). It **retires itself**: the next time AI
  & Robotics leaves the band, the replacement is the recorded XAIX. Not worth a
  config exception for a position that resolves on its own next Exit.

  Still true and untouched: `Shipping` has no UCITS entry, consistent with it
  being flagged unbuyable. *(2026-08-14)*

- **README and ARCHITECTURE brought back in line with the code, with tests so
  they cannot drift silently again** — both were rewritten 2026-08-09 and were
  accurate then; a week of changes had moved past them and nothing checked it.

  Corrected:

  - **`README.md` advertised "Short / Medium / Long".** There are two presets,
    both monthly, and it now names their actual bands — `Medium` (hold 4, sell
    past rank 9) and `Long` (hold 5, sell past rank 13) — plus why the weekly one
    was removed: cadence contributes little, band width does the work.
  - **The badge rule was described as "Entry / Exit".** It is Enter / Hold /
    Exit, action-aware against marked holdings, and signed-in only.
  - **The band cut lines were undocumented** — now described, including that they
    appear only under a rank sort, since a reader who sorted by Composite and saw
    them vanish would read that as a bug.
  - **The fetch-versus-evaluation window split was undocumented** and now has its
    own subsection in ARCHITECTURE §9, with the concrete failure it caused: the
    starved sweep put `M/5/7` 1.9pp ahead of `M/5/4`, warm it lands 0.8pp behind,
    and the 2.1pp disagreement between the two harnesses on an identical cell is
    what exposed it. A trap that has already produced one wrong analysis belongs
    somewhere more findable than a code comment.
  - **ARCHITECTURE §6** now records that `long` holds *more* names than `medium`
    (deliberate — concentration is a risk choice, holding period is a horizon
    choice), that `applyHorizonBadges()` is the single client-side badge writer,
    and that four copies of `rank <= 3` had drifted out of step with `top_n`
    before `inBuyBand` collapsed them.
  - `scripts/` was missing from the README's project tree, including
    `horizon_sweep.py` — the tool that actually chooses the presets.

  **New `tests/test_docs_match_config.py` (5 tests)** pins the claims a config
  change can falsify: no retired preset label may appear in either document,
  every shipped label must appear in the README, the stated preset *count* must
  match `horizons()`, and the quoted sell thresholds must equal
  `top_n + buffer`. Each was mutation-checked — reintroducing "Short", writing
  "three presets", and shifting a band edge to rank 14 each fail the suite — so
  they are not vacuous. The retired-label vocabulary is a deliberate literal
  list, since only an explicit set distinguishes "Short is gone" from "Short was
  never mentioned".

  Deliberately narrow: they pin statements the config owns, not the prose.

  **Corrected in review:** the first draft of ARCHITECTURE §9 claimed
  `validate_eval_start()` "rejects a window that starts inside the warm-up",
  which overpromises. It proves the *fetch* was not truncated; it cannot promise
  every ticker is warm, because warm-up is bounded by each fund's inception. At
  the default run's first evaluated date (2008-03-31, set by ACWI's inception)
  only **7 of 18 tickers have 200 bars behind them** — the other 11 did not exist
  yet, which no fetch window can fix and which `score_calendar`'s
  `min_members=top_n` is what actually handles. Measured, then written down.

  721 tests pass. *(2026-08-14)*

- **`backtest.py --start` no longer starves the warm-up — and the two harnesses
  now agree** — the twin of the sweep bug fixed on 2026-08-13. `backtest.py`
  passed `args.start` straight to `fetch_prices`, and `run_theme_track` then
  derived the rebalance calendar from that truncated index, so any windowed run
  scored its opening ~200 bars on a NaN `above_200dma`.

  Latent rather than live — CI and every scheduled run use the default — but it
  is the same defect that inverted the horizon preset ranking when it bit the
  sweep, so it would have misled the next person to run a windowed backtest by
  hand.

  **Fixed by moving the shared rule into `src/backtest/replay.py`** rather than
  copying the sweep's constants into a second file: `FETCH_START`,
  `WARMUP_DAYS`, `DEFAULT_EVAL_START` and `validate_eval_start()` now live next
  to `rebalance_dates`, where `since=` already lived, and
  `scripts/horizon_sweep.py` imports them under the names it already used. Two
  copies of a safety constant is exactly how these two entry points came to
  disagree about which window they were running.

  `run_theme_track` gained `since=None` — opt-in, so every existing caller is
  unaffected — threaded down to `rebalance_dates`, and `backtest.py` now fetches
  from `FETCH_START` while `--start` bounds evaluation only. A window inside the
  warm-up is rejected with exit 1 rather than silently filtering nothing.

  Verified end to end, not assumed:

  - the default run reproduces the committed `backtests/summary.json` exactly,
    metric for metric and window for window (the data begins 2008-03, so the
    default calendar was never affected);
  - `--start 2003-06-01` exits 1 with the reason;
  - **`--start 2015-01-01` now matches `scripts/horizon_sweep.py` at the same
    window and cost to the decimal** — medium 17.6%/0.90/−24.1%, long
    15.5%/0.83/−32.8%. The two harnesses disagreeing by 2.1pp on an identical
    cell is what exposed the original bug; they now agree.

  **Two guards added in review, both hazards this fix itself introduced** by
  making windowed runs useful for the first time:

  - `--out` defaults to the git-tracked `backtests/`, so an exploratory
    `--start 2015-01-01` would have replaced the *published* curve with a
    windowed one and exited 0. A non-default window writing to the default
    directory is now refused, with the escape (`--out`) named in the message.
  - An over-late `--start` left every track `None`, and `write_results` happily
    wrote `{"tracks": {"medium": null, "long": null}}` over a good artifact and
    returned 0. An all-empty result now fails without writing.

  Eleven new test functions (13 cases with parametrisation), all offline: three
  pin `since` at the engine boundary (it bounds the curve, `since=None` is
  byte-identical to the old behaviour, an over-late window takes the existing
  "not enough data" path rather than raising), and eight
  cover the CLI by replacing `fetch_prices` with a probe — including the direct
  assertion that **`--start` never reaches `fetch_prices`**, which is the bug
  itself. 712 pass. *(2026-08-14)*

- **The highlighted rank badge follows the active horizon instead of a
  hardcoded 3** — `.rank-badge.top3` marked ranks 1-3 from a literal that knew
  nothing about the preset. Harmless until the band cut lines shipped
  (2026-08-14); after that, three gold badges sat above a buy-band line drawn
  under the *fourth* row, reading as one of them being wrong, and `long` (top 5)
  widened the disagreement to two rows.

  **The literal existed in four places, none aware of the horizon:** the server
  bake, the sentiment rescore, the signed-in rebuild (`auth.js`) and the
  scan-history rebuild — two more than the item recorded when it was filed. All
  four now go through one rule, `Rescore.inBuyBand(rank, horizon)`, alongside
  `setupForRank`. The two paths that end by triggering `applyHorizonBadges()`
  (rescore, signed-in rebuild) dropped their copy entirely rather than writing a
  class the single writer immediately overwrites.

  Renamed `top3` -> `in-buy-band`: a class name asserting "3" is what let it
  drift, and the same name is referenced from the template, the CSS, the
  scan-history path and the WCAG contrast tests.

  Written in `applyHorizonBadges()`, NOT `applyBandBoundaries()`, because it is a
  per-row property rather than a boundary — it must stay correct when the table
  is sorted by Theme or Composite, where the cut lines are deliberately
  withdrawn. Verified: sorting by Theme keeps the highlight and drops the lines.

  **Caught during implementation:** `_compute_setup` also sets `in_buy_band`,
  but `build.py` only called it on the *ungated* branch, so the shipped (gated)
  build rendered every badge unhighlighted — reintroducing the same disagreement
  from the other side. The call now runs before the gate, with `setup` still
  withheld from guests immediately after; two tests pin it, one on build.py's
  branch order and one end-to-end through the template.

  Also verified in the browser after a cache-bust (a stale `rescore.js` made the
  first check look like a logic bug): Medium highlights 1-4 with the cut after 4,
  Long highlights 1-5 with the cut after 5. 704 tests pass, including four new
  cross-language `inBuyBand` cases covering average ranks (4.5) and the
  `null <= 4 === true` trap in JavaScript. *(2026-08-14)*

- **Band boundaries drawn in the leaderboard, so the Horizon control is
  visibly doing something** — the selector claimed to "set the Enter/Exit band"
  while rendering byte-identical badges for any book held at the top of the
  table, because `Hold` spans the whole band and every preset contained those
  ranks. The band was always real; nothing drew it. Two solid rules now mark the
  cuts: after the last row inside the buy band (`top_n`) and after the last row
  still held (`top_n + buffer`), with a small legend beside the selector.
  Switching preset moves both lines — Medium cuts after ranks 4 and 9, Long
  after 5 and 13.

  Solid, because rows already carry a dashed separator: a dashed cut would have
  read as one more row divider.

  **Anchored to the last qualifying VISIBLE row, not to a fixed rank.** Ranks
  tie (`rankAverage` yields 4.5, so `rank === top_n` can match nothing), and
  filters hide rows, which would strand a line on a hidden row. Anchoring to the
  last visible row in the band keeps "everything above this line is inside the
  band" true under every filter — verified by hiding ranks 3–4 and watching the
  buy cut move to rank 2, and by hiding every row and watching both lines and
  the legend disappear rather than linger.

  Two rendering traps, both caught by checking rather than assuming:

  1. **The pinned columns swallowed the line on mobile.** Below 600px the first
     two cells are `position: sticky` with an opaque background stacked above
     the row, so a `border-bottom` on the `<tr>` is hidden behind them — the cut
     would have started one column in. Redrawn as an inset shadow on those
     cells, the same workaround the file already used for the vertical edge.
  2. **The fix then lost the cascade on column 2 only.** The existing right-edge
     rule is `#leaderboard-table td:nth-child(2)`, and an ID outranks any number
     of classes, so the class-only override was silently discarded on exactly
     one cell. All four rules now carry the `#leaderboard-table` prefix.

  Verified in the browser at desktop and 375px, in light and dark: the cuts
  render in both themes, the legend is hidden when no lines are drawn, and the
  colours are distinct (sage `--up` for the buy cut, terracotta `--down` at
  heavier weight for the exit cut, which is the more consequential of the two).
  Shown regardless of badge gating — `top_n`/`buffer` are already public in the
  page's `HORIZONS`, so the lines leak nothing, and a guest gets a selector that
  visibly does something. 698 tests pass. *(2026-08-14)*

- **Cut from three horizon presets to two: `medium` → M/4/5, `long` → M/5/8,
  `short` removed** — the lineup is now **one cadence, two band widths**. The
  reader's only dial is how far a holding may fall before it is sold (50% of the
  universe vs 72%).

  | preset | was | now | CAGR | Sharpe | trades/yr | hold | max DD |
  |---|---|---|---|---|---|---|---|
  | `medium` | M/5/4 | **M/4/5** | 15.0 → **15.6%** | 0.84 → **0.85** | 16.8 → **12.9** | 94 → 120d | −35.4 → **−30.8%** |
  | `long` | 2M/4/6 | **M/5/8** | 14.1 → 14.0% | 0.73 → **0.78** | 7.4 → **6.9** | 182 → 183d | −31.4 → −35.4% |
  | `short` | W/3/6 | removed | | | | | |

  `M/4/5` is the best cell in the whole grid on both windows — top Sharpe *and*
  shallowest drawdown — and beats the cell it replaces on return, churn and
  drawdown at once. `M/5/8` delivers what `long` existed for without needing a
  slower cadence, and beats the 2M cell it replaces on Sharpe in both windows.

  **`short` was removed rather than re-tuned** because it was a *cadence* choice,
  and the warm sweep says cadence is not where the return is: every weekly cell
  was dominated, and the five best cells overall are monthly or bi-weekly with a
  50–67% band. Its last incarnation (W/3/6, shipped 2026-08-13) had already
  drifted to trading *less* per year than `medium`, which made a three-way
  Short/Medium/Long lineup actively misleading.

  **Corrects the entry below**, which recorded `long` as unchanged "because
  nothing beat it in either window". That check had been run on starved data.
  Re-run warm, 2M/4/6 is beaten in both windows by six cells. Done is
  append-only, so the error stands there and is corrected here.

  Two invariant tests changed, both deliberately:
  `test_presets_are_ordered_by_holding_period` regained its trade-count
  assertion (relaxed a day earlier for `short`; with one cadence, holding period
  and churn order together again), and `test_long_holds_fewer_names_than_medium`
  became `test_long_tolerates_more_drift_than_medium` — `long` now holds one name
  *more*, because concentration is a risk choice while holding period is a
  horizon choice, and the old lineup conflated them. A new
  `test_presets_share_one_cadence` pins the design so a future preset cannot
  quietly reintroduce the cadence dimension.

  Copy rewritten in both languages (three horizons → two, and "Long is not
  slower to react, it is more forgiving"). Orphaned `equity_short.csv` /
  `holdings_short.csv` deleted. A stale `sm_horizon=short` in `localStorage`
  falls back to the default — verified in the browser, not assumed. 697 tests
  pass. *(2026-08-14)*

- **Horizon presets re-picked at realistic cost — `short` → `W/3/6`, the other
  two deliberately unchanged** — closes the item filed after the 0 bps sweep
  was found to have picked all three cells under free-trading assumptions. Run
  on warm history (post-fix sweep, above) at 100 bps, and again at the ~70 bps
  an ISK account really pays, requiring a challenger to beat the incumbent on
  CAGR *and* Sharpe in both 2008– and 2015–:

  | preset | outcome |
  |---|---|
  | `short` | **W/3/5 → W/3/6.** 14.3%/0.68 vs 14.4%/0.68 on 2008–, 17.1%/0.76 vs 15.9%/0.72 on 2015–; trades/yr **21.4 → 15.7** |
  | `medium` | **unchanged (M/5/4).** Beats every challenger on both metrics in both windows; `M/5/7` costs 0.8pp CAGR and 0.06 Sharpe to halve modelled churn |
  | `long` | **unchanged (2M/4/6).** Nothing beat it in either window |

  `short` ships on **churn alone, not return** — the CAGR and Sharpe difference
  is inside noise, and 27% fewer trades is cost actually paid. Same winners at
  70 and 100 bps, so the choice doesn't hinge on the cost input; the shipped 100
  is conservative for this account.

  **`short` now trades less per year than `medium` (15.7 vs 16.8), by design.**
  The presets are ordered by holding period (63 / 94 / 182 days), which still
  holds. trades/yr is a consequence of band width, not the definition: a wide
  band on a weekly cadence churns less than a narrow band on a monthly one while
  still turning over faster. `test_presets_are_ordered_by_holding_period` was
  relaxed accordingly — it now asserts the holding-period ordering plus both
  presets trading more than `long`, which is the comparison that would actually
  mislead if it broke.

  Config-only: `config/weights.yaml` plus the regenerated `backtests/` artifact.
  Verified in the built dashboard — the stats strip reads `3 / ~63d / 16` and the
  exit rank moves 8 → 9. A reader holding ranks 1–4 sees **no badge change**;
  the effect is on when a holding is told to leave, not on today's board.
  696 tests pass. *(2026-08-13)*

- **Horizon sweep starved its own warm-up, inverting the preset ranking** —
  `scripts/horizon_sweep.py` passed `--start` straight to `fetch_prices`, then
  derived the rebalance calendar from that truncated index. Evaluation therefore
  began on the first fetched bar with no history behind it, and
  `compute_ma_structure` returns NaN for `above_200dma` until 200 bars have
  accumulated ([`src/signals/technical.py`](src/signals/technical.py)) — so a
  `--start 2008-01-01` run scored roughly the first eight months, i.e. the whole
  GFC crash, on a degraded signal set. `--start 2015-01-01` had the same defect.

  **This produced a wrong recommendation, not just noisy numbers.** Starved,
  `M/5/7` beat `M/5/4` by 1.9pp CAGR and 0.09 Sharpe; warm, it *loses* by 0.8pp
  and 0.06 in both windows. The ranking inverted. Every table in the
  "Re-pick the horizon presets" queued item came from starved runs and has been
  deleted rather than annotated. Caught because a same-data comparison of the
  old and new presets through `backtest.py` disagreed with the sweep by 2.1pp on
  an identical cell — the two harnesses had never actually been compared.

  Fixed by separating the two concerns the flag conflated: `FETCH_START` is a
  module constant (`2003-01-01`) that history is always fetched from, and
  `--start` now bounds the evaluation window only, via a new `since=` parameter
  on `replay.rebalance_dates`. Filtering happens *after* the period grouping on
  purpose — slicing the index first shifts which months a multi-period cadence
  like `2M` treats as review months, so the naive fix would have silently
  evaluated a different calendar than the presets were picked on. Regression
  test covers exactly that, cutting mid-parity so a lucky January boundary
  can't make it pass vacuously.

  Verified: the fixed `--start 2008-01-01` reproduces the full-history run to
  the decimal (correct — the data itself begins 2008-03-28), while
  `--start 2015-01-01` still bounds to a genuinely different, warm window. The
  sweep and `backtest.py` now agree exactly on every shared cell. 691 tests
  pass. `backtest.py` carries the same defect on its own `--start` and is
  filed as its own Queued item — latent, since CI never passes the flag.
  *(2026-08-13)*

- **Backtest artifact item closed — all three defects resolved** — the item
  filed 2026-08-05 bundled three problems with `backtests/`. (2)
  non-reproducibility and (3) `--start` being ignored on a warm cache each got
  their own fix and Done entry on 2026-08-12. (1) "the committed artifact is 11
  years narrower than a fresh run" is now resolved too, and its open product
  question — *which window is intended* — was answered in practice by the
  cohort migration: `summary.json` was regenerated 2026-08-10 covering
  **2008-03-28 → 2026-08-07** (full available history from `DEFAULT_START`,
  bounded by ACWI's first date) with only the theme tracks, at the real 100 bps
  cost. That is exactly the resolution the item's own sequencing note called
  for — "regenerate the artifact once, with only the THEME track in it", once
  the sector cohort was retired. The dashboard therefore no longer shows a
  backtest that excludes the GFC: max drawdown reads −44.3% / −35.4% / −31.4%
  across the three horizons rather than the understated −18.4% the defect
  flagged. Verified against the committed artifact, not assumed.
  *(2026-08-12)*

- **Mobile leaderboard is usable** — at 375px the table showed ~37% of itself
  with no pinned columns, so scrolling out to Rank Δ / Trend took the rank and
  theme name off screen and Trend was unreachable blind. **Root cause of the
  cramped width was not a missing rule but a dead one:** a
  `@media (max-width: 600px)` block lived in `_foundation.css.j2` (first CSS
  include) while `_chrome.css.j2` (second) re-declared `.card` margin and
  `.tab-panel` padding unconditionally — and media queries add no specificity,
  so the desktop values won even though the query matched. 104px of a 375px
  viewport was going to margins that were supposed to have shrunk. Fixed by
  moving every responsive override into a new `css/_responsive.css.j2` included
  **last**, consolidating the stragglers from `_sentiment` and `_tables` so the
  convention holds without exceptions. On top of that: the first two columns
  (rank, theme) are now `position: sticky` on mobile, so identity stays visible
  while the data scrolls under them. **Measured 37% → 56% visible, and Trend is
  now reachable with the theme name still on screen.** Touch targets went
  **34 → 2** under 44px; the two left are a 22px checkbox inside an 81×57 label
  (the label is the tap target) and the RSS link, which is 44px tall and queued
  for deletion anyway. The ⚙ ranking control the audit measured at 7×18px is now
  79×44. Desktop verified unchanged (query does not match, 28px margin, static
  columns, table still fits without scrolling). Two regression tests pin
  `_responsive.css.j2` as the last include and fail if any width-based media
  query reappears earlier in the cascade. *(2026-08-12)*

- **Design review P0s** — verified each against the code before changing
  anything, which changed the work: of the four, one was already fixed and one
  was stale. **Fixed:** (a) the `DATA` column, a verbatim duplicate of
  `COMPOSITE` in 20/20 rows (sentiment weighs 0, so `composite = data_score` by
  construction), removed from all three row builders — the server template, the
  signed-in live upgrade in `auth.js`, and the scan-history view — with the
  colspans; (b) `COMPOSITE` given a centre-origin diverging bar plus its number,
  on a fixed ±1.5 scale so bar lengths stay comparable between scans;
  (c) the breakdown `.z-bar`, which filled from the left with width ∝ |z| so
  −2.5 and +2.5 rendered identically, now diverges from a zero line (extracted to
  a testable `_z_bar`); (d) focus indicators — one shared `:focus-visible` ring
  now covers tabs, sortable headers, leaderboard rows and footer links, none of
  which had one. **Already fixed / stale:** `RANK Δ` is populated (13/20) since
  the weekend dedup fix, and the two cited contrast failures now pass (headers
  4.53:1, traj-badge 4.76-5.26:1) after the token retint — so only the `DATA`
  column was genuinely dead, not three columns. Guard tests pin the three row
  builders to the same column count, the colspans to the header count, and the
  Python/JS composite-bar implementations to each other. Verified in-browser in
  both themes: bar geometry measured (track 54px, positives start at the 27px
  centre, negatives end at it), a real Tab press shows a ring, no console errors.
  *(2026-08-12)*
- **Gate modal accessibility** — the sign-in/landing modal declared
  `aria-modal="true"` and implemented none of it: no focus move, no trap, no
  Escape, no backdrop close, so the first Tab landed *behind* the overlay. It now
  binds to the shared `window.SMModal` helper (`templates/_modal.js.j2`) that the
  methodology and tab-guide modals already used — the helper was complete and
  explicitly waiting for this, since it touches auth. Fail-open: if the helper is
  absent, `auth.js` falls back to the plain hidden toggle rather than taking
  sign-in down. Only the explicit "Continue as guest" press still sets
  `guest_dismissed`; Escape and backdrop-click just close, so a stray Escape
  cannot permanently hide the sign-in prompt. Also corrected two comments the
  audit caught pointing the wrong way — `_methodology.html.j2` claimed to mirror
  the gate modal when the helper was extracted *from* it, and `_modal.js.j2`
  still described the gate modal as unmigrated. Verified in-browser: focus moves
  into the dialog on open, Tab and Shift+Tab both wrap inside it, Escape and
  backdrop close while a click *inside* the panel does not, and focus returns to
  the exact element that opened it. *(2026-08-12)*

- **`--start` now trims a warm price cache** — `fetch_prices` returned the whole
  cached parquet frame on a cache hit, so once `data/backtest_cache/` held long
  history a narrower `--start` was silently ignored and the run covered the full
  window while reporting the narrow one. `_cache_is_fresh` only ever rejected a
  cache that was too *short*; nothing handled one that was too *long*. Now trimmed
  on load. This mattered most for the queued preset re-pick, which depends on
  multi-window checks (2008– vs 2015–) that would otherwise both have run on the
  full window. Regression test pins the cache branch with `stats_out` — an earlier
  draft "passed" against the real cache only because it was stale enough to
  refetch from the network, where `start` is honoured anyway. Closes defect (3) of
  the "Backtest artifact" item; (1) staleness is also resolved (artifact
  regenerated 2026-08-10 at 100 bps, guarded by
  `test_backtest_artifact_was_generated_at_the_configured_cost`), leaving only
  (2) run-to-run non-reproducibility. *(2026-08-12)*
- **Backtest runs are reproducible again** — two identical `backtest.py` runs
  disagreed at ~1e-7 on every metric, so "did this change the backtest?" could
  not be answered by diff. Root cause was *not* the engine: with the same prices
  in one process it is exactly deterministic, and holdings already matched across
  959/221/110 periods. The drift came from each run re-fetching prices, because
  `_cache_is_fresh` judged coverage by the cache's **first row** — so any
  instrument that simply did not exist at `--start` was ruled "too short" forever.
  At `--start 2003-01-01` that was **49 of 53** cached tickers, refetched on every
  single run. Caches now record the window they were fetched over (a `.meta.json`
  sidecar, written atomically, best-effort) and coverage is judged against that;
  caches without the sidecar keep the old behaviour and self-heal on next fetch.
  Verified end-to-end: first run fetched 18/20, second run served **20/20 from
  cache** and produced byte-identical metrics and equity curves. Closes defect (2)
  of the "Backtest artifact" item, and removes a large amount of redundant network
  I/O as a side effect. *(2026-08-12)*

- **Seven pre-existing same-idiom badges/tokens now clear 4.5:1 WCAG AA contrast**
  (2026-08-12). Found during the dark theme's own contrast work: several
  badges set their text colour to the *same* colour their background is a
  `color-mix(... N%, transparent)` tint of, and five sites
  (`dashboard/templates/css/_tables.css.j2`) plus the dark theme's own
  `--ok`/`--warn` status tokens fell below 4.5:1 in light mode.

  | Site | Was | Now (light / dark) |
  |---|---|---|
  | `.traj-badge.traj-strong_up` | `--up` 15% (4.26:1 ✗) | 10% — 4.53:1 / 6.76:1 |
  | `.setup-badge.entry` | `--up` 12% (4.43:1 ✗) | 10% — 4.53:1 / 6.76:1 |
  | `.traj-badge.traj-down` | `--down` 8% (4.28:1 ✗) | 2% — 4.64:1 / 5.88:1 |
  | `.traj-badge.traj-strong_down` | `--down` 15% (3.90:1 ✗) | 4% — 4.53:1 / 5.72:1 |
  | `.setup-badge.exit` | `--down` 12% (4.07:1 ✗) | 4% — 4.53:1 / 5.72:1 |
  | `--warn` (`_health.css.j2`, vs `--canvas`) | `#B8620C` (3.72:1 ✗) | `#9F5209` — 4.83:1 |
  | `--ok` (`_health.css.j2`, vs `--canvas`) | `#2E8B45` (3.64:1 ✗) | `#267539` — 4.83:1 |

  The queued item assumed the fix would be "choosing among values already in
  use elsewhere" (the 8/10/12/15% steps `.rank-badge.top3`'s regression fix
  established) — true for the `--up` badges (10% clears both themes), **false
  for the `--down` badges**: `--down` (terra-500) is close enough to
  `--bg-raised` that even the smallest existing step, 8%, still failed at
  4.28:1. Computing the actual per-percentage-point sweep (not assuming the
  existing steps would cover it) found 4% is the ceiling that clears 4.5:1 in
  both themes for `--down`, and `.traj-down` needed 2% to keep some visible
  distinction from `.traj-strong_down`'s 4% now that both sit well below the
  old 8%/15% pair. `--ok`/`--warn` needed new hex values entirely (not a tint
  idiom) — picked by darkening each toward its `--canvas` background until
  clearing 4.5:1, dark-mode values untouched (already 8.6:1+).

  7 new regression tests in `tests/test_color_theme.py`, following the
  existing `.rank-badge.top3`/`.traj-flat` contrast-test pattern (percentage
  read from source CSS, not copy-pasted). Sabotage-verified: reverting
  `.traj-strong_down` to 15% and `--warn` to its original hex each
  independently fail their new test with the expected ratio.

- **`build.py`'s per-asset copy step is now regression-tested** (2026-08-12).
  Static analysis, no DB/build needed: `tests/test_build_assets.py` greps
  every template for `<script src="assets/…">`, greps `build.py`'s copy
  block for every `docs_assets / "…"` destination, and asserts the first set
  is a subset of the second. Sabotage-verified against the exact bug it
  targets — removing `theme.js`'s copy block fails the test with a clear
  message; restoring it passes.

  This exists because that precise failure already happened: `theme.js` was
  referenced by both pages from the dark theme feature's first commit but
  never added to the copy block, so the whole feature 404'd silently for 3
  commits until a manual browser check caught it (`python3 dashboard/build.py`
  exits 0 either way — nothing about the build script's own success signals
  whether the *output* actually serves what the templates ask for).

- **Dark theme** (2026-08-11). System `prefers-color-scheme` default, plus a
  manual Auto/Light/Dark override persisted to `localStorage` — a scope
  expansion from the original spec, which was system-only until the human
  partner asked for a manual override mid-brainstorming. Warm dark palette
  (not a neutral/cool grey) to stay visually consistent with the existing warm
  beige light theme rather than reading as a bolted-on generic dark mode.
  Charts follow via client-side colour substitution over the baked Plotly
  JSON (`CHART_DARK` map + `SMTheme.recolor`), not a baked second payload.
  Flash-prevention is a synchronous inline script, first in `<head>`, that
  sets `data-theme` from `localStorage` before any stylesheet parses —
  verified by disagreement (OS light / stored dark and OS dark / stored
  light both render correctly from first paint on a hard reload).

  **P0 contrast fix**, measured with real WCAG relative-luminance ratios
  against each element's actual composited background, not carried-over
  spec numbers: column headers (`thead th`, light theme) **2.95:1 → 4.53:1**
  via `--fg4` (`--beige-500` → `--beige-550`). `.rank-badge.top3` regressed
  to a failing ratio partway through implementation (15%-tint idiom) and was
  fixed in-flight by dropping to an 8% tint. `.traj-badge.traj-flat` — the one
  P0 badge in this feature's scope — passed light (4.63:1) but was found
  failing dark (`--fg4` 10%-tint-of-itself against `--bg-raised`) during this
  task's own final verification pass: **4.33:1 → 4.85:1**, fixed by brightening
  dark-mode `--fg4` from `#9A9078` to `#A59A80` at the token layer (both the
  `[data-theme="dark"]` block and its `@media` Auto-fallback twin, which must
  stay value-identical per `test_dark_tokens_are_three_way_consistent`).

  **Raw-ramp cleanup beyond the spec's original hex audit**: promoted every
  hardcoded hex and raw-ramp `var(--beige-*/--green-*/--terra-*)` reference
  outside `_foundation.css.j2` to a semantic token, across `_tables.css.j2`,
  `_sentiment.css.j2`, `_chrome.css.j2`, `_guides.css.j2`, and `_charts.css.j2`
  — anything still reading a raw ramp directly is stuck in the light palette
  forever, since the ramps themselves are intentionally left undefined in the
  dark blocks (`test_raw_ramps_untouched_in_dark_blocks`). Almost all of these
  were value-for-value swaps with no visible change; two were deliberate,
  approved exceptions where the light theme's rendered colour changed on
  accessibility grounds: `.tab-note`'s caption colour (`#8C8370` →
  `var(--fg4)`) went **3.75:1 → 5.63:1** against its card background, and
  `select.sector-select:focus`'s border colour (`var(--green-400)` →
  `var(--brand-strong)`) went **2.46:1 → 5.16:1** against the select's own
  `--bg-raised` background — both were failing WCAG AA before this pass.

- **Shipping flagged unbuyable — scored, never held** (2026-08-10). One flag in
  `config/themes.yaml` (`unbuyable: true`) drives both halves, so the board and
  the published backtest describe one strategy. Shipping stays in the universe
  because it shapes the cross-sectional z-scores; dropping it measured worse on
  the default Medium preset.

  **On the board:** a quiet `⊘ Not buyable` marker on the row, the Enter prompt
  suppressed (Hold/Exit survive — the reader may hold the exposure another way,
  and only the *buy* prompt is false), and the drill-down says why instead of
  rendering an empty panel. Both render paths carry it: the baked page from the
  row flag, the signed-in rebuild from `window.UNBUYABLE`.

  **In the backtest:** `strategy.simulate(..., unbuyable=…)` removes it AFTER
  selection, so the slot goes unused rather than passing to rank N+1 —
  substituting measured worse in all three presets on both CAGR and Sharpe.
  Regenerated figures, and the preset stats in `weights.yaml` with them:

  | preset | periods holding it | CAGR | Sharpe |
  |---|---|---|---|
  | short | 57 / 958 (5.9%) | 13.9% → **14.3%** | 0.67 → 0.68 |
  | medium | 25 / 221 (11.3%) | 14.2% → **15.0%** | 0.81 → 0.83 |
  | long | 4 / 110 (3.6%) | 13.1% → **14.1%** | 0.70 → 0.73 |

  Smaller than the +1.1/+2.7/+1.1pp measured on 2021+ alone, as expected: BOAT
  has prices only from 2021-08, so 13 of the 18 backtest years are unaffected.
  Same direction in all three, which is the coherence check that matters.

  **Two things that nearly shipped wrong:**

  - `unbuyable_json` was first derived from `leaderboard_rows`. Those are
    **lagged** — gating capped this build at scan 150, a 13-theme universe,
    while the live scan has 18 — so it rendered `[]` and would have dropped the
    marker on the signed-in path, the only path that currently shows Shipping
    at all. Now sourced from config via `breakdown.unbuyable_names()`.
  - The artifact test read `holdings` as lists of sector keys; they are
    `{"date", "sectors"}` dicts, so it compared against the dict's keys and
    passed on every input, including artifacts that *did* book Shipping. It
    reported "0 periods held Shipping" both before and after the change, which
    briefly made a correct result look like a no-op. Now asserts the structure
    before asserting the content.

  **Code review found the flag was only half-applied.** A badge is not the only
  way to say "buy this": `detect_badge_events` still emitted an entry event for
  Shipping, and `build_personal_alerts` fans entry events to every enabled user
  — so the board hid the prompt while the push notification still delivered it,
  on the loudest channel there is. The badge scorecard also folded suppressed
  prompts into the Enter cohort, making its forward-return stat vouch for
  something the reader is never shown. Both now read the same flag.

  The predicate itself moved to `src/universe.py`, because the review caught the
  dashboard matching on a bare theme name while the backtest matched on the
  region-scoped `THEME|<name>` key. Latent only because the US/EU cohorts are
  retired — a same-named sector would have been unbuyable on the board and
  tradeable in the backtest. Four surfaces, one region-scoped predicate now.

  **Noticed, not fixed** — the lag means guests see 13 themes while the live
  board has 18, and the five newer themes (Shipping among them) have no
  drill-down panel for signed-in readers either, since auth.js reuses only the
  baked panels. That is the queued *Signed-in drill-down gap after a universe
  change* item; this confirms it is still live.

- **Badges are action-aware and signed-in only** (2026-08-10). Two queued items
  shipped together, because gating removes the guest case and makes
  "every badge render has holdings available" the only case rather than a
  special one.

  **Wording (Jonas's call, mid-build):** `▲ Enter / ● Hold / ▼ Exit`. Verbs, so
  they read as actions, but the strategy's own vocabulary rather than a
  broker's — `Buy/Hold/Sell` was rejected because the site is public and carries
  "Analysis tool, not investment advice". Swedish unified to `Gå in / Behåll /
  Gå ur`, which also fixed an existing split where the badge said *Ursteg* and
  its own filter chip said *Utsteg*.

  **The rule** (`Rescore.badgeForRank`): not held + buy band → Enter; held and
  anywhere above the exit rank → Hold; held + past the exit rank → Exit;
  otherwise nothing. `Hold` deliberately spans the buy band *and* the silent
  middle, so a holding drifting rank 4 → 6 keeps one label — scoping it to the
  buy band would reintroduce exactly the flicker the band rule exists to remove.
  The two rows that motivated the change: `Entry` on something already owned
  (read as a buy signal when the honest action was nothing) and `Exit` on
  something never owned.

  **Gating** keys off the same `auth_ctx["auth"]` flag as the content lag, so a
  local build with no auth keeps its badges. It had to happen where `setup` is
  computed, not at render: `setup` also reaches the reader via the row's
  `data-setup` attribute and via `data.json`'s theme rows. All three verified
  empty on the built page.

  Four things found while doing it, all fixed here:

  - **The sentiment-rescore path was still on the pre-band heuristic** —
    trajectory + change score, the rule `_compute_setup` replaced. Toggling the
    sentiment weight silently re-badged the whole board by a rule no other path
    had used since. All four paths now delegate to one pass.
  - **Rescoring never updated `data-rank`**, so the next badge pass and the
    Top 5 filter read pre-rescore ranks.
  - **Horizon switching left badges in English** for a Swedish reader; the pass
    now re-applies the language, and rewrites `data-en` because the badge span
    is reused across kinds and `applyLang()` restores English from that cache.
  - **`position-warn` (the ⚠ on a holding gone to Exit) was derived separately**
    in `positions.js` by looking for a rendered `.setup-badge.exit` — i.e. from
    whatever the previous pass had left behind. It is the same fact as the Exit
    badge now, so the badge pass owns both.

  A missing `badges_gated` context key renders as **gated**, not ungated: the
  obvious `{{ 'true' if badges_gated else 'false' }}` emits `false` for an
  undefined name, so dropping the key from build.py would have published the
  badge to guests silently. Test covers it.

  **Not touched, deliberately:** broadcast alerts (`src/alerts.py`) stay
  band-only and alert on crossings; personal alerts already joined holdings.
  The Backtest tab's badge scorecard scores the *band* because it has no
  holdings history. All three had their label renamed to `▲ Enter` only, so the
  product speaks one vocabulary.

  **Code review caught four things, all fixed in-branch:**

  - **`hidden` did not hide the filter chips.** `.filter-group { display: flex }`
    is an author rule and beats the UA stylesheet's `[hidden] { display: none }`
    at any specificity, so guests kept the Enter/Hold/Exit chips and clicking one
    emptied the board — the exact failure the code claimed to prevent. Eight
    other toggled elements in this CSS already carry an explicit
    `X[hidden] { display: none }`; `.filter-group` needed one too.
  - **Applying the action-aware rule without holdings deletes every Exit badge**
    (nothing is held, so nothing can be exited). That hit ungated builds, where
    the pass ran over Exit badges the server had just baked, *and* signed-in
    users whose holdings read failed — `loadHoldings()` fails open to an empty
    Set, which is indistinguishable from "owns nothing". Now three-way:
    `positions.js:holdingsState()` returns ready / loading / unknown, and
    `Rescore.badgeFor()` maps them to action-aware / nothing / plain band. A
    possibly-irrelevant Exit beats a hidden real one.
  - **A mid-fetch pass flashed "Enter" on held themes** — `loading` now badges
    nothing rather than guessing.
  - **The Swedish unification missed five more strings** (`alerts_intro`, the
    drill-down guide, the footer, and both alert modules), which would have
    reintroduced the Utsteg/Ursteg split this change set out to remove.

- **Rank-settings gear is a real, labelled control** (2026-08-10). Measured on
  the live page it was a **7x18px** bare `⚙` glyph at **3.67:1** contrast whose
  only accessible name was an `aria-label` — for the control that silently
  re-ranks which themes show Entry. It failed target size, labelling and
  contrast simultaneously.

  Now `⚙ Ranking`: **75x32** on desktop, **79x44** on touch pointers, **7.2:1**
  contrast, with visible text instead of an `aria-label` (an aria-label
  overrides the visible name for AT, and a control this consequential should
  say what it does on its face) and a `:focus-visible` ring. Matches the
  sibling `ⓘ How to read this tab` trigger. The glyph sits in its own non-i18n
  span so it survives a language switch; `rank_settings` added to the Swedish
  dictionary.

  Fixed while verifying, and not part of the original complaint: the popover is
  ~347px wide and anchored to the trigger, so on a 375px viewport **neither
  anchor fit** — `right: 0` put its left edge at **-179px**, and `left: 0` would
  have run off the other side. Below 600px it now anchors to the whole utility
  row and spans it, wrapping its two controls: 271x74, fully inside the
  viewport, both inputs reachable. Pre-existing, but making the trigger
  prominent without this would have sent people to a panel they could not use.

  Still open, deliberately: the popover does not close on outside click or
  Escape, and the weight `<input type=number>` re-ranks with no confirmation.
  Both are the panel's behaviour rather than its discoverability.
- **Horizon selector shows only the horizon** (2026-08-10). Each `<option>` read
  `Short — 3 held, ~49d, 22 trades/yr`, so the control's own label carried three
  facts and the dropdown was hard to scan. Options are now just
  `Short` / `Medium` / `Long`, with the selected horizon's cost rendered beside
  the control and updating live on switch.

  The numbers were worth keeping — they make the cost of the choice visible —
  but the three-way *comparison* they enabled already exists in the Backtest
  tab, which tabulates every preset and highlights the active row. The option
  label was duplicating it in the one place that cannot lay it out.

  Implementation note: numbers live in their own elements and the unit words
  carry `data-i18n`. `applyLang()` rewrites `[data-i18n]` textContent wholesale,
  so a single node holding both would have its figures blanked on every language
  switch. Verified EN→SV→EN and switching horizon while in Swedish.

  Fixed in passing: `horizon_label` and `horizon_note` carried `data-i18n` but
  had **no Swedish entry**, so they silently fell back to English. Added
  alongside the new unit strings.

- **Tab guides converted from inline `<details>` to modals** (2026-08-09).
  Each guide was a flex sibling of the filter bar inside `.utility-row`, so
  opening one inflated the row to ~700px: `align-items: center` stranded the ⚙
  mid-column, the eight filter chips collapsed into a floating block detached
  from the table they filter, and the leaderboard was pushed below the fold. At
  375px the summary was squeezed to 44×90px and rendered as a five-line vertical
  word-stack.

  All 8 guides (7 tabs + the sentiment page) are now one modal per page, with
  every guide body pre-rendered inside it and toggled by key. Bodies stay in the
  DOM rather than being cloned in on demand, so the i18n pass still finds every
  `[data-i18n-html]` node and can swap EN/SV on guides for tabs the reader has
  not opened.

  Measured before/after at 1280×800: the utility row now stays **36px whether
  the guide is open or closed** (was inflating to ~700px) and the filter chips
  do not move at all. At 375px the trigger is a single-line 143×44 button (was
  44×90 across five lines), and the panel fits the viewport with its own scroll.

  The modal machinery — focus trap, Escape, backdrop close, focus restore — was
  extracted from `_methodology.html.j2` into `_modal.js.j2` and both now share
  it, rather than carrying two copies. It is defined with `window.SMModal ||`
  so double-inclusion cannot swap the object identity under an already-bound
  modal. **The gate modal is still on its own incomplete handling** and remains
  queued; it touches auth, so it stays a separate change — but the helper it
  needs now exists.

  It also gets its **own header illustration** (`_guide_illo.html.j2`), not the
  rotation arcs the methodology and gate modals share. Those depict rotation;
  this depicts the ranked board and its bands — a descending composite profile
  with the buy band, the deliberately quiet hold band (drawn with explicit
  dashed edges, because a soft fill alone did not read as a *band*), and the
  exit tail. Zone boundaries match the shipped Medium preset (top_n 5,
  exit_rank 9), and the ▲/▼ marks are the leaderboard's own, so the picture
  speaks the product's vocabulary rather than inventing a second one. Bars rise
  from the baseline rather than arcs drawing, sharing the `--illo-soft` easing
  so the two read as one family. Full `prefers-reduced-motion` fallback.

  Verified in-browser: all 7 triggers open their own guide and only that one;
  Escape and backdrop close while a click inside the panel does not; focus
  moves to the close button and returns to the trigger; EN→SV→EN round-trips
  the content correctly; the sentiment page titles its modal "How is the
  sentiment score calculated?" rather than the generic heading; console clean.

- **Duplicate weekend/holiday scans no longer counted as observations**
  (2026-08-09). The cron runs seven days a week against a five-day market, so
  Saturday and Sunday scans replay Friday's close unchanged — correctly so,
  nothing moved. Two consumers read raw `scan_id`s and therefore counted
  replays as data:

  - **`Rank Δ` compared against `scan_ids[-2]`**, so it rendered `—` for every
    row on Saturday, Sunday **and Monday** (Monday's predecessor is Sunday,
    which still carries Friday's close). Verified against the live DB:
    153→154 (Thu→Fri) changed 12 of 20 ranks; 154→155 and 155→156 changed
    **zero**.
  - **The Trend slope averaged the last 5 `scan_id`s**, of which only **3 were
    distinct** on 2026-08-09 — diluting the slope toward flat by roughly 2.5×
    in the column the guide explicitly tells the reader to trust for exits.
    Semiconductors read `[14, 13, 13, 13, 13]` where the true sequence was
    `[14, 13, 13]`.

  New `dashboard/rows.distinct_scan_ids()` collapses *consecutive* duplicate
  scans, keeping each run's newest id so the rendered scan is always the latest.
  It fingerprints on **rank and composite together**, not composite alone —
  declaring two scans identical when they are not would skip a real
  observation, so the wider fingerprint is the safe direction. NaN maps to a
  sentinel, since `NaN != NaN` would otherwise make a scan differ from itself
  exactly when scores are missing.

  Keyed off the *data*, not the calendar, so market holidays — which produce the
  identical duplicate on a weekday — are handled by the same code without a
  holiday calendar. Past `MAX_DUPLICATE_RUN` (7) consecutive replays the delta
  falls back to showing no change: that many means the pipeline is stuck, not
  that the market was quiet, and showing a delta would present week-old data as
  a fresh move.

  Effect on the live build: 6 of 13 rows now show real movement where
  previously all 13 read `—`.

  13 new tests, **sabotage-verified** — the two that matter fail when the fix is
  reverted. They also pin the inverse: genuinely unchanged ranks must still read
  `—`, so skipping replays cannot manufacture movement.

  Chose the data-driven fix over skipping weekend cron runs: a cron rule would
  need a holiday calendar to be correct, and the daily run is also the heartbeat
  that proves the pipeline still works.

- **`acceleration` removed from scoring, replaced by `return_1m`** (2026-08-09).
  `acceleration = return_1m - return_3m`, and `return_3m` is simultaneously a
  positive Level input — so the composite carried the same return with one sign
  in Level and the opposite sign embedded in Change. Measured over 176
  month-ends it correlated **-0.31 with the composite it belonged to** and
  **-0.82 with return_3m**: the only scored signal pulling against its own score.

  Two candidate fixes, both tested across **3 presets x 2 windows at 100 bps**
  rather than in one cell:

  | variant | Sharpe deltas across the 6 cells | verdict |
  |---|---|---|
  | drop it entirely | -0.05, -0.09, -0.03, -0.05, -0.02, +0.05 | worse in 4 of 6 — rejected |
  | swap for `return_1m` | +0.06, +0.03, +0.06, +0.03, 0.00, -0.01 | improves or holds in 5 of 6 — adopted |

  The swap removes *only* the `- return_3m` term: `return_1m` already entered
  positively inside `acceleration`, so this is not a new bet on one-month
  momentum and carries no new short-term-reversal exposure.

  Regenerated figures at 100 bps (previous in brackets): short 13.9% CAGR /
  0.67 Sharpe / 22.1 trades-yr [12.2% / 0.61 / 26.9], medium 14.2% / 0.81 /
  17.6 [13.9% / 0.78 / 19.5], long 13.1% / 0.70 / 7.7 [13.2% / 0.70 / 7.2].
  Short gains 1.7pp of CAGR *and* trades five fewer times a year; long is
  roughly neutral.

  `acceleration` stays computed and stored, and now appears in the drill-down's
  "Not scored" line instead of the Change block. Methodology copy and
  ARCHITECTURE updated to match.

  Three new tests pin the pillar composition, which nothing had been guarding:
  `acceleration` must stay out of the scored lists, the two pillars must be
  disjoint and every scored name must exist in `SIGNAL_COLUMNS` (a typo there
  scores a column of zeros silently, since z-scoring fills missing with 0.0),
  and `weights.yaml`'s display-order keys must match the real lists.

  Also replaced a fragile test written the same day: it blocklisted the known
  gross CAGRs to catch a zero-cost regeneration, and produced a false positive
  within hours when this change legitimately moved Medium's net CAGR onto a
  blocklisted number. It now asserts `backtests/summary.json`'s recorded
  `cost_bps` matches the configured cost — the actual invariant.

- **README and ARCHITECTURE rewritten for the system that exists** (2026-08-09).
  Both still described the retired sector architecture: `README.md` opened *"a
  daily momentum scanner for US SPDR and STOXX Europe 600 sector ETFs, mapped to
  the 11 GICS sectors… a parallel thematic ETF track"*, four days after the
  sector cohort was retired and themes became the only cohort. `ARCHITECTURE.md`
  listed **seven modules in its index that do not exist** (`constituents.py`,
  `breadth.py`, `sector_map.py`, `rotations.py`, `sector_etfs.yaml`,
  `rotations.yaml`, `sector_map.yaml`) and still named stooq the primary price
  source. Root cause: the Phase 1 rebrand changed the README *title* and left
  the body.

  Both rewritten from the code rather than edited in place. ARCHITECTURE now
  carries the things that were undocumented and are easy to get wrong:
  the exclusive-`end` price contract and why it exists; `align_cohort_asof` and
  the per-ticker-freshness problem it solves; that the pillar lists are
  hardcoded in `scoring.py` while `weights.yaml`'s `level_signals:` keys only
  control dashboard column order; that `region` reads as legacy but is
  load-bearing as the filter keeping retired sector rows out of every read;
  that `positions` / `alert_prefs` / `v_recent_scores` are managed Supabase-side
  and not by this repo's DDL; the `SV` vs `SV_HTML` i18n rule; that alerts fire
  on band *crossings* not membership; and that the hysteresis band is stored in
  absolute ranks so it does not scale with universe size.

  Also recorded rather than quietly left: yfinance is now a single point of
  failure, `breadth_above_50dma` is a permanently-NaN leftover column, and the
  daily cron runs seven days a week against a five-day market.

  Verified mechanically, since listing non-existent modules was the original
  defect: every backticked file reference in both documents resolves to a real
  git-tracked file, and every constant quoted in the prose (18 themes, ACWI,
  `LAG_DAYS=7`, `MAX_ASOF_LAG_DAYS=4`, 50 bps, both pillar signal lists, the
  five rebalance cadences) was read back out of the code and matched.

- **Backtest costs are no longer assumed to be zero** (2026-08-09). `--cost-bps`
  defaulted to `0.0` in `backtest.py` **and** in `scripts/horizon_sweep.py` —
  the sweep that picks the presets. Free trading systematically flatters
  whichever cadence trades most, and measured on this universe the preset CAGR
  ranking **inverts at roughly 50 bps**:

  | cost | Short | Medium | Long |
  |---|---|---|---|
  | 0 bps (what picked the presets) | **17.4%** | 16.1% | 14.2% |
  | 50 bps | 14.8% | **15.0%** | 13.7% |
  | **100 bps (the rate actually paid)** | 12.2% | **13.9%** | 13.2% |

  Sharpe told the same story at every level including zero (Medium 0.88 vs
  Short 0.80), so Medium was always the right default — but the Backtest tab
  presented Short's 17.4% as the top line.

  New `costs.round_trip_bps` in `config/weights.yaml`, read via
  `src.horizons.round_trip_bps()` so the backtest, the sweep and the dashboard
  share one assumption. Both CLIs now default from it; `--cost-bps 0` still
  reproduces the old figures.

  Set to **100 bps**, from Avanza's own fee disclosure for L&G ROBO Global
  Robotics (the UCITS equivalent of BOTZ) on a 10 000 SEK position: *"Avgifter
  för köp och sälj — Avanzas avgifter: 100 SEK / 1%"*. That heading covers both
  legs, so it is already round-trip. **At that rate Short is the worst of the
  three presets, not the best** — the ranking the 0 bps sweep produced is
  exactly inverted.

  Deliberately excluded from the number: the fund's 0.8% TER and 0.03% internal
  dealing costs, both of which are annual drags rather than per-trade costs and
  would be billed per turnover if they lived in this field. Neither is modelled
  anywhere in the backtest — recorded as its own queued item.

  Recorded preset CAGRs regenerated net (0.122 / 0.139 / 0.132) and
  `backtests/summary.json` rebuilt. Tab copy now reads "net of 100 bps
  round-trip trading costs" instead of "no costs".

  Fixed in passing, both found while editing: `note_backtest_caveat` carried
  `<strong>` markup in the **`SV`** dictionary, which is applied via
  `textContent` — so switching to Swedish rendered literal `<strong>` tags on
  the page, and switching back left the English permanently unbolded. Moved it
  and `note_backtest` to `SV_HTML`/`data-i18n-html` and verified the bold
  survives an EN→SV→EN round-trip. The leaderboard guide still said "best of
  these **20**" after the 20→18 trim while the Swedish said 18; both now derive
  from the rendered row count. (`bt_themes_empty` also carries `<code>` but is
  referenced nowhere — dead key, left alone.)

  Not done here, queued instead: re-picking the presets themselves. At 50 bps
  all three current cells are off the frontier, and `W/3/6` beats the current
  `short` on return, Sharpe and churn simultaneously — but that changes what
  the dashboard tells you to hold, on one sweep over one history, and this repo
  has twice this month had a single-cell result reverse under a subperiod check.

- **stooq retired — the scanner is honestly yfinance-only now** (2026-08-09).
  `prices_stooq` had been 0 on all 20 instrumented scans; a probe confirmed why
  before touching anything, ruling out the "fix the endpoint" option the
  backlog had left open. `curl` (with or without a spoofed browser user-agent)
  gets an HTTP 200 whose body is a JavaScript proof-of-work anti-bot challenge,
  never CSV. Python `requests`' default user-agent gets a flat HTTP 404
  instead — a different rejection path, not a flakier version of the same one.
  Neither is a URL or header fix; solving a SHA-256 proof-of-work server-side
  to fetch a CSV was ruled out as circumventing anti-bot protection, not
  "fixing an endpoint" — so replacing stooq with a different fallback source
  was deliberately left as a separate, larger item (provider choice, most need
  an API key, own rate limits) rather than folded in here.

  Removed `_fetch_stooq`, `_stooq_symbol`, and the two-source loop in
  `_fetch_single` (`src/data/prices.py`); `fetch_prices` now reports
  `{cache, yfinance}` only. Left alone, deliberately: the `prices_stooq` DB
  column (`src/state.py`) and its historical values — a schema change against
  a live database for a column that just reads 0 going forward isn't worth the
  risk, matching the standing decision on `region`/`gics_sector` naming. The
  health panel (`_footer.html.j2`) and methodology copy no longer mention
  stooq, so they stop implying a redundancy that has not existed since at
  least 2026-07-21. Verified in the browser: health panel reads
  `yfinance N · cache N · failed N`; a live dry-run scan completed end-to-end
  (`Price sources: yfinance 0/20, cache 20/20`) with no stooq references left
  in the source tree outside the DB column and its tests. 580 passed
  (was 588; net of tests deleted for dead code, one added for the
  now-reachable "0 succeeded" warning path).

- **Rebrand Phase 1 — the product is now "ETF Momentum"** (2026-08-09). Display
  name only: `<h1>`, both page `<title>`s, the gate modal, the Atom feed title
  and subtitle, the alert email subject, and the `scan.py` / `stats.py` CLI
  banners, plus `README.md` and `ARCHITECTURE.md`. No URL moved and no Supabase
  config was touched, so sign-in was never at risk — that is Phase 2, still
  queued and still optional.

  The sweep turned out to be the larger half. Surviving sector-era copy was
  rewritten in **both languages**: the RRG, drill-down, momentum-shift and
  history tab guides, the nav segment ("Sectors" → "Themes"), the scan-history
  headers, the filter empty state, and the footer health label. The sentiment
  guide was the worst of it — it still described "the 11 GICS sectors", topic
  codes, and "Both US and EU rows for the same GICS sector share the same
  score", none of which has been true since the sector cohort was retired on
  2026-08-05; it now describes the per-theme keyword queries the code actually
  runs (`src/data/news_sentiment.py`). A Swedish mistranslation was fixed in
  passing: "vs peers" had been rendered *jämnåriga* (people of the same age)
  rather than *jämförbara*.

  Deliberately untouched: `sector_key`, `data-sector`, `sector_count`,
  `#sector-select` and the `region` / `gics_sector` DB columns — that is the
  separate data-layer item, which recommends leaving them alone.

- **Cohort as-of alignment — every ticker is now scored on the same last bar**
  (2026-08-09). Signals read `iloc[-1]` of whatever series they are handed
  (`src/signals/*.py`), and alignment only ever happened *within* a ticker
  (ticker vs benchmark, close vs volume) — never across the cohort. Since the
  composite z-scores each signal *across* the cohort, a theme ending on Tuesday
  could be ranked against a peer ending on Wednesday.

  **Quantified before fixing, and the premise turned out to be half wrong.**
  `prices_yfinance` is emphatically non-zero — 22–27 tickers on 13 of the 20
  instrumented scans — but `prices_stooq` is **0 on all 20**, and stooq now
  returns HTTP 404 for every symbol. So the cross-source skew (stooq inclusive
  `d2` vs yfinance exclusive `end`) has never actually fired: there is only one
  working source. What remains live is the per-ticker path — cache freshness is
  decided independently per ticker (`_cache_is_fresh`), so one refetched ticker
  beside 19 cache hits staggers the cohort, which is reachable every time the
  universe changes (it changed twice in the first week of August).

  Shipped: `align_cohort_asof()` in `src/data/prices.py`, called by `scan.py`
  between fetch and scoring. As-of = the newest date every kept ticker has a
  bar for; a ticker lagging the cohort's modal last date by more than 4 calendar
  days is dropped instead of dragging everyone back to its date (the existing
  80% coverage guard catches it if that becomes widespread).
  `tests/test_price_asof_alignment.py` pins the invariant end-to-end: whatever
  `fetch_prices` returns, the frames handed to the signal builder all end on
  the same date.

  The source mismatch was also settled, in the *safe* direction: `end` is now
  documented as EXCLUSIVE and `_fetch_stooq` converts (`d2 = end - 1`), rather
  than making yfinance inclusive. Code review caught why that matters — an
  inclusive `end` pulls in Yahoo's partial candle for an in-progress session on
  any run during market hours (manual `workflow_dispatch`, local dev), and
  `_cache_is_fresh` only checks the *date*, so that half-formed close would be
  cached and never refetched. Excluding the current session is the property
  worth keeping; the first draft of this fix threw it away.

  Left queued rather than folded in: the dead stooq source, the weekend cache
  staleness the grace window causes, and persisting the as-of date to `scans`.

- **Diversifier audit — the diversification thesis mostly failed; universe
  trimmed 20 → 18** — the open thread from the 2026-08-08 audit. The seven names
  added on 2026-08-05 were selected on correlation alone, which is blind to
  whether a name is simply worse. Checked properly this time: drop-one on the
  **backtest**, at matched window and matched band.

  **First attempt was invalid and is worth recording.** Drop-one at a single
  buffer flipped sign for 6 of 9 themes between buffer 4 and 5 — Gold Miners read
  −2.4% CAGR ("essential") at one and +1.4% ("dead weight") at the other. The
  measurement was dominated by the band interaction, not by the theme. Repeating
  it across five buffer settings and counting how often removal helps is what
  made it stable.

  **The finding.** Correlation did fall as designed (0.52 → 0.375) but bought
  almost no drawdown protection, because in the crashes that matter everything
  falls together. Of the seven:

  | name | verdict |
  |---|---|
  | Energy Producers (IXC) | **removed** — hurts at 5/5 buffers; drawdown 5.8pp better without |
  | Medical Devices (IHI) | **removed** — hurts at 5/5; drawdown 3.5pp better without |
  | Insurance, Healthcare Providers | kept — earn their place on **return**, not diversification |
  | Gold & Precious Metals Miners | kept — the only genuine risk diversifier, at ~1.4pp CAGR for ~1.1pp drawdown |
  | Shipping, Food & Beverage | kept — ambiguous; not trimmed further on thin evidence |

  Presets re-picked on the 18-theme universe (short W/3/5, medium M/5/4, long
  2M/4/6) rather than band-scaled mechanically. Medium lands at band 50% again.

  **Honest scorecard — this is not a clean win on every preset:**

  | preset | before (20) | after (18) |
  |---|---|---|
  | Short | 18.1%, 0.84, −39.3%, 34/yr | 17.4%, 0.80, **−44.3%**, 27/yr |
  | **Medium (default)** | 15.5%, 0.84, −38.3%, 21/yr | **16.1%, 0.88, −35.4%, 20/yr** |
  | Long | 15.0%, 0.78, −35.8%, 8/yr | 14.2%, 0.74, **−31.4%**, 7/yr |

  Medium improves on everything. Long trades less and drops less but earns less.
  Short is genuinely worse on drawdown. The default is what most matters, and the
  two removed names were harmful at every setting, so the change stands — but it
  is a trade, not a free win.

  `test_methodology_keeps_its_factual_anchors` caught the docs still claiming
  "20 themes" the moment the config changed, which is exactly what it was
  written for.

- **Methodology and tab guides rewritten for a novice reader** — the docs still
  described US/EU sectors, a monthly-only rotation, and the *old* trajectory-based
  Entry/Exit rule, all of which the 2.0 and horizon work replaced. Worse than
  stale: the badge section actively described behaviour the code no longer has.

  The methodology modal is now built to teach rather than specify — it opens with
  a one-sentence summary, defines "theme" and "ETF" before using them, explains
  momentum as a tendency rather than a law, explains z-scores in plain terms
  ("0 = average, +1 = better than about 5 of 6"), and devotes a section each to
  the horizon presets and the hold band, since those are the settings that decide
  what the dashboard tells the reader to do.

  Two things it now states that it previously did not: that Entry/Exit describe
  *position, not health* (a collapsing theme ranked first still reads Entry), and
  the three ways the backtest flatters the strategy — hindsight universe,
  settings fitted to the same history, and an assumed perfect investor.

  Rewritten: the methodology modal, the Leaderboard guide, and the Correlation
  guide (which still referenced "25 sector ETFs", the US/EU dividers and the EU
  financial sub-sectors). **Added: a Backtest guide**, which did not exist — the
  tab with the most numbers and the most caveats had no explanation at all.
  Swedish translations updated to match; the two languages were describing
  different strategies.

  Also fixed a readability regression the rewrite caused: `.methodology-body p`
  and `.tab-guide-body p` had zero margin, which was fine when sections were a
  single paragraph and produced a wall of text once they were not.

  `tests/test_methodology.py` now pins *topics and factual anchors* rather than
  exact headings, so prose can be rewritten without breaking it, and asserts the
  stated universe size matches `config/themes.yaml`. Assertions run on
  tag-stripped, whitespace-collapsed text so they survive re-wrapping.

- **Long preset retuned to 2M / top_n 4 / buffer 7** — the only preset the
  widened sweep grid showed a strictly better cell for. Better on every axis:

  | | before (2M/5/5) | after (2M/4/7) |
  |---|---|---|
  | CAGR | 14.2% | **15.0%** |
  | Sharpe | 0.76 | **0.78** |
  | max drawdown | −36.5% | **−35.8%** |
  | trades/year | 12.5 | **7.8** |
  | median hold | 181 d | 183 d |

  Short and Medium were deliberately left alone — their alternatives were inside
  the noise of a single history, and Medium's "better" cell was worse
  risk-adjusted (Sharpe 0.76 vs 0.84).

  **Side effect worth having: the presets now tag rows distinctly.** Medium and
  Long previously shared a band (both top_n=5, buffer=5), so switching between
  them changed the backtest curve but not a single Entry/Exit badge — flagged as
  a known wrinkle when presets shipped. Long holding 4 names with a wider band
  separates them: entry ≤3/≤5/≤4 and exit >8/>10/>11 across short/medium/long.
  `test_medium_and_long_share_a_band` was written to fail loudly if this ever
  changed; it did, and is replaced by `test_every_preset_has_a_distinct_band`.

- **Horizon sweep grid widened to bracket the shipped presets** — the sweep
  explored `BUFFERS = [0,1,2,3]` while the presets, retuned by the 2026-08-08
  audit, use **buffer 5**. Re-running it would have printed a return/churn
  frontier that excluded the configuration actually in use, and pointed at cells
  the audit had already superseded. Grid now runs 0-8, and the table carries a
  `band` column — `(top_n + buffer) / universe_size` — because that fraction, not
  the raw buffer, is the number that transfers when the universe changes size.

  With the full grid, none of the three shipped presets is on the frontier.
  **Deliberately not retuned again**, because the margins are inside the noise of
  a single market history and the presets were already retuned once this week:

  | preset | shipped | best alternative | note |
  |---|---|---|---|
  | Short | W/3/5 — 18.1%, Sharpe 0.84, 33.6/yr | W/3/6 — 18.2%, 0.84, 28.3/yr | real but small |
  | Medium | M/5/5 — 15.5%, 0.84, 21.3/yr | 2W/3/7 — 15.8%, 0.76, 17.7/yr | worse Sharpe — not a win |
  | Long | 2M/5/5 — 14.2%, 0.76, 12.5/yr | 2M/4/7 — 15.0%, 0.78, 7.8/yr | better on all three |

  Only Long has a clearly better cell. Chasing the frontier of the same single
  history is how the presets get overfit to 2008-2026; prefer the broad plateau,
  which is what buffer 5-6 at band ~50% already is.

- **Niche diversifiers (SIL, OIH) tested and rejected — low correlation is not
  useful diversification** — a negative result, recorded so it is not retried.

  The question was whether the universe could get its diversification from more
  *niche* themes rather than from the sector-ish ETFs added on 2026-08-05
  (Insurance, Healthcare Providers, Food & Beverage et al., which are industry
  slices wearing theme labels). Screening 20 niche thematic candidates found
  only two that are both genuinely niche and genuinely low-correlation: Silver
  Miners (SIL, rho 0.38) and Oil & Gas Services (OIH, 0.43). Most niche themes
  sit at 0.50-0.70 against the growth block, because they *are* the growth
  block — Cloud 0.64, FinTech 0.65, Autonomous & EV 0.70.

  Adding both was tested end to end, with the buffer bumped 5 -> 6 to hold the
  band at ~50% of the widened 22-name universe. **It made the strategy worse at
  every buffer level**, on the same track window:

  | universe | best cell | CAGR | Sharpe | maxDD |
  |---|---|---:|---:|---:|
  | 20 themes | buffer 5 | **15.5%** | **0.84** | **-38.3%** |
  | 22 themes | buffer 6 | 13.7% | 0.72 | -42.1% |

  Meanwhile the diversification gain was negligible: mean rho 0.376 -> 0.373,
  effective bets 9.4 -> 9.6.

  **The lesson: a low-correlation name is only a diversifier if it is not
  reliably worse.** SIL and OIH are volatile and, over this history, poor
  performers that momentum periodically selects and is punished for. They lower
  pairwise correlation while diluting return — the correlation screen used to
  build the universe on 2026-08-05 cannot see that, because it measures
  co-movement and says nothing about level.

  Any future universe change should be judged on the **backtest**, not on
  correlation alone; and universe and buffer must be varied **one at a time**,
  since the band is measured in absolute ranks and moves with universe size.

- **Theme redundancy audit — and the buffer bug it uncovered** — the audit's own
  premise turned out to be wrong, and the real finding was elsewhere.

  **What the audit disproved.** Clustering (correlation distance, average
  linkage) says the structure is not "four AI names" but **12 of 20 themes in
  one growth block** at within-rho 0.53. Drop-one analysis confirms the growth
  names are the ones adding correlation and the seven 2026-08-05 diversifiers
  are the ones removing it. Effective number of bets: **9.4 of 20**, one factor
  explaining 43% of variance.

  But the feared failure mode does not occur. Over 221 rebalances the strategy
  held **2.43 of 5 from the growth block on average against 3.00 expected at
  random** — less concentrated than chance, with all-five-from-growth in only
  3.2% of rebalances. A cluster cap was tested at 4/3/2 and does essentially
  nothing: **max drawdown is identical (-42.8%) at every cap**, which is the one
  thing it would be added for. Pruning the most concentrating themes also lost
  return. **Neither pruning nor capping is worth doing.**

  **What it actually found: the hysteresis band is measured in absolute ranks,
  so expanding the universe silently tightened it.** 13 themes at exit_rank 8 is
  62% of the universe; 20 themes at exit_rank 8 is 40%. The 2026-08-05 expansion
  therefore tripled churn without anyone intending it — on a common window
  (2010-08 onward, both universes alive) the 20-theme universe traded 39.5
  times/yr against the 13-theme universe's 13.8.

  Retuning `buffer` 3 → 5 (band ≈ 50% of universe) improves **every preset on
  every axis** — return, Sharpe, drawdown, churn and holding period:

  | preset | before | after |
  |---|---|---|
  | Short | 15.2%, 0.71, -45.4%, 66/yr, 21d | 18.1%, 0.84, -39.3%, 34/yr, 42d |
  | Medium | 13.7%, 0.77, -42.8%, 35/yr, 62d | 15.5%, 0.84, -38.3%, 21/yr, 91d |
  | Long | 13.3%, 0.71, -39.0%, 20/yr, 119d | 14.2%, 0.76, -36.5%, 12/yr, 181d |

  One buffer across all three presets rather than three separately fitted
  numbers, which is less overfit and states the actual rule: hold band ≈ half
  the universe. **The band does not scale itself — revisit it if the universe
  size changes again**, noted in `config/weights.yaml`.

  **A comparison trap worth recording.** The 13-theme universe first appeared to
  beat the 20 on every axis (17.4% vs 13.7% CAGR, -30.1% vs -42.8% drawdown).
  That was invalid: its track starts 2010-07-30 versus 2008-03-31, because most
  of the original 13 ETFs did not exist in 2008 — it simply missed the GFC. On a
  common window the drawdown ordering **reverses** (-25.0% for the 20 vs -30.1%
  for the 13). Always check track windows before comparing universes.

- **Horizon presets live — Short / Medium / Long** — phase 2, completing the
  rebalance-horizon work. `config/weights.yaml` gains a `horizons:` block read
  through the new `src/horizons.py`, so the backtest, the server-rendered badges
  and the client-side re-derivation share one definition instead of drifting.

  **The Entry/Exit badge is now a position band, not a momentum reading.** Entry
  at `rank <= top_n`, Exit at `rank > top_n + buffer`, silence in between —
  the same rule `strategy.simulate` validates, so the dashboard and the backtest
  finally describe one strategy. The old rule keyed off trajectory + change
  score and recomputed every scan, which is why badges churned daily no matter
  what cadence was validated. The Trend column keeps the trajectory reading.

  Switching preset re-derives badges **client-side** via the existing
  `rescore.js` path (top_n/buffer are pure rank comparisons against `data-rank`),
  persisted in `localStorage`. Cadence can't be re-simulated in the browser, so
  it selects one of three precomputed curves — `backtest.py` now replays all
  three presets into `backtests/summary.json`, keyed by preset.

  **Two real bugs found while building it.** `_compute_setup`'s callers in
  `src/alerts.py` and `dashboard/badges.py` build row dicts without a `rank`
  key, so the band rule would have returned None forever and **alerts would have
  silently stopped**. And `detect_badge_events` reported band *membership*, not
  transitions — under the band rule every held name reads "entry" on every scan,
  so it would have emailed the same positions daily, the exact churn this work
  exists to remove. Alerts now fire only on band crossings.

  Alerts stay on the default preset; per-user horizon would need a prefs column
  and per-user crossing evaluation (see the queued follow-up).

  Copy states plainly that these are precomputed operating points from one sweep
  over one market history, and every preset shows its trades/year beside its
  return so it can't be picked on CAGR alone.

- **Rebalance cadence + hysteresis buffer in the backtest engine** — phase 1 of
  the horizon work. `replay.rebalance_dates(index, freq)` generalises the
  month-end-only calendar to W/2W/M/2M/Q; `strategy.simulate(..., buffer=N)`
  replaces the hard `ranked[:top_n]` slice with a hysteresis band (hold while
  `rank <= top_n + buffer`, fill free slots from the best unheld). New
  `scripts/horizon_sweep.py` sweeps cadence x top_n x buffer, scoring **once per
  cadence** and reusing it across the grid (top_n/buffer don't affect scores, so
  per-cell scoring would be ~12x slower for identical numbers).

  Churn is now reported in human terms — `trades_per_year`, `median_holding_days`
  — alongside `avg_turnover`. Positions still open at the end are treated as
  censored and excluded from the median, which would otherwise be biased toward
  the sample length.

  **Found and fixed a real bug while sweeping:** `metrics.cagr`, `sharpe` and
  `annualized_vol` hardcode `periods_per_year=12`. That was correct while
  month-end was the only calendar, but the moment cadence became a parameter it
  annualised a quarterly track as monthly — the first sweep reported 32-40% CAGR
  for quarterly cells against 11-13% for monthly, and would have recommended
  quarterly on a threefold arithmetic error. New `metrics.periods_per_year()`
  measures cadence from the actual calendar; engine and sweep both pass it.

  Regression gate: old vs new code, same day, same cache — **identical holdings
  across all 221 rebalance dates**, worst metric delta 5e-6 (the known
  price-fetch noise floor). Defaults (`M`, `buffer=0`) are inert.

  **Headline result: the current live default is dominated.** `M, top_n=3,
  buffer=0` gives 11.5% CAGR at 46.5 trades/yr; `2M, top_n=5, buffer=3` gives
  13.3% at 19.7 trades/yr — better return *and* 58% fewer trades. Holds at 10 bps
  costs, where the low-churn cells drag 0.2-0.3pp against 0.8-1.2pp for weekly.

- **Leaderboard, backtest and validation ungrouped for a single cohort** — with
  themes the only cohort, every per-cohort grouping affordance was a control that
  could not do anything. Removed the leaderboard's Region column (9 columns now,
  sort indices renumbered) and its cohort header rows, the cohort filter-chip
  group, the Region columns on the validation and sentiment tables, and the
  Track column on the backtest metrics table. The validation "All" aggregate is
  now skipped at one cohort, where it repeated that cohort's own rows verbatim
  under a second label. `grouped_rows` is gone from the build context; the
  template renders the flat `leaderboard_rows`.

  **Fixed a real bug found while doing it: the backtest equity curve had not
  rendered at all since the sector cohort was retired.** `renderBacktest()`
  iterated a hardcoded `['US', 'EU']` looking up `backtest-chart-US`/`-EU`
  container ids, while `activeCohort` was `THEME` — so it matched nothing and
  silently drew no chart. The PR-C check confirmed `BACKTEST_DATA` had the THEME
  key but never confirmed a container existed to draw into. Now one
  `#backtest-chart` container renders the active cohort's track.

  Also removed the two legacy `[{region:"US"},{region:"EU"}]` fallback lists in
  `auth.js` and `scan-history.js`. Those were live hazards rather than dead
  code: both files read sources with no region filter (`v_recent_scores`, and
  historical scans), so if `window.COHORTS` were ever missing the fallback would
  have replayed retired sector rows onto the leaderboard for signed-in users.
  They now render nothing rather than guessing. `auth.js` also drops the region
  cell so its signed-in rows match the static build's column set.

  Rotation event-study plumbing deleted (`_build_rotation_figures`, the
  `rotation_json`/`has_rotations` context, `ROTATION_DATA`, the renderer, and
  `write_results(rotations=...)`) — `config/rotations.yaml` went with the sector
  cohort, so it had been permanently empty. Plus dead `.tag-region` /
  `.region-header-row` CSS and five orphaned i18n keys; `cohort_label` is kept
  because the cohort selector markup is deliberately retained for a future
  second cohort.

  `rescore.js` keeps its per-region ranking pools: that grouping is the
  cross-sectional invariant (ranks are computed *within* a cohort, never
  across), it derives its groups from the data rather than a hardcoded list, and
  it is not presentation.

- **Sector cohort retired — themes are the only cohort** — completes Sector
  Momentum 2.0. `scan.py` now runs the theme pipeline as its primary (and
  fatal-on-failure) track rather than bolting `_run_themes_track` on as a
  non-fatal extra; FinBERT sentiment moved to the theme GDELT path.
  `src/cohorts.py` yields one cohort, and `src.state.SECTOR_REGIONS` became
  `DEFAULT_REGIONS = ("THEME",)`.

  **The historical US/EU rows were deliberately kept** (41 scans, 451 US + 502 EU
  in `scores`). Retiring the cohort removed the *writer*, not the rows, which is
  why the readers keep an explicit region filter rather than selecting
  everything — an unfiltered read would resurrect dead sectors into the
  leaderboard, charts and movers. The five starred sector positions are left in
  place, inert.

  Deleted: `src/data/constituents.py`, `src/signals/breadth.py`,
  `src/backtest/rotations.py`, `src/sector_map.py`, `run_track`/`run_all`/
  `_track_instruments`, `replay.score_as_of`, `pipeline.build_signals_rows`,
  `report.build_swedish_overlay`, `news_sentiment.fetch_news_headlines`/
  `apply_polarity_to_keys`/`build_news_signal_rows`, `config/sector_etfs.yaml`,
  `config/rotations.yaml`, `config/sector_map.yaml`, `config/swedish_tickers.csv`,
  and the three `scripts/*_research.py` sector sweeps. `config/universe.yaml`
  keeps only `price_lookback_days`.

  The **sentiment page was ported** rather than deleted — theme FinBERT scores
  have been computed and stored since July but never displayed there.

  Deviation from the spec, deliberate: `breadth_above_50dma` stays in
  `SIGNAL_COLUMNS` as a permanently-NaN column instead of being removed. Dropping
  it would change `SIGNAL_COLUMNS`, `weights.yaml` and the comparability of
  stored history; themes have always carried it as NaN, so keeping it is the
  zero-change option. Only its sector-only *producer* was deleted.

  Verified: no `US|`/`EU|` key appears anywhere in `docs/`; leaderboard renders
  the theme cohort only; correlation heatmap is 20×20 (was 45×45); page weight
  1129 KB → 456 KB; historical sector rows confirmed still present in the DB.
  Spec: `sector_momentum-notes/specs/2026-08-05-retire-sector-cohort-design.md`
  (PR C of 3).

- **Theme backtest wired into the shared results contract** — `run_theme_track`
  had been computing a full theme track on every backtest run since it was built,
  writing it to `backtests_themes/summary.json` under a *different shape*
  (`{"track": …}` rather than `{"tracks": {region: …}}`), where nothing read it —
  and `backtests_themes/` was never even committed, so it never reached the
  deployed site. The track already returns byte-identical structure to
  `run_track` (region, benchmark, top_n, start, end, metrics, equity_curve,
  holdings), so the fix was to put it in the same dict: `tracks["THEME"] =
  run_theme_track(...)` at the call site in `backtest.py`. `_build_backtest_context`
  keys figures by region and the template already reads `BACKTEST_DATA[rg]`, so no
  dashboard change was needed. Deleted `write_theme_results`. Merging at the call
  site rather than inside `run_all` keeps the sector-universe function ignorant of
  themes, so after the sector retirement it collapses to `{"THEME": …}` unchanged.
  Per-track `top_n` (3 for themes vs 5 for sectors) survives because each track
  carries its own. Spec:
  `sector_momentum-notes/specs/2026-08-05-retire-sector-cohort-design.md` (PR B
  of 3). *The committed `backtests/` artifact was deliberately not regenerated —
  see the queued item above.*

- **Theme universe expanded to 20 — correlation diversifiers** — the 13-theme
  cohort averaged 0.52 pairwise correlation, three times the 0.17 of the 25
  sectors it is due to replace, with no defensive member and four expressions of
  the same AI trade at 0.72–0.88. Since momentum rotation is relative, "top 3 of
  13" was selecting between correlated versions of one factor. Screened 28 liquid
  US-listed thematic/industry ETFs by their effect on cohort mean correlation and
  added the seven best: Insurance (IAK), Healthcare Providers (IHF), Energy
  Producers (IXC), Gold & Precious Metals Miners (GDX), Shipping (BOAT), Food &
  Beverage (PBJ), Medical Devices (IHI). Cohort mean falls 0.519 → 0.375.
  Config-only — `src/cohorts.py` already derives the cohort from YAML. Dropped
  GLD (commodity, redundant with GDX) and FCG (0.91 with energy) from the greedy
  output; used IXC rather than XLE because XLE is already the US Energy sector
  instrument and a cross-cohort duplicate ticker makes the correlation heatmap
  fail silently. New `tests/test_themes_config.py` guards that and four other
  config invariants against the shipped file. Spec:
  `sector_momentum-notes/specs/2026-08-05-retire-sector-cohort-design.md` (PR A
  of 3). *Note: the 7 new themes only appear on the dashboard after the next
  scan scores them, and every theme's z-scored composite steps discontinuously
  at that scan because the cohort grew from 13 to 20.*

- **Cohort unification PR 5 — one page for every cohort** — `themes.html.j2` is
  deleted and the main page renders all three cohorts (US 11, EU 14, THEME 13).
  Themes inherit the twelve features that were sector-only: filter chips (plus a
  new cohort filter), sortable columns, the sentiment column (theme sentiment has
  been computed and stored since July but never displayed), scan-history
  browsing, the digest banner, per-scan reports, the validation panel,
  correlation and badge scorecard. The correlation heatmap now spans all three
  cohorts in one combined 38×38 matrix (unlike RRG, correlation has no
  per-cohort benchmark to conflict), guarded against a ticker configured in two
  cohorts — none exist today, but nothing previously enforced that. The other
  chart tabs (RRG, Drill-down, Movers, History, Backtest) render one cohort at a
  time via a selector, because `rs_ratio` is measured against each cohort's own
  benchmark and combining them would put ACWI-relative and RSP-relative values
  on one axis. Also fixed two latent bugs where a hardcoded `["US","EU"]` region
  pair with a silent fallback would have misfiled THEME rows into the US group:
  `index.html.j2`'s `sortTable()`/`sortVisibleByRank()`, and
  `scan-history.js`'s past-scan browser. Sector rendering (leaderboard rows,
  per-scan reports, the Atom feed) verified byte-identical to pre-merge output.
  Completes the cohort unification (PRs 1–5). Spec:
  `/Users/jonasbarte/AI Projects/sector_momentum-notes/specs/2026-08-01-cohort-unification-design.md`.
  *(2026-08-04)*

- **Cohort unification PR 3 — legacy theme schema retired** — `save_theme_scan`
  no longer dual-writes; the `theme_scores`/`theme_signals`/
  `theme_sentiment_signals` tables are gone from `_DDL_STATEMENTS`,
  `_SCAN_CHILD_TABLES` and `src/backup.py`, and `scripts/theme_tables_drop.sql`
  removes them from the database (post-merge step). The shared
  `scores`/`signals`/`sentiment_signals` tables are now the single source of
  truth for both cohorts. Backups predating the drop stay restorable because
  `read_backup` only iterates the (now four-table) `_COLUMNS` map, so legacy
  theme_*.csv members in an old archive are ignored before `load_tables` ever
  sees them; `load_tables`'s `_table_exists` skip is defence-in-depth, not the
  mechanism doing the work. Spec:
  `/Users/jonasbarte/AI Projects/sector_momentum-notes/specs/2026-08-01-cohort-unification-design.md`.
  *(2026-08-03)*

- **Cohort unification PR 4 — cohort-generic seams** — added `src/cohorts.py`,
  turning `config/universe.yaml` (and optionally `config/themes.yaml`) into a
  list of `Cohort` records (region, label, benchmark, instrument map). The
  hardcoded `("US", "EU")` loops in `dashboard/validation.py`,
  `dashboard/badges.py`, `dashboard/correlation.py` and `src/report.py` now
  iterate that list, and the correlation heatmap's single hardcoded US/EU
  divider generalised to one line per cohort boundary. Pure refactor — every
  consumer still receives sector cohorts only, verified by a byte-identical
  dashboard build. `src/data/news_sentiment.py` deliberately stays sector-only:
  themes have an independent GDELT/FinBERT path, and routing them through both
  would double-write theme sentiment. Spec:
  `/Users/jonasbarte/AI Projects/sector_momentum-notes/specs/2026-08-01-cohort-unification-design.md`.
  *(2026-08-03)*

- **Cohort unification PR 2 — readers switched to the shared tables** — the
  theme readers in `src/state.py` now read `scores`/`signals` filtered to
  `region='THEME'` instead of the legacy `theme_*` tables, with output shape
  unchanged (`get_theme_signals_for_latest_scan` aliases `gics_sector AS theme`,
  which `dashboard/rows.py` filters on). Verified by diffing each reader's
  output against a pre-change production baseline and by a byte-identical
  dashboard build. Also deleted `get_theme_scores_for_latest_scan`, which had
  zero callers. The `theme_*` tables are still written — the dual-write and the
  tables themselves go in PR 3. Spec:
  `/Users/jonasbarte/AI Projects/sector_momentum-notes/specs/2026-08-01-cohort-unification-design.md`.
  *(2026-08-02)*

- **CI Postgres test database** — `.github/workflows/test.yml` now runs a
  `postgres:17` service container (matching production's 17.6), so the 14
  DB-backed tests gated on `TEST_DATABASE_URL` actually execute instead of
  skipping. They had **never run anywhere** — not locally, not in CI — which
  left the migration-idempotency, same-day-replacement and region-scoping
  guards decorative. Non-obvious detail, documented in the workflow: the safety
  guard (`_same_database`) fails safe on an *empty* `DATABASE_URL`, so setting
  only `TEST_DATABASE_URL` silently skips everything; both vars point at the
  throwaway container at different database names. Running them immediately
  found two stale tests that saved several scans with `datetime.now()` and were
  silently collapsed into one by same-day replacement. *(2026-08-02)*

- **Cohort unification PR 1 — shared-table groundwork** — sector readers are now
  region-scoped (`SECTOR_REGIONS`, `regions=` parameter on six readers in
  `src/state.py`), and `save_theme_scan` dual-writes theme rows into
  `scores`/`signals`/`sentiment_signals` with `region='THEME'` alongside the
  legacy `theme_*` tables. Adds `scripts/theme_cohort_migration.sql` to backfill
  the 22 historical theme scans. No user-visible change; readers still use
  `theme_*` until PR 2. Groundwork for retiring the redundant theme schema and
  giving themes the twelve sector-only dashboard features. Spec:
  `/Users/jonasbarte/AI Projects/sector_momentum-notes/specs/2026-08-01-cohort-unification-design.md`.
  *(2026-08-01)*

- **Validation panel provisional mode** — the "Do the rankings predict returns?"
  panel no longer colours hit-rate/mean/median cells green or red when the scan
  history is too short to support a conclusion. Gated on calendar span (not scan
  count) via a new `CONCLUSIVE_SPAN_DAYS = 365` threshold in
  `dashboard/validation.py`; below it, coloring is suppressed and a caveat states
  the actual span, the first-scan date, and that forward-return windows overlap
  too heavily to be independent (observed 2026-08-01: 38 scans spanning only 37
  days, yielding t-statistics that looked significant but weren't). The sibling
  holding-period panel is unaffected. *(2026-08-01)*

- **Personalized alerts (position tracking phase 2)** — each signed-in user gets
  their own ntfy topic (`public.alert_prefs`, RLS owner-scoped, unique topic) and
  receives Exit signals only for sectors/themes they hold, plus Entry signals
  across the whole universe. New pure `src/personal_alerts.py` composes per-user
  payloads (region and item_type discriminate, so a US holding never matches the
  same-named EU sector); `src/alerts.py` fans them out with the existing
  `post_ntfy` — fail-open and isolated per user, so one bad topic can't block the
  rest, and topics are never logged. The shared `NTFY_TOPIC` broadcast is
  unchanged and still carries CI failure alerts; personal alerts fire even when it
  is unset. Topic is generated client-side (`crypto.getRandomValues`) and managed
  from an Alerts panel in the footer (enable, copy, pause, regenerate) with an
  explicit "anyone with this topic can read your alerts" warning. New
  `scripts/alert_prefs_migration.sql` (manual post-merge run; the scan degrades to
  broadcast-only until it is applied). *(2026-07-31)*

- **Leaderboard filtering** — chip bar above the Sectors leaderboard filtering by
  setup (Entry/Exit), trend (Rising/Flat/Falling), and thresholds (Composite > 0,
  Top 5, Positive change). OR within the setup and trend facets, independent ANDs
  for the thresholds, AND across groups. Pure client-side visibility toggling over
  five new row `data-*` attributes; composes with the existing column sort, hides
  empty region headers, collapses filtered-out breakdown rows, and shows a
  "Showing X of N" count. Works signed in too — `renderLatestRows` emits the same
  attributes, with setup/trend taken from the client-side meta `rescore.js`
  already computes; filters are re-applied after the live upgrade. Hidden only in
  the past-scan view, whose rebuilt rows lack the attributes (restored, with
  prior filter state re-applied, on "Back to latest"). No persistence (resets on
  reload). *(2026-07-31)*

- **Risk-adjusted momentum (signal research)** — added three info-only signals
  (`rar_3m`, `rar_6m` = return / annualized realized vol over the matching window;
  `calmar_6m` = return_6m / |max_dd_1y|) plus `compute_realized_vol`, and optional
  `level_signals`/`change_signals` overrides threaded through
  `score_all`/`score_as_of`/`run_track` so signal sets can be A/B'd in the backtest
  without touching globals. New `scripts/riskadj_research.py` compares baseline
  against additive and substitutive variants per region, with per-era consistency
  and a correlation redundancy check.
  **Outcome: PARK** — no variant beat baseline in either region (US 10.94% CAGR /
  0.82 Sharpe vs best variant 10.88 / 0.82 with a deeper drawdown; EU 8.51 / 0.62
  vs best variant 8.43 / 0.61), and the scattered wins were confined to a single
  era. Mechanism is clear: each risk-adjusted signal is ~0.96 correlated with the
  raw return it is built from, so cross-sectionally it barely reorders sectors —
  which is also why the *additive* variant was the worst in both regions. Live
  scoring and ranking unchanged (new signals are not in `_LEVEL_SIGNALS`/
  `_CHANGE_SIGNALS`; `config/weights.yaml` untouched). Full findings in the notes
  repo (`research/2026-07-26-risk-adjusted-momentum.md`). *(2026-07-26)*

- **Walk-forward weight validation (research)** — validated the assumed 0.50/0.50
  level/change split. New pure `src/backtest/walkforward.py` (trailing-window scheme
  selection + stitching, with no-look-ahead guard tests confirmed to fail against
  both a wholly-forward window and a one-month boundary shift before being
  confirmed against the correct trailing-window slice) and
  `scripts/walkforward_weights.py`, which grades 11 fixed splits plus the regime
  spike's V3 per region, then builds an out-of-sample walk-forward track by
  re-selecting on trailing Sharpe (36/60/120-month windows, 12-month cadence).
  **Outcome: PARK — walk-forward selection never beats fixed 0.50/0.50 in both
  regions (US Sharpe 0.82 incumbent vs 0.71/0.80/0.83 at 36/60/120m; EU 0.62
  incumbent vs 0.57/0.54/0.61, worse at every window), and the grid is a broad
  plateau once level weight ≥~0.3-0.4 with 50/50 already inside it.** Live
  scoring untouched (`config/weights.yaml` still 50/50). Full findings in the notes
  repo (`research/2026-07-23-walk-forward-weight-validation.md`). *(2026-07-26)*

- **Sentiment chart empty-state** — when the rendered scan has no news
  sentiment for any sector (e.g. a lagged scan predating the FinBERT pivot, or
  a GDELT outage), the Data ⇄ Sentiment scatter used to render as a confusing
  flat line of hollow points at 0. It now shows an explicit "No news sentiment
  for this snapshot" panel (EN/SV) instead. New `sentiment_available` flag on
  the sentiment page context (`dashboard/sentiment.py`, true when the latest
  scan has ≥1 real sentiment value); template branches on it. No pipeline
  change — sentiment itself works; this is display-only.
- **Position tracking (phase 1)** — signed-in users toggle a per-row star to
  flag sectors/themes they hold (boolean; presence of a `public.positions` row).
  Held rows highlighted; held + Exit-flagged rows get a ⚠ warn cue. Browser-side
  under RLS (`positions_owner`), fail-open. New `scripts/positions_migration.sql`
  (manual post-merge run). Also scoped `auth.js`'s live upgrade to
  `#leaderboard-table` (was clobbering the themes table on the themes page).
- **Signed-in row expansion fix** — the client-side live leaderboard upgrade
  (`auth.js` `renderLatestRows`) wiped the tbody, which discarded the static
  drill-down panels and rebuilt rows without `data-sector-id`, so signed-in
  users could no longer expand rows. Now the rebuild snapshots the
  `.breakdown-row` panels, sets `data-sector-id` on each rebuilt row
  (`region-gics` with spaces → underscores), and re-appends each panel under its
  row. Drill-down content still reflects the build's scan (a minor known
  staleness vs the live composite).
- **docs/data.json export** — the build now emits `docs/data.json` alongside the
  HTML: latest public scan with per-sector and per-theme raw scores, rank,
  rank-delta, trajectory, and setup badge, plus `schema_version`/`generated_at`/
  `scan_id`/`scan_date`/`lagged` metadata. Mirrors the baked (lagged-for-guests)
  view; fail-open so a JSON error never breaks the build. `dashboard/data_export.py`
  builds the payload; no scan/DDL/template changes. *(2026-07-23)*
- **Max-drawdown (1y) display** — trailing 1-year max drawdown added as an
  info-only signal (`max_dd_1y`, `compute_max_drawdown`), computed for every
  sector and theme in the pipeline and shown on the breakdown panel's "Not scored"
  line. Not part of scoring; no DDL or client-render changes. (Risk-adjusted
  momentum remains queued as a separate research spike.) *(2026-07-23)*
- **Regime-conditional weighting (research)** — added a backtest research harness
  (`scripts/regime_research.py`) comparing the fixed 50/50 level/change split against
  regime-conditional schemes (SPY vs 200-DMA), via additive weight overrides in
  `score_all`/`score_as_of` and a `weights_fn` hook on `run_track` (live scan
  unchanged, `config/weights.yaml` still 50/50). **Outcome: parked** — no scheme
  meaningfully improved risk-adjusted return in both US and EU; the "favour change
  in risk-off" hypothesis slightly hurt the US, and the only non-losing scheme (V3,
  favour level in uptrends) was neutral in the US and within-noise better in the EU
  on ~30 regime switches. Full findings in the notes repo
  (`research/2026-07-22-regime-conditional-weighting.md`); a walk-forward retest of
  V3 is the natural follow-up (separate queued item). *(2026-07-22)*
- **Methodology documentation** — a footer "Methodology" link on every page opens
  an accessible modal (`_methodology.html.j2`) explaining the scanner end-to-end:
  universe, data sources, Level/Change signals, per-region z-scoring + 50/50
  composite, sentiment (info-only), trajectory/setup badges, backtest, and research
  basis. English only, static, no new data/DB. *(2026-07-22)*
- **scan.py run() refactor** — extracted FinBERT sentiment, persist, themes
  track, dashboard build, and alerts into module-level helpers; `run()` is now a
  readable orchestrator with a clean 1..17 step sequence (was a ~355-line
  function with drifting step numbers). Behavior-preserving — scan smoke,
  workflow, and health tests pass unchanged. Completes the ops hardening sweep
  (backup restore drill shipped the same day). *(2026-07-22)*
- **Backup restore drill** — new gated integration test
  (`tests/test_backup_drill.py`) round-trips a seeded fixture through
  `dump_tables` → `write_backup` → zip → `read_backup` → `load_tables(force=True)`
  → re-dump and asserts row-for-row equality across all seven tables. Exercises
  the real-DB restore paths (FK-safe deletes, NULL handling, sequence reset)
  that mocked unit tests never touched. Gated on `TEST_DATABASE_URL`; skips
  safely without a disposable DB. Part of the ops hardening sweep (scan.py
  cleanup shipped the same day). *(2026-07-22)*
- **Price-cache adjustment consistency — retired (premise moot)** — the queued
  item assumed the parquet cache *appends* fresh rows onto old ones, letting
  auto_adjust re-adjustments accumulate inconsistently around distributions.
  Verified this is false: `fetch_prices` (`src/data/prices.py`) has no
  append/concat path — a cache miss re-fetches the entire `start..end` window
  and **overwrites** the whole parquet file, so every served series is a single
  atomic, self-consistent auto_adjust snapshot. The weekend-aware freshness
  change (2026-07-22) makes refetches ~daily, so a served snapshot's adjustment
  epoch is at most ~1 trading day stale and self-heals on the next refetch. No
  code change needed. *(2026-07-22)*
- **Weekend-aware price-cache freshness** — replaced the flat 4-day tolerance
  in `_cache_is_fresh` with a weekday walk-back heuristic (`_expected_latest_close`)
  + 1-day grace. Prices now refresh daily on normal trading days; Friday's close
  bridges to Monday. No new dependencies. *(2026-07-22)*
- **FinBERT sentiment for themes** — keyword-based GDELT queries per theme
  scored with FinBERT, z-scored within theme cohort, stored in
  `theme_sentiment_signals` + `theme_scores.sentiment_score`.
  `themes.yaml` restructured to `{ticker, gdelt_keywords}` per theme.
  Informational only (`blend_sentiment=False`). *(2026-07-22)*
- **Content gating hardened beyond leaderboard** — all baked data (SCAN_HISTORY
  blob, scan index, scan reports, charts, RRG, feed) now capped at the lagged
  scan boundary when auth is configured. Previously only the leaderboard table
  was lagged; guests could reach latest scores via the History tab, figures, or
  feed. Restructured `dashboard/build.py` to compute auth + lag before building
  any downstream artefact. *(2026-07-21)*
- **Content gating (lagged data for guests)** — landing modal (sign in / continue
  as guest) + persistent lag-notice banner on the Sectors page. The baked
  leaderboard now renders the newest scan ≥7 days old when auth is configured
  (`dashboard/gating.py`, `apply_leaderboard_lag`); authed users upgrade the
  leaderboard to the latest scan client-side via the RLS-protected
  `v_latest_scores` view (`scripts/content_gating_migration.sql`, run post-merge).
  Other tabs keep full history. Falls back to latest-everywhere when auth is
  disabled. *(2026-07-21)*
- **Rolling correlation heatmap** — new Correlation tab on the sectors page
  showing a 25×25 Plotly heatmap of 60-trading-day rolling return correlations
  across all sector ETFs. Rows/columns ordered by region then rank, top-5 per
  region in bold. Build-time computation from cached prices, info-only.
  *(2026-07-20.)*
- **Data-health panel** — collapsible footer on the sectors page showing
  per-source price fetch stats, sector coverage, FinBERT/GDELT stats, and
  scan duration with green/amber/red badges. Health metadata persisted as
  nullable columns on the `scans` table. *(2026-07-20.)*
- **Public-repo privacy audit** — decided to keep `sector_momentum` public
  (required for free-tier GitHub Pages hosting; going private would take the
  live dashboard down) and instead split `design/specs/` and `design/plans/`
  (37 + 32 files) into a new private companion repo, `jbarte/sector_momentum-notes`.
  `design/` is removed from this repo (git history still has it — no rewrite,
  same trade-off as `docs/`). `CLAUDE.md` and `ARCHITECTURE.md` updated to point
  future spec/plan output and existing doc references at the new repo. Added a
  hard constraint to the Position tracking item: positions must live behind RLS,
  fetched client-side, never in the static build. *(2026-07-20)*

- **Deploy Pages via artifact** — `scan.yml` and `build-docs.yml` now deploy
  `docs/` directly via `actions/upload-pages-artifact` + `actions/deploy-pages`
  instead of committing it. `docs/` is gitignored; the Pages source was
  flipped from `legacy` (branch `main:/docs`) to `workflow` and a live deploy
  verified (leaderboard, themes, sentiment, a report, `feed.xml`, `.nojekyll`
  all serving correctly). Eliminates the recurring `docs/` merge-conflict
  class and the ~1&nbsp;MB/day git-history bloat. Existing `docs/` blobs
  remain in history (untracking, not a rewrite). *(2026-07-20)*

- **Signal correlation audit — drop `above_200dma`** — one-time correlation
  matrix confirmed `above_50dma`/`above_200dma` collinearity. Removed
  `above_200dma` from `_LEVEL_SIGNALS` (5→4 level signals). Demoted to
  info-only in the dashboard breakdown panel. Risk-adjusted momentum remains
  queued separately. *(2026-07-20)*

- **CI price cache** — added `actions/cache@v4` step to `scan.yml` persisting
  `data/cache/` across runs. Uses `run_id` key with `restore-keys` fallback so
  every run reuses the most recent cache; per-file freshness logic handles
  staleness. Cuts ~545 live ticker fetches to near-zero on warm runs, reducing
  429 risk and runtime. *(2026-07-20)*

- **Restore stooq price source** — replaced broken `pandas-datareader` stooq
  driver with direct CSV endpoint fetch (`requests.get`). Removed
  `pandas-datareader` dependency. Added per-source success/failure stats
  logging with WARNING when a source goes 0-for-N. *(2026-07-20)*

- **Per-region cohort scoring** — live scan now scores US (11 sectors) and EU
  (14 sectors) as independent z-score cohorts, matching the backtest. Leaderboard
  shows two region-grouped tables. Client-side rescore, scan-history, and
  scan-digest are region-aware. Backfill script recomputes historical ranks.
  *(2026-07-20)*

- **Ops quick wins: failure alerting, job timeout, lock script, SQL warnings**
  — `scan.yml` now pings the existing ntfy topic (`if: failure()`, high
  priority, run URL) so silent scan failures like Jul 18–19 can't recur, and
  caps the job at `timeout-minutes: 180`. `scripts/lock.sh` encodes the exact
  `uv pip compile` invocations (Linux platform + `--upgrade`) whose omission
  caused that outage. `src/state.py` reads moved from `pd.read_sql_query` on a
  raw psycopg2 connection to a cursor-based `_read_sql` helper — dashboard
  builds no longer emit a UserWarning per query. Restore drill + scan.py
  step cleanup remain queued. *(2026-07-20)*

- **Retired Google Trends sentiment** — removed the Trends pipeline entirely
  (fetch, day-cache, derived signals, comparative attention, rising queries)
  after it was 429-blocked from CI since ~2026-07-14 and FinBERT (2026-07-17)
  took over `sentiment_score`. Deleted `src/data/trends_symbols.py`,
  `src/data/trends_cache.py`, 11 Trends test files, `config/trends_*.yaml`,
  `scripts/resolve_trends_entities.py`, the `trends:` sections of
  `config/themes.yaml`, and the pytrends dependency (~2,900 lines). Themes lose
  sentiment (were Trends-only); `theme_sentiment_signals` goes dormant.
  Historical `sentiment_signals`/`theme_sentiment_signals` rows and DDL kept;
  `sentiment_signals` keeps receiving the FinBERT news_* rows. Same PR hardened
  the GDELT fetch (inter-query pause 5s→20s, retries 3→4, final-attempt
  give-up now logged) to lift FinBERT sector coverage. Sentiment page is now
  FinBERT-only (no cohort toggle, no Trends columns). *(2026-07-19)*

- **Split EU composite sectors into standalone sectors** — the two untradeable
  equal-weight EU composites replaced by their STOXX sub-sector ETFs as
  first-class sectors: Financials → Banks (EXV1.DE) + Financial Services
  (EXH2.DE) + Insurance (EXH5.DE); Materials → Basic Resources (EXV6.DE) +
  Chemicals (EXV7.DE). EU universe 11 → 14 sectors; composite-building code
  removed from the pipeline. `config/sector_map.yaml` `stoxx_to_gics` became
  live config (`src/sector_map.py`): FinBERT news sentiment and Swedish-ticker
  matching resolve sub-sectors to their GICS parent (identity fallback).
  Research basis (3y daily): Basic Resources↔Chemicals correlation 0.50 with
  37% 6m-momentum sign disagreement; Financials components ~0.70 with ~15pp
  median best-vs-worst momentum spread — the blends were averaging away the
  signal the scanner exists to find. *(2026-07-18)*

- **User authentication (login foundation)** — invite-only magic-link sign-in
  on the static dashboard via Supabase Auth + supabase-js v2 (UMD bundle
  vendored at build time like Plotly, gitignored). Sign in/out control in the
  command-bar meta-cluster (EN+SV); session persisted in localStorage;
  `dashboard/assets/auth.js` + `window.SUPABASE_CONFIG` baked by `build.py`
  only when `SUPABASE_PUBLISHABLE_KEY` is set — fail-open, without the key
  the dashboard is unchanged. Allowlist is server-side: Supabase sign-ups
  disabled + `shouldCreateUser: false`; invitees added via the Supabase
  dashboard. RLS enabled (no policies) on all 7 pipeline tables
  (`scripts/enable_rls.sql`) — anon/authenticated blocked, postgres-role
  pipeline unaffected. Foundation for Position tracking (queued). *(2026-07-18)*

- **FinBERT news sentiment** — signed (positive/negative) news polarity per
  GICS sector using ProsusAI/finbert over GDELT DOC 2.0 API headlines
  (English, 24h window, 11 sector queries via GDELT theme codes). Replaces
  the directionless Google Trends slope as `sentiment_score` in the composite
  scoring path, making the dashboard's blend toggle meaningful. Google Trends
  derived signals stay info-only. Four new info columns on the sentiment page:
  Polarity, Articles, Pos%, Neg%. Non-fatal step 8d in scan.py with
  `--no-finbert` CLI flag; Trends z-score is the fallback if FinBERT fails.
  `src/data/news_sentiment.py` handles GDELT fetch, FinBERT inference, and
  cross-sectional z-scoring. Sectors only — themes stay Trends-only. EN+SV
  i18n. No DDL changes. *(2026-07-17)*

- **Forward-return validation & holding-period stats** — two info-only panels
  in the Backtest tab. For every scan where a sector ranks top-5, computes
  5-day and 1-month excess return vs the region benchmark (RSP / EXSA.DE) and
  aggregates hit rate, mean, and median by region. Separately, extracts
  contiguous top-5 rank streaks and reports median/mean/min/max duration.
  `dashboard/validation.py` handles all computation at build time from
  `all_scores_df` + cached prices; `_validation.html.j2` renders both tables.
  EN+SV i18n. No schema changes, no scoring impact. *(2026-07-17)*

- **Threshold alerts (daily scan notifications)** — post-scan step (Step 15 in
  `scan.py`) computes Entry/Exit setup badges for the latest scan (using rank
  trajectories over the last 5 scans) and sends a ntfy.sh push notification
  when any sector or theme gets an Entry or Exit badge. Covers both US/EU
  sectors and themes. "No events, no noise" — nothing sent if no badges fire.
  `src/alerts.py` handles event detection (reuses `_compute_rank_trajectories`
  and `_compute_setup` from `dashboard/rows.py`), formatting, and delivery
  (ntfy JSON API, stdlib `urllib`, no new dependency). Fail-open: missing
  `NTFY_TOPIC` env var silently skips; `--no-alerts` CLI flag to suppress.
  CI wired via `scan.yml` secret. *(2026-07-17)*

- **Macro regime context bar** — a thin info strip below the dashboard header showing
  SPY vs 200-DMA (above/below + distance %) and VIX band (Calm/Elevated/Stressed).
  Fetched at dashboard build time via the existing price cache, non-fatal if unavailable.
  `dashboard/macro.py` computes the indicators; `_macro_bar.html.j2` renders the strip
  on all three pages. Info-only, no scoring impact. *(2026-07-15)*

- **Entry/Exit badge scorecard** — historical hit-rate table for all 7 badge
  types (Entry, Exit, 5 trajectory states) plus a no-badge baseline. For each
  badge that appeared on a past scan, computes the 5-trading-day forward ETF
  return and aggregates count, hit rate, mean, and median. Displayed in the
  Backtest tab below the equity curves. Computed at `build.py` time from
  `get_scan_history(n_scans=None)` + cached prices; no new DB tables.
  `dashboard/badges.py` holds the logic. EN+SV i18n. Info-only — no scoring
  impact. *(2026-07-16)*
- **Dashboard UX redesign** — compact command bar (scan info + page nav +
  disclaimer + guide + lang toggle), card-shell surfaces on all three pages
  (sectors, themes, sentiment), utility-row pattern for tab actions, footer
  with version/feed/GitHub links. Deleted macro bar (absorbed into command
  bar), guide modal, and several legacy layout patterns. Full CSS variable
  foundation. *(2026-07-16)*
- **Macro regime context bar** — risk-on/risk-off context bar: SPY vs 200-DMA
  (above/below + distance) and VIX band (calm/elevated/stressed) from cached
  daily prices. Displayed in the command bar's macro context section.
  `dashboard/macro.py` builds the context; info-only, no scoring impact.
  *(2026-07-15)*
- **RSS/Atom feed of scan results** — `build.py` now emits `docs/feed.xml`, an Atom
  feed with one entry per scan (last 30). Each entry lists the top-5 sectors per region
  and biggest rank movers. All three HTML pages link to the feed via
  `<link rel="alternate">`. New module `dashboard/feed.py` builds entries from
  `all_scores_df`; template `dashboard/templates/feed.xml.j2` renders the Atom XML.
  No schema changes, no JS. *(2026-07-15)*

- **Theme backtest tab** — the Themes page now has a Backtest tab matching the
  sector page. `score_themes_as_of` (`src/backtest/replay.py`) replays the theme
  scoring pipeline as-of any historical date; `run_theme_track`
  (`src/backtest/engine.py`) runs a monthly top-N rotation strategy against ACWI
  (default top-3, configurable via `--theme-top-n`). `backtest.py` now fetches
  theme tickers alongside sectors and writes theme results to
  `backtests_themes/summary.json` (separate from the sector backtest).
  `_build_theme_backtest_context` (`dashboard/figures.py`) loads the results and
  builds a Plotly equity curve; `themes.html.j2` renders the Backtest tab with
  metrics table + chart, EN+SV i18n, and Guide section. No rotations event-study
  for themes (no curated historical events yet). *(2026-07-15)*
- **Theme sentiment (Google Trends for themes)** — the thematic ETF cohort now
  gets a Trends sentiment dimension, mirroring the sector path. A `trends:`
  section in `config/themes.yaml` maps each theme to a real search phrase
  (uranium, defense stocks, robotics…) with an optional `trends_entities:`
  mid override; `build_theme_symbol_map`/`load_theme_entities`
  (`src/data/trends_symbols.py`) key them as `THEME|<name>` and reuse
  `fetch_symbol_trends`/`score_symbol_sentiment`/`derived_signals`/
  `fetch_comparative_interest`/`fetch_rising_queries` verbatim (pulled
  worldwide — `THEME: [""]` in `config/trends_geo.yaml`). `scan.py`'s themes
  block fetches sentiment (isolated non-fatal try so price scores still persist),
  passes it to `score_all` to fill the existing `theme_scores.sentiment_score`
  (stored, never blended), and saves derived/attention/rising rows to a new
  `theme_sentiment_signals` table via `save_theme_scan(..., sentiment_signals_df=)`.
  Surfaced on the shared `docs/sentiment.html` behind a client-side
  **Sectors ⇄ Themes** toggle (localStorage-persisted, lazy-plotted scatters,
  EN+SV). `_rows_from_df` now normalizes NaN→NULL for text columns; scatter
  builder gained a THEME series colour. Full parity with the sector sentiment
  view. *(2026-07-15)*
- **Sentiment honesty fixes** — coverage guard (`_aggregate` omits dead
  sector keys, `score_symbol_sentiment` z-scores live subset only with
  `_MIN_LIVE_SECTORS=8` threshold, NaN for dead/under-threshold); pinned
  `_MOMENTUM_WINDOW=13` shared constant so headline sentiment == z(momentum)
  as documented; honest health log (counts live series before z-scoring, not
  post-z non-zeros); bumped default fetch `sleep_s` 20→25; removed dead
  `pillars` block from `config/weights.yaml` (closes the "Sentiment →
  composite blend decision" item — toggle-only is the permanent design until
  FinBERT); `score_all` reads pillars lazily via `.get()` defaults.
  Spec: `design/specs/2026-07-13-sentiment-honesty-design.md`. *(2026-07-13)*
- ~~Maintenance sweep~~ — deleted dead `src/data/stocktwits.py` +
  `tests/test_stocktwits.py` (superseded by symbol-based Trends sentiment);
  `_cache_is_fresh` (`src/data/prices.py`) now tolerates a 4-day gap so the
  day after a market holiday no longer triggers a spurious live re-fetch, and
  also checks that cached data covers a newly-requested longer `start` range
  (re-fetches instead of silently truncating); deduped three repeated
  patterns in `src/state.py` — a shared latest-scan query helper, a shared
  recent-scan-filter builder, and a shared DataFrame-to-rows insert helper —
  all pure refactors, same output/behavior, verified by the existing test
  suite. *(2026-07-12)*
- ~~Theme timestamp parse crash~~ — `_build_drilldown_data`/`_build_history_figure`
  (`dashboard/figures.py`) crashed on `run_at` values that mixed ISO8601
  timestamps with and without a `+00:00` timezone suffix (`pd.to_datetime`
  infers a fixed format from early rows, then chokes on later rows). Fixed by
  passing `format="ISO8601", utc=True`. Was blocking local
  `python3 dashboard/build.py` runs on the theme drilldown path. *(2026-07-12)*
- ~~"What changed today" digest~~ — a summary strip above the sector
  leaderboard shows new top-5 entries and the biggest rank movers (up to 3
  gains, 3 drops) vs the previous scan. Entirely client-side
  (`dashboard/assets/scan-digest.js`), reusing the `SCAN_HISTORY` blob already
  shipped by renderable-scan-history — no pipeline or schema changes. Updates
  live when browsing historical scans via the existing scan-history viewer.
  Trajectory flips deferred (would need porting the server-side trailing-slope
  algorithm to JS). *(2026-07-12)*
- ~~Backlog rewrite + drift guardrails~~ — rewrote this file (deleted the
  fully-shipped code-review-findings section and stale queued text for shipped
  work), added the lifecycle rules above, created a real
  `.claude/commands/backlog-sync.md` (CLAUDE.md referenced a command that
  didn't exist), and un-ignored `.claude/commands/` so shared commands are
  versioned. Dropped record: **Swedish overlay polish** was dropped 2026-06-26
  (hand-maintained 30-stock list with static caps, vestige of the original
  thesis). *(2026-07-12)*
- ~~Renderable scan history~~ — clicking any scan row in the History tab rebuilds
  the Leaderboard with that scan's scores via an embedded `SCAN_HISTORY` JSON blob
  and client-side JS table rebuild. Sectors page only; charts stay multi-scan as-is.
  Keyboard accessible (tabindex + Enter/Space), i18n (EN+SV), "Back to latest"
  restore. *(2026-07-12)*
- ~~Sentiment enrichment — seasonal baseline + rising queries~~ — extended Trends fetch
  from 3 months to 12 months (`today 12-m`, 52 weeks); existing derived signals still
  operate on the trailing 13 weeks. New `seasonal_ratio` signal = mean(last 13 wk) /
  mean(first 39 wk), surfaced as a "Seasonal" column (EN+SV) on the sentiment page.
  New `fetch_rising_queries()` calls `related_queries()` per sector per geo (cached,
  fail-open), top 5 results stored in a `text_value TEXT` column on `sentiment_signals`,
  displayed as expandable panels with delegated click/keyboard toggle. Both info-only —
  neither affects the composite score. *(2026-07-12)*
- ~~P4 split build.py~~ — split `dashboard/build.py` (1,459 lines) into
  `figures.py`, `rows.py`, `breakdown.py`, `sentiment.py`, `reports.py`
  (~300 lines remain in build.py as orchestrator + re-exports). Extracted
  `_base_layout()` helper eliminating ~80 lines of duplicated Plotly layout
  boilerplate per figure. Deleted unused `_CHART_STYLE` constant. Deduped
  sector/theme leaderboard row builders via shared `_build_rows_common()`.
  Extracted `_header.html.j2` (shared across all 3 pages) and `_tabs.js.j2`
  (shared between index and themes). Created `dashboard/__init__.py`. All
  existing imports preserved via re-exports in build.py. *(2026-07-12)*
- ~~P4 dead config + minor sweep~~ — clarified `config/weights.yaml` (comments
  documenting signal-list keys are dashboard display order only, scoring hardcodes
  the lists; removed unused `emerging_min_consecutive`; noted `blend_sentiment=False`
  means pillar weights are not applied). Replaced `datetime.utcnow()` with
  `datetime.now(timezone.utc)` in scan.py, backtest.py, src/backup.py, and tests.
  Removed dead imports in scan.py (math, numpy). Moved mid-file imports to top in
  trends_symbols.py and state.py. Filtered `backup_*.zip` in restore latest
  selection. GitHub Actions already pinned (first-party at major version tags,
  third-party SHA-pinned); test.yml already had `fix/**` trigger. *(2026-07-11)*
- ~~Review P4: test coverage gaps~~ — added 22 unit tests for `src/data/prices.py`
  (cache freshness, stooq→yfinance fallback, all-NaN/empty/corrupted edge cases,
  `_normalize_columns` with MultiIndex, `fetch_prices` cache-vs-live integration),
  8 tests for `src/data/macro.py` (stub contract), 13 pipeline value-range assertions
  + missing-benchmark/sector handling, and 7 render-based dashboard tests (full
  leaderboard render with breakdown panels, figure builder JSON validation,
  trajectory computation, `_safe_float`/`_format_raw_value` edge cases, multi-call
  render-context coverage). `_render_context_keys` now finds all three `_render()`
  calls (index/sentiment/themes) instead of just the first. *(2026-07-11)*
- ~~README + ARCHITECTURE docs~~ — rewrote `README.md` (purpose, disclaimer, live dashboard link, env keys, dev commands, pointers) and fully synced `ARCHITECTURE.md` to current reality (Supabase/Postgres, daily cron, Google Trends sentiment, actual module structure and data flow). *(2026-07-11)*
- ~~rs_momentum fast=1→5~~ — `compute_rrg` default changed from `fast=1` (one-day noise) to `fast=5`; configurable via `config/weights.yaml` `signal_params.rs_momentum_fast`; threaded through `latest_rrg` → `compute_signals_for_sector` → `build_signals_rows` / `build_theme_signals_rows` → `scan.py`. Expect rank shifts from the smoother momentum signal. *(2026-07-11)*
- ~~Backtest realism~~ — four fixes: (1) `--cost-bps` CLI flag debits one-way transaction costs proportional to turnover on each rebalance; (2) benchmark NaN months dropped instead of silently treated as 0%; (3) `close_at` rejects prices older than 5 trading days (returns NaN); (4) Sharpe column labelled "Sharpe (rf=0)" in EN+SV. *(2026-07-11)*
- ~~Dependency lockfile & pytrends pin~~ — split `requirements.txt` (runtime, `>=` floors) from `requirements-dev.txt` (adds pytest); `uv pip compile` generates exact-pinned `.lock` files that CI installs from (`requirements.lock` for build-docs/scan, `requirements-dev.lock` for tests); `pytrends` pinned to `==4.9.2` in the input file. Daily cron no longer installs newest versions on every run. *(2026-07-11)*
- ~~Review P1: z-score NaN handling~~ — `zscore_cross_section` now standardizes on
  non-NaN values and fills missing z-scores with 0.0 (neutral in z-space) instead
  of filling raw values with 0.0 first, which made any sector with a failed
  ~100-centred signal (rs_ratio/rs_momentum) a fake outlier that distorted the
  whole cross-section. Regression test added. *(2026-07-11)*
- ~~Review P1: backup/restore table coverage~~ — backups now include
  `sentiment_signals`, `theme_scores`, `theme_signals` (previously silently
  dropped, and `restore.py --force` failed on an FK violation deleting `scans`
  with live child rows). Deletes/loads now run in FK-safe order; old backups
  lacking the new tables restore gracefully (empty DFs). Schema-coverage test
  asserts `_COLUMNS` covers every table in the DDL. *(2026-07-11)*
- ~~Review P2: CI hardening~~ — `scan.yml` and `build-docs.yml` now share a
  `commit-to-main` concurrency group and rebase before pushing (fixes the
  lost-commit race); daily scan gated on a green `pytest`; `test.yml` also
  triggers on `fix/**`/`chore/**`; `claude-code-action` pinned to SHA. *(2026-07-11)*
- ~~Review P2: dependency fragility~~ — covered by the lockfile + pytrends pin
  entry above; pytrends already degrades gracefully, maintained replacement
  (trendspy) deferred to if/when pytrends breaks. *(2026-07-11)*
- ~~Scan robustness: coverage guard, idempotent saves, connection cleanup~~ — scan.py aborts (exit 1) if <80% of configured sectors produce signal rows; `save_scan` replaces same-UTC-day scans so CI retries don't duplicate; DB connection wrapped in try/finally; report + dashboard steps non-fatal. *(2026-07-11)*
- ~~Dashboard quick wins: movers clip, rank guard, rescore init, dead code, report skip, plotly-basic~~ — removed fixed 520px height from movers containers (both templates); added `row.rank is number` guard in index.html.j2; `applyRanking()` only runs on init when sentiment toggle is enabled; deleted dead per-signal drilldown figure loop (751-796); `_generate_scan_reports` skips reports whose file already exists; switched to plotly-basic bundle (~3.6MB → ~1MB). *(2026-07-11)*
- ~~i18n gaps + CSS vars~~ — added SV `guide_tab_themes` (full themes Guide page), `guide_body_rrg_themes`, `guide_body_drilldown_themes`, `si_download`, `leaderboard_empty`, `scans_empty`; generalized "topp-5" in `note_backtest`; fixed `--font-sans` → `--font-body`, `--brand` → `--brand-strong`, `--text-muted` → `--fg4`. *(2026-07-12)*
- ~~Accessibility~~ — tabs: `aria-selected`/`aria-controls`, `role="tabpanel"`, arrow-key nav; leaderboard rows: `tabindex="0"` + Enter/Space delegated handler; sortable `<th>`: `tabindex="0"` + keyboard trigger; `.sig-tip`: focusable + tooltip on focus; guide modal: `aria-modal="true"`, focus trap, focus restore on close. Both index.html.j2 and themes.html.j2. *(2026-07-12)*
- ~~XSS hardening~~ — `js_json` Jinja filter escapes `</` in script-block JSON; inline `onclick="toggleBreakdown()"` replaced with `data-sector-id` + delegated click listener (both pages); ETF URL scheme validation rejects non-http(s) URLs. *(2026-07-12)*
- ~~Themes — full tab parity with sectors~~ — the Themes page now has the same
  tab structure as Sectors: Leaderboard, RRG, Drill-down, Movers, History, and
  Guide. Added `get_theme_rrg_history()` in `state.py`; all other build functions
  (`_build_rrg_figure`, `_build_drilldown_data`, `_build_movers_figure`,
  `_build_history_figure`) reused as-is with `theme_history_df`. Backtest tab
  deferred (requires a separate theme backtest runner). *(2026-07-10)*
- ~~Remove region-split / composite view toggle~~ — removed the Region-split vs
  Composite `<select>` toggle, `data-view` row attributes, `mergeComposite` in
  `rescore.js`, `_build_composite_rows`/`_build_composite_history` in
  `build.py`, composite CSS rules, 3 i18n keys, and `test_dashboard_composite.py`.
  US and EU sectors stay separate — no merged "Global" rows. *(2026-07-10)*
- ~~Themes — EU-available ETF alternatives~~ — added a `ucits:` section to
  `config/themes.yaml` with one UCITS-listed equivalent per theme (10 total:
  Global X, VanEck, iShares, First Trust). Each entry has ticker, name, ISIN,
  TER, issuer, match quality (exact/close/partial), and justETF URL.
  `_build_instruments_html` now renders a "UCITS Alternative" table in theme
  breakdown panels with a colour-coded Match column. Scoring stays on US ETFs;
  UCITS shown as reference instruments only. *(2026-07-10)*
- ~~Comparative (cross-sector) interest~~ — `fetch_comparative_interest`
  (`src/data/trends_symbols.py`) pulls each region's sectors through
  anchor-chained Trends batches (`_rescale_chain`) so interest is scored
  head-to-head against all other sectors in the same region, not
  independently-scaled per-sector series. Wired into `scan.py`, persisted as
  `attention_level` rows in `sentiment_signals`, and surfaced as an "Attention"
  column (EN+SV) on `docs/sentiment.html`. Toggle-only/info-only — no composite
  or ranking impact, sectors page unchanged. *(2026-07-09)*
- ~~Thematic ETF momentum — Phase 2 (leaderboard deltas + trajectory)~~ — the Themes
  leaderboard now shows rank-Δ (vs the previous scan) and a trajectory badge (rank
  slope over the last 5 scans), matching the sector board. Computed at dashboard-build
  time from a new `get_theme_scan_history` loader (aliased region="THEME" so
  `_compute_rank_trajectories` and the delta-merge reuse verbatim) — no schema or
  `scan.py` change. Phase 3 (RRG scatter, composite-history chart, Trends sentiment
  for themes) remains queued above. *(2026-07-08)*
- ~~Thematic ETF momentum — Phase 1 (universe + score + leaderboard)~~ — a thematic
  ETF universe (`config/themes.yaml`, one ETF per theme) is scored by the existing
  momentum pillars vs a single global benchmark (ACWI, SPY fallback) in its own
  z-score cohort (`build_theme_signals_rows` + `score_all`), persisted to new
  `theme_scores`/`theme_signals` tables under the daily `scan_id`, and shown as a
  read-only **Themes** leaderboard (third header segment, reusing the breakdown panel).
  Breadth is N/A for themes; the themes pass is fully non-fatal. Phases 2 (deltas /
  trajectory / RRG / history) and 3 (Trends sentiment for themes) remain queued above.
  *(2026-07-07)*
- ~~Sentiment — durable Trends day-cache~~ — successfully-fetched Trends batches are
  cached per UTC day in Supabase Storage (bucket `trends-cache`, one
  `trends_cache_<date>.json` object) so a re-triggered CI run or same-day re-run
  reuses them and re-fetches only the batches that 429'd/failed. Cache is per
  `(geo, batch)` (`src/data/trends_cache.py`), read/written in `_fetch_geo`, and
  loaded/saved around the fetch in `scan.py`. Fully **fail-open** — any Storage error
  logs a warning and the scan runs live/uncached; `--no-cache` bypasses it. Cuts the
  429 exposure from the ~4× region-aware call volume. *(2026-07-07)*
- ~~Sentiment — region-aware Trends pulls~~ — `fetch_symbol_trends` now queries US
  sectors in `geo="US"` and EU sectors averaged across `DE`/`FR`/`GB`, normalized
  against a stable ubiquitous anchor (`YouTube`, configurable in
  `config/trends_geo.yaml`) instead of the worldwide `SPY` pull. Symbols are
  partitioned by region (`_symbols_by_region`), fetched per geo (`_fetch_geo`), and
  multi-geo regions averaged per symbol (`_average_geo_series`); `_aggregate`/scoring
  and the entity-mid path are unchanged (ticker-keyed). Toggle-only. Costs ~4× the
  Trends API calls (day-cache remains a separate backlog item), and the anchor change
  breaks comparability with pre-change stored sentiment. *(2026-07-07)*
- ~~Sentiment — Trends entity-mid resolution~~ — `fetch_symbol_trends` now queries a
  ticker's Google Knowledge Graph **entity mid** instead of the ambiguous raw string
  where one is curated in `config/trends_entities.yaml`, killing collision false-positives
  (the `VOX`→Vox Media / `LOGS`→the-word class). Per-ticker term substitution +
  column re-keying keep `_aggregate`/scoring unchanged (ticker-keyed); tickers without a
  curated mid fall back to strings, so the change is strictly additive. A dev-only
  `scripts/resolve_trends_entities.py` proposes candidates for human review; the scan
  path never calls `suggestions()`. Toggle-only. The committed config ships empty —
  real mids are added after running the script and eyeballing each entity. *(2026-07-04)*
- ~~Sentiment enrichment — derived Trends signals~~ — the sentiment page now surfaces
  four complementary read-outs alongside the headline slope, all computed from the same
  ~13-week interest series in `derived_signals()` (`src/data/trends_symbols.py`):
  **acceleration** (recent-half vs earlier-half slope), **range position** (percentile in
  the window min–max), **spike** (z of the latest point vs trailing weeks), and
  **volatility** (std of week-over-week changes). Stored per sector-key in a new additive
  `sentiment_signals` table (no schema migration; old scans simply lack rows), rendered as
  an info-only table on `docs/sentiment.html` (EN+SV). Still **toggle-only** — only
  `momentum`/slope feeds the composite via the existing toggle; the new signals never touch
  the ranking. Region-aware pulls, Trends topics/entity-mids, seasonal baseline, and rising
  queries remain queued above. *(2026-07-02)*
- ~~Sentiment moved to its own page~~ — sentiment is no longer a dashboard tab; it now
  lives on `docs/sentiment.html`, linked from the main nav ("Sentiment ↗"), decoupled
  from the Leaderboard/RRG/History/etc. tab bar. The leaderboard's "include sentiment in
  ranking" toggle and Sentiment column are unchanged — this only moves the read-only
  scatter/explainer view. Shared CSS and the EN⇄SV language toggle were extracted into
  `dashboard/templates/_style.html.j2` / `_i18n.html.j2` so both pages stay in sync.
  Enrichment ideas (region-aware Trends, more derived signals) remain queued above.
  *(2026-07-02)*
- ~~EU sector composites (Phase 1: Financials, Materials)~~ — EU Financials (Banks +
  Financial Services + Insurance) and Materials (Basic Resources + Chemicals) are now
  equal-weight composites of their STOXX supersector ETFs instead of a single sub-sector,
  making them truer GICS proxies. `eu_sectors` values are lists; `build_composite_series`
  blends a rebased-mean Close + summed Volume; single-component sectors and all US sectors
  unchanged. Phase 2 (Consumer Discretionary/Staples/Comm + Media/P&HG crosswalk) pending. *(2026-06-29)*

- ~~EU-available instruments reference~~ — the per-sector "Instruments" panel now lists one
  EU-available UCITS ETF per sector (US → iShares S&P 500 sector UCITS ETFs, Real Estate →
  iShares US Property Yield). For EU, the reference is the **same instrument the scanner
  uses** (`universe.yaml eu_sectors`) for all 11 sectors — reference == signal source; the
  three previously-Amundi sectors (Energy/Industrials/Consumer Discretionary) were realigned
  to the scanned iShares STOXX 600 funds (`EXH1/EXH4/EXH7.DE`). US can't match (scanned
  `XLV`/`XLK` aren't EU-available). Reference-only (`config/sector_etfs.yaml`); scanned
  instruments/benchmarks unchanged. *(2026-06-29)*
- ~~Stop publishing internal design docs~~ — moved `docs/superpowers/` (specs + plans) to
  repo-root `design/` so they're versioned but no longer served on the public Pages site
  (`docs/` is the published web root; static `.nojekyll` serving has no per-folder exclude).
  CLAUDE.md now points spec/plan output at `design/{specs,plans}`. *(2026-06-29)*
- ~~Published History tab stale (GitHub Pages frozen)~~ — the daily scan committed
  current `docs/`, but Pages' legacy **Jekyll** build hard-failed on Liquid brace syntax
  in `docs/superpowers/` plan snippets, freezing the published site at the last good
  deploy (scan 113 / 06-26) while `docs/` and the DB kept advancing to scan 116. Fix:
  `build.py` now emits `docs/.nojekyll` so Pages serves the static artifact as-is. *(2026-06-29)*
- ~~DB backup → Supabase Storage (pre-run)~~ — replaced the git-committed `backups/` CSV dump with a pre-run zip uploaded to a private `db-backups` Supabase Storage bucket (`src/storage_backup.py` + `backup_to_storage`/`restore_from_storage`); `scan.py` backs up before writing; `scan.yml` no longer commits `backups/`; `restore.py` pulls latest from Storage (`--list`/`--local`). One new secret `SUPABASE_SERVICE_KEY`. *(2026-06-29)*
- ~~Backtest against past rotations (Phase 2 — rotation event-study)~~ — curated rotations in `config/rotations.yaml` → `src/backtest/rotations.py` recovers each sector's point-in-time rank-over-time vs the ETF's indexed price (reusing `score_as_of`); persisted in `backtests/summary.json` and rendered as dual-axis small-multiples in the Backtest tab. Visual-only. *(2026-06-27)*
- ~~Symbol-based Google Trends sentiment (Phase 1 — ETF symbols)~~ — Trends now queries the
  sector ETF symbols (primary + linked, both regions) instead of generic theme words;
  anchor-normalized (SPY) and aggregated to a region-aware sentiment z per region|sector via
  `src/data/trends_symbols.py`. Toggle-only (composite unchanged). Phase 2 (US constituents)
  pending; live coverage of EU `.DE` tickers to be validated. *(2026-06-26)*
- ~~Language support: Swedish (UI chrome)~~ — client-side EN⇄SV toggle (English default,
  persisted in `localStorage`) translating the dashboard chrome: tab names, table headers,
  controls, tab-notes, disclaimer. `data-i18n`-tagged elements + a Swedish dictionary in
  the template; help prose, Plotly chart labels, and GICS sector names stay English.
  Template-only. *(2026-06-26)*
- ~~Backtest against past rotations (Phase 1 — edge)~~ — US/EU monthly top-5 rotation
  backtest vs RSP/EXSA.DE; `backtest.py` CLI + committed `backtests/` artifact + dashboard
  Backtest tab (equity curves + metrics). Point-in-time (no look-ahead), price-pillars-only,
  each region scored within its own cohort. Phase 2 (rotation event-study) still pending.
  *(2026-06-26)*
- ~~Sentiment methodology explanation~~ — collapsible "How is the sentiment score
  calculated?" guide in the Data ⇄ Sentiment tab (reuses the `tab-guide` pattern):
  states it's Google Trends search-attention only, the 13-week slope→z-score method,
  and that it doesn't affect the ranking unless the toggle is on. Template-only, no
  pipeline change. *(2026-06-26)*
- ~~Fetch history & per-scan export~~ — dashboard History tab now lists every scan
  (scan index with active-scan marker) with a per-scan report link; `write_report`
  refactored into `build_report_markdown`, per-scan reports generated to
  `docs/reports/report_<scan_id>.md`, and `get_scan_history(n_scans=None)` loads all
  scans. *(2026-06-25, PR #27)*
- ~~Data persistence & sync strategy~~ — migrated from a git-committed SQLite blob to
  Supabase (Postgres) so the DB stays in sync across local dev and CI. *(2026-06-22)*
- ~~Data inventory & coverage statistics~~ — `stats.py` CLI script: scan count + date
  range, cadence gaps, per-region/per-sector coverage, signal NULL rates, table row
  counts. *(2026-06-24)*
- ~~Constituent breadth (Phase 3.1)~~ — true breadth for US sectors: % of each
  sector's S&P 500 constituents (Wikipedia GICS list, fetched with a browser UA)
  above their own 50-DMA, info-only; EU shows "—"; retired the single-ETF proxy.
  *(2026-06-24)*
- ~~Sentiment toggle~~ — dashboard toggle + weight field blends Google Trends sentiment
  into the leaderboard ranking client-side (`rescore.js`); canonical composite stays
  pure-data (`score_all(..., blend_sentiment=False)`). Thin Trends wired into the scan;
  rich Trends tab still pending. *(2026-06-24)*
- ~~Sector view toggle~~ — leaderboard toggle between region-split (22 rows) and
  composite (11 GICS rows, simple mean of US+EU) views; client-side recompute in
  `rescore.js` (`mergeComposite`), composite rows + dual-region breakdown rendered in
  `build.py`, persisted in `localStorage`, default region-split. *(2026-06-25)*
- ~~Test suite could wipe production~~ — hardened the `test_state_smoke.py` wipe guard
  to be identity-based (resolves Supabase project ref, not raw URL string) so a
  prod-equivalent `TEST_DATABASE_URL` can't slip through, plus an `_assert_disposable`
  backstop that refuses to DELETE the live DB. *(2026-06-25)*
- ~~Back up the database on every scan~~ — `src/backup.py` writes a full CSV dump
  (`scans`/`scores`/`signals` + `manifest.json`) to repo-committed `backups/` after each
  scan (non-fatal, `--no-backup`); `restore.py` loads it back (refuses non-empty DB
  unless `--force`); CI commits `backups/`. Git history = the rolling backup set.
  *(2026-06-25)*
- ~~Claude Code `/scan` command~~ — `.claude/commands/scan.md`: runs `scan.py` then
  rebuilds the dashboard, with a concise completion summary. Local-only (`.claude/` is
  gitignored). *(2026-06-25)*
