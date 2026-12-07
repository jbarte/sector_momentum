# ETF Momentum -- Architecture

> Last updated: 2026-08-14. Describes the system as it is actually built.
>
> The US SPDR / STOXX Europe 600 **sector** cohorts this project started as were
> retired on 2026-08-05. Themes are now the only scoring cohort. If you are
> reading a document that mentions GICS sectors, breadth, or a "parallel
> thematic track", it predates that change.

---

## 1. What it does

A daily automated pipeline that:

1. Fetches daily price data for every theme ETF plus the benchmark.
2. Pins every ticker to one shared **as-of date** before scoring.
3. Computes eight price-based signals per theme.
4. Z-scores all signals **cross-sectionally** (across themes, same day), then
   rolls them into Level / Change sub-scores and a composite.
5. Ranks 1..N, and diffs against the prior scan for rank/composite deltas.
6. Persists everything to Supabase (Postgres).
7. Builds a static dashboard and publishes it to GitHub Pages.
8. Emits band-crossing alerts.

---

## 2. Universe

Defined in `config/universe.yaml` (scan-wide settings only) and
**`config/themes.yaml`** (the universe itself).

One US-listed ETF per theme, scored against **ACWI** as a single global
benchmark (falls back to SPY if ACWI is missing from the price dict). 18 themes
as of 2026-08-09.

`themes.yaml` also records, per theme, the closest **UCITS** equivalent —
ticker, ISIN, TER, issuer, and a `match` quality of `exact` / `close` /
`partial`. These are reference only and never scored: the pipeline uses the US
listing for history and liquidity, while a European investor actually buys the
UCITS one. The `match` field exists because that gap is real — several themes
have only a `partial` equivalent, and one (Shipping) has none.

There is exactly **one cohort**, `THEME` (`src/cohorts.py`). This matters more
than it looks: composites are z-scored *within* a cohort and are meaningless
across cohorts, so anything that pools two cohorts into one ranking is a bug.

---

## 3. Data sources

| Need | Source | Notes |
|---|---|---|
| Daily price/volume | **yfinance**, with **Tiingo** as a fallback | `src/data/prices.py`; parquet cache per ticker, aggressive freshness rules. Tiingo is asked per ticker only after yfinance returned nothing for it, only when `TIINGO_API_KEY` is set, and only by the scan (`fetch_prices(..., fallback=True)`) |
| News sentiment | **GDELT** headlines + **ProsusAI/finbert** | `src/data/news_sentiment.py`; per-theme keyword queries, signed polarity z-scored across themes. **Info-only** |
| Macro context (unused) | FRED (stub, unwired) | `src/data/macro.py`; `fetch_fred()` is an unfinished Phase-1 stub that always returns `{}` and is never called from `scan.py` or anywhere else. The dashboard chips that once rendered FRED data (`dashboard/macro.py`) were deleted along with the SPY/VIX header chips; only `tests/test_macro.py` still imports this module. |

**Price fallback.** stooq was the first second source and was retired on
2026-08-09: its CSV endpoint now requires solving a JavaScript proof-of-work
challenge that no HTTP client can pass. **Tiingo** replaced it as insurance
against a Yahoo outage or API break (the scored universe is US-listed, so a
US-only provider covers it). It returns split- and dividend-adjusted OHLCV,
the same shape as yfinance's `auto_adjust=True`, so a ticker's cache file is
the same whichever source filled it. Two limits to keep in mind: Tiingo's free
tier is **personal use only**, so prices from it are never published (scores
derived from them are fine; the price cache is gitignored); and it allows 50
requests an hour, so only the scan opts in, a 429 pauses fallback calls for an
hour, and a 401/403 turns them off for the process. A
scan that used it records the count as `prices_fallback` in scan health and
the dashboard footer names it.

**Removed sources:** Reddit/PRAW, Finnhub, StockTwits, Google Trends,
S&P 500 constituent breadth (all removed; the breadth signal has no constituent
list for thematic ETFs and is now always NaN).

### `end` is EXCLUSIVE

`fetch_prices(start, end)` returns bars strictly *before* `end`. Callers pass
`end=today`, which is what keeps an in-progress session out of the data —
Yahoo returns a partial candle during market hours, and the cache freshness
check only looks at the *date*, so a half-formed close would be cached and
never refetched.

### Cohort as-of alignment

Cache freshness is decided **per ticker**, so a dict returned by `fetch_prices`
can legitimately mix as-of dates — one refetched ticker beside 19 cache hits is
enough. Since the composite z-scores *across* the cohort, that would rank one
theme's Tuesday reading against another's Wednesday.

`align_cohort_asof()` pins every ticker to one date: the newest date every kept
ticker has a bar for. A ticker lagging the cohort's modal date by more than
`MAX_ASOF_LAG_DAYS` (4) is **dropped** rather than dragging the whole cohort
back to its date; the coverage guard in `scan.py` catches it if that spreads.

---

## 4. Signal layer

Computed in `src/pipeline.py` (`build_theme_signals_rows`) using calculators in
`src/signals/`. All are pure functions over a `{ticker -> OHLCV DataFrame}`
dict with no notion of "now", so the backtest drives them as-of any historical
date by truncating prices.

### Scored signals

| Signal | Module | Pillar |
|---|---|---|
| `rs_ratio` | `relative_strength.py` | Level |
| `return_3m`, `return_6m` | `momentum.py` | Level |
| `above_50dma` | `technical.py` | Level |
| `rs_momentum` | `relative_strength.py` | Change |
| `return_1m` | `momentum.py` | Change |
| `ma50_slope` | `technical.py` | Change |
| `obv_slope` | `technical.py` | Change |

The two pillar lists are **hardcoded** in `src/scoring.py`
(`_LEVEL_SIGNALS` / `_CHANGE_SIGNALS`), equal-weighted within each pillar. The
`level_signals:` / `change_signals:` keys in `weights.yaml` control *column
order in the dashboard only*; their values are ignored.

### Computed but not scored

`acceleration`, `above_200dma`, `max_dd_1y`, `rar_3m`, `rar_6m`, `calmar_6m`
are computed, stored and surfaced in the drill-down as context.
`acceleration` (= `return_1m - return_3m`) was a *scored* Change signal until
2026-08-09; because `return_3m` is simultaneously a Level input, it carried
that return with opposite signs in the two pillars and correlated **-0.31 with
the composite it belonged to**. `return_1m` replaced it — which removes only
the `- return_3m` term, since `return_1m` already entered positively inside
`acceleration`.
`breadth_above_50dma` is always NaN (no constituent list for a thematic ETF)
and is a leftover column.

### Sentiment (info-only)

GDELT headlines for each theme's own keyword set (up to 250, last 24h), scored
by FinBERT, reduced to a per-theme mean signed polarity, z-scored across themes.
Stored as `sentiment_score`, rendered on `docs/sentiment.html`, and **excluded
from the canonical composite** (`blend_sentiment=False`). Unavailable source
leaves it NULL for that scan.

**Sentiment is experimental and moves nothing.** Its output was measured
(2026-08-22) and found to score the topic's vocabulary rather than the news, so
it is never blended into the ranking, on the web or in the iOS app. The
"Ranking" cogwheel that once blended it into the composite in the reader's
browser was **discontinued and removed on 2026-10-12** — control, flag, styling,
and the client-side re-scoring engine with its baked per-scan history, all gone
(`tests/test_sentiment_alpha_gate.py` keeps it that way). The leaderboard's
Sentiment column was removed by the 2026-08-19 6-column restructure, and the
sentiment page carries an `experimental` badge (labelled `alpha` until
2026-09-05 -- renamed because in a momentum dashboard "alpha" also means
excess return). The stored composite was never affected either way.

---

## 5. Scoring (`src/scoring.py`)

1. **Cross-sectional z-score** each signal across the cohort. NaN-safe: stats
   are computed on non-NaN values, and the resulting z for a NaN input is 0.0
   (neutral). Filling raw NaN with 0.0 *before* standardising would turn a
   signal centred far from zero, like `rs_ratio` ~100, into a fake outlier.
2. **Level** = mean z of the four Level signals.
3. **Change** = mean z of the four Change signals.
4. **Data score** = `0.50 * level + 0.50 * change` (`data_pillar` in weights).
5. **Composite** = data score (sentiment weight 0 by default).
6. **Rank** 1..N, ties by average rank.

---

## 6. Horizons and trading cost (`src/horizons.py`)

A horizon preset is a `(rebalance cadence, top_n, buffer_frac)` triple.
`buffer_frac` is a hysteresis band width as a **fraction of the scored
universe**, not an absolute rank count. `Horizon.exit_rank(universe_size)`
resolves it fresh at every point of use —
`top_n + round_half_up(buffer_frac * universe_size)` — and a holding is kept
while `rank <= exit_rank`.

**Two presets ship, on different cadences**: `medium` = M/4/5 (monthly review,
band 50% of the universe) and `long` = 2M/5/8 (bi-monthly review, 72%). A third,
weekly preset was removed 2026-08-14: swept on two independent windows, every
weekly cell was dominated.

`long` moved from M to 2M on 2026-09-02 — cadence only, `top_n` and
`buffer_frac` unchanged. Until then both presets were monthly and produced the
*same* review date, so switching preset changed the band but never changed when
the reader was told to look. A sweep of every sub-monthly cell (W, 2W and a
3W cadence added temporarily to answer the question, then reverted — it is
not in the shipped `REBALANCE_FREQS`) over two disjoint windows found none
that beat `medium`'s M/4/5 on both, so differentiation had to come from
slowing `long` rather than speeding `medium` up. `tests/test_horizons.py`
now asserts the presets do NOT share a cadence, and separately pins the
failure the old one-cadence rule stood in for: the faster-cadence preset
must not be the lower-churn one.

Shipping a step>1 cadence for the first time (2M) surfaced a real, previously
latent bug in `forward_rebalance_dates` (the client-facing calendar projector
`review_dates` uses, distinct from the backtest's own `rebalance_dates`): it
anchored its every-Nth-period thinning at `since` (the build date) rather than
a fixed epoch, so the live 2M calendar's phase — which months count as "on" —
silently flipped depending on which day the daily CI rebuild happened to run,
and could disagree with the phase the backtest actually measured. Never
triggered before this change: every previously-shipped preset had step=1
(W, M, Q), where `[::1]` is a no-op regardless of anchor. Fixed by anchoring
at `FETCH_START`, the same epoch `rebalance_dates` already uses.

Note `long` holds *more* names than `medium` (5 vs 4), which is deliberate:
concentration is a risk choice and holding period is a horizon choice, and the
old three-preset lineup conflated them.

This module is the single source read by three places that must agree, or the
dashboard would describe a strategy the backtest never ran:

- `backtest.py` — replays every preset into `backtests/`
- `dashboard/rows.py` — derives the server-rendered band state
- `dashboard/assets/rescore.js` — re-derives it client-side on switch

Client-side, `applyHorizonBadges()` in `index.html.j2` is the **single writer**
of every leaderboard badge; `Rescore.setupForRank` / `badgeForRank` /
`inBuyBand` are the shared rules it and every rebuild path call. Four separate
copies of `rank <= 3` for the highlighted rank badge had already drifted out of
step with `top_n` before they were collapsed into `inBuyBand`.

`round_trip_bps()` reads `costs.round_trip_bps` from the same file. `backtest.py`
and `scripts/horizon_sweep.py` both default from it, so the figures shown beside
a preset and the sweep that *chooses* presets share one assumption. It defaults
non-zero deliberately: sweeping at 0 bps systematically favours whichever
cadence trades most, which is how the pre-2026-08-09 presets were selected.

**The band scales itself.** Because `buffer_frac` is a fraction of the scored
universe rather than an absolute rank count, `exit_rank` widens or narrows
automatically as the theme universe grows or shrinks, keeping a preset's
selectivity — roughly, what share of the universe stays inside the buy/hold
band — stable over time. This replaced an earlier absolute-rank scheme where
growing 13 → 20 themes once silently tightened the band from 62% to 40% and
tripled churn, requiring a manual retune; that failure mode is gone.

---

## 7. State & persistence (`src/state.py`)

**Supabase (Postgres)** via `psycopg2`, connection string from `DATABASE_URL`.

| Table | Content |
|---|---|
| `scans` | one row per run (`scan_id`, `run_at`, `config_hash`) |
| `signals` | long format: one row per (scan, region, theme, signal) with `raw_value` and `z_value` |
| `scores` | one row per (scan, region, theme): level / change / data / sentiment / composite / rank |
| `sentiment_signals` | FinBERT signals per (scan, region, theme, signal) |

`region` is the cohort discriminator and currently always `THEME`. It reads as
a legacy name, but it is **load-bearing**: retired US/EU sector rows are still
in these tables, and `region` is the filter that keeps them out of every read.

Four further tables — `positions`, `alert_prefs`, `position_stops` and
`position_stop_distance` — plus the `v_recent_scores` view are **managed
Supabase-side**, not by this repo's DDL. They back the signed-in features
(starred holdings, per-user alert preferences, trailing stop-loss latches and
live stop-distance readings) and are read directly from the browser under
RLS.

`position_stops` is the trailing stop-loss latch: one row per holding that has
closed 12% below its peak since the user starred it, so the stop fires once
rather than every day it stays breached. Its primary key is also a composite
foreign key to `positions` with `ON DELETE CASCADE` — unstarring clears the
latch with no application code, and a latch can never outlive the holding it
describes. The scan (as `postgres`, bypassing RLS) is the sole writer; clients
hold `SELECT` only.

`position_stop_distance` is the live counterpart: one row per (user, item)
currently starred by a stop-loss opted-in user, holding how close that
holding is to its stop today. Unlike the latch, it is **UPSERTED every
scan**, not written once — it is a live reading, not a permanent record of an
event. It shares `position_stops`' shape (composite PK, the same
`ON DELETE CASCADE` FK to `positions`, `SELECT`-only RLS for clients). A scan
that crosses into breach writes one final reading here before the latch takes
over on the next scan — the row is never cleared, it simply stops being read:
the dashboard (`dashboard/assets/stops.js`) always prefers `position_stops`
once both exist, rendering a stop-distance bar in its place otherwise.
**`scripts/position_stop_distance_migration.sql` must be run by hand in the
Supabase SQL editor before this feature does anything in production** — the
same manual, one-time step every other Supabase-managed table in this section
(`positions`, `alert_prefs`, `position_stops`) already required.

**Idempotency:** a same-UTC-day scan replaces the previous one rather than
duplicating it.

**Deltas** (`delta_composite`, `delta_rank`, `emerging_flag`) are computed
against the prior scan. Note the dashboard recomputes its own rank delta at
build time from the last two scans in the rendered window — see BACKLOG for why
that is wrong on weekends.

---

## 8. Signed in and signed out

Everyone reads the same board: the static page, built from the latest scan.
There is no content gate (removed 2026-12-07; before that, signed-out visitors
saw data at least 7 days old without badges, and signing in rebuilt the table in
the browser). Sign-in is invite-only Supabase magic link and adds only what
needs an account: holdings (★), the holdings-aware Enter/Hold/Exit badge and
review panel, stop markers, alerts and the book lock. Those are read from
Supabase under RLS and laid over the built rows; signing out reloads the page.
Anonymous reads of the score tables stay denied at the database. The iOS app
reads `v_recent_scores` (the last `HISTORY_SCANS` scans) signed in.

---

## 9. Backtest (`src/backtest/`)

Replays the scoring pipeline as-of each rebalance date, selects top-N under the
hysteresis rule, and compares to the benchmark.

- `replay.py` — rebalance calendars (`W`/`2W`/`M`/`2M`/`Q`), as-of scoring, and
  the fetch-versus-evaluation window split described below
- `strategy.py` — selection with hysteresis, turnover, transaction cost, churn stats
- `metrics.py` — CAGR, Sharpe, drawdown, hit rate. `periods_per_year()` is
  derived from the actual date spacing; leaving it at the monthly default would
  treble a quarterly track's CAGR
- `engine.py` — per-track orchestration
- `results.py` — persistence to `backtests/`

### Fetch window vs evaluation window

**Price history is always fetched from `replay.FETCH_START`; `--start` bounds
only which dates are evaluated**, via `rebalance_dates(..., since=)`. The two
are separate because signals with a trailing lookback are NaN until it fills —
`compute_ma_structure` needs 200 bars for `above_200dma` — so evaluation
beginning on the first fetched bar scores its opening months on a degraded
signal set.

This is not hypothetical. Both entry points passed the evaluation start
straight to `fetch_prices`, and in `scripts/horizon_sweep.py` it **inverted the
horizon preset ranking**: starved, `M/5/7` beat `M/5/4` by 1.9pp CAGR; warm, it
lost by 0.8pp. The two harnesses disagreed by 2.1pp on an identical cell, which
is how the bug was found. The filtering happens *after* period grouping, so a `2M` calendar cannot
silently shift onto the other month parity.

**What the guard does and does not promise.** `validate_eval_start()` rejects an
evaluation start closer than `WARMUP_DAYS` to `FETCH_START` — i.e. it proves the
*fetch* was not truncated. It cannot promise every ticker is warm, because
warm-up is bounded by each fund's own inception, not by the fetch: at the
default run's first evaluated date (2008-03-31, set by ACWI's inception) only 7
of 18 tickers have 200 bars behind them. The other 11 did not exist yet. That is
the same limitation the dashboard states as "today's universe is replayed
backwards", and no fetch window can fix it — `score_calendar`'s
`min_members=top_n` is what keeps a thin date from producing a track.

`backtest.py` additionally refuses to overwrite the committed `backtests/`
artifact with a windowed run, and refuses to write at all when every track came
back empty — that used to replace a good artifact with nulls and exit 0.

Read the results with the caveats the dashboard states: today's universe is
replayed backwards (several ETFs did not exist in 2008), and the presets were
fitted on this same history.

---

## 10. Dashboard (`dashboard/`)

`build.py` reads the DB and renders a static site into `docs/` with **Jinja2**
and embedded **Plotly** figures. Self-contained and offline-capable.

Split into focused modules: `rows.py` (leaderboard rows + badges),
`figures.py` (Plotly), `breakdown.py` (drill-down panel), `correlation.py`
(heatmap), `sentiment.py`, `health.py`, `validation.py`,
`badges.py` (scorecard), `reports.py`,
`data_export.py`, `band_fixture.py`.

### Pages

- **`docs/index.html`** — Leaderboard, RRG, Drill-down, Movers, History,
  Backtest, Correlation. EN/SV toggle.
- **`docs/sentiment.html`** — FinBERT news sentiment (info-only, **experimental**).
- **`docs/reports/report_<scan_id>.md`** — per-scan Markdown snapshots.
- **`docs/data.json`** — machine-readable export of the latest scan
  (`schema_version` 2 added a config-only `config` block; 3 dropped `lagged`).
- **`docs/band-fixture.json`** — golden parity vectors for the iOS app,
  generated by `dashboard/band_fixture.py` from the real Python rules.

### Modals

Every dialog binds `window.SMModal.bind()` from `_modal.js.j2` — focus trap,
Escape, backdrop close, focus restore. Nothing hand-rolls that: the 2026-08-09
audit's P1 finding was a modal declaring `aria-modal="true"` and implementing
none of it, and the fix was to extract this helper. Current users: the
methodology modal, the tab guides, the track-record chips and the alerts
panel.

The **track-record chips** (`1M` / `12M` vs ACWI) in the leaderboard's summary
strip (Cell C) are one tappable control opening their own guide body,
`_guide_track_record.html.j2`, included only by `index.html.j2` — the
Sentiment page has no track-record cell and gets no such control. `title`
tooltips do not exist on touch, so tapping is the only way that explanation
reaches a phone.

The **alerts panel** is a modal opened from a footer link. Its overlay is a
separate wrapper around `#alert-prefs`, deliberately: `alert-prefs.js` owns that
section's `hidden` attribute to mean "alerts are available to this reader",
which would collide with a modal's meaning of "closed".

### i18n

`templates/i18n/*.js.j2`. Strings carrying markup **must** go in `SV_HTML`
(applied via `innerHTML`) and use `data-i18n-html`; plain strings go in `SV`
(applied via `textContent`). Putting markup in `SV` renders literal tags as
visible text.

---

## 11. Alerts

`src/alerts.py` detects **band crossings** — a theme entering `rank <= top_n`
or leaving `rank > exit_rank` (the horizon's `buffer_frac`-derived exit rank,
resolved against the scan's own scored universe) — not band membership.
Membership would re-send the same holdings every day. `src/personal_alerts.py`
routes events to users by their starred positions and preferences.

**Alerts evaluate the CONFIG DEFAULT horizon**, and not by naming it:
`detect_badge_events` calls `_compute_setup(row)` with no horizon argument,
which falls back to `default_horizon()`. The leaderboard selector's choice lives
in `localStorage` and never reaches the scan.

Per-user horizon was considered and **deliberately not built** (2026-08-14): the
default is `medium` and that is what the one reader runs, so the mismatch is
currently zero, and a schema column plus per-user crossing evaluation is
multi-user machinery on the one path where a bug means a missed or spurious
email. Instead the alerts modal states which band is in force and spells out the
difference when the reader has switched horizons.

---

## 12. Backups

Before each scan, a full zip of all tables is uploaded to the private Supabase
Storage bucket `db-backups`. Requires `SUPABASE_SERVICE_KEY`. Restore with
`make restore` (latest); `op run --env-file=.env -- python3 restore.py --list` /
`--local <dir>` for the other modes.

A `trends-cache` bucket used to hold a durable Google Trends day-cache. **Google
Trends is no longer in the pipeline**, so nothing reads or writes that bucket and
the `--no-cache` flag that bypassed it is gone. Sentiment comes from GDELT +
FinBERT now (`--no-finbert` skips it). The bucket may still exist in the
Supabase project and can be deleted.

---

## 13. CI/CD (`.github/workflows/`)

| Workflow | Trigger | What it does |
|---|---|---|
| `scan.yml` | daily cron `0 6 * * *` UTC + manual | `pytest`, then `scan.py --no-dashboard`, then `dashboard/build.py`, deploys `docs/` as a Pages artifact |
| `build-docs.yml` | push to `main` touching dashboard/src/config/backtests + manual | rebuilds and redeploys the Pages artifact |
| `test.yml` | pushes and PRs | `pytest`, including DB-backed tests against a `postgres:17` service container |
| `code-review.yml` | PRs | automated review |

`scan.yml` and `build-docs.yml` share a `pages-deploy` concurrency group so
their deployments don't race.

**`docs/` is gitignored, not committed.** Each workflow rebuilds it from the
database and deploys directly via `upload-pages-artifact` + `deploy-pages`.

Note the daily cron runs seven days a week against a five-day market, so
weekend scans are exact duplicates of Friday's.

---

## 14. Data flow

```
config/themes.yaml ────┐
config/weights.yaml ───┤
                       ▼
                   scan.py
                       │
         ┌─────────────┴─────────────┐
         ▼                           ▼
    yfinance                  GDELT + FinBERT
    (prices)                    (sentiment)
         │                           │
         ▼                           │
  align_cohort_asof                  │
   (one as-of date)                  │
         │                           │
         ▼                           │
   src/pipeline.py                   │
  (8 signals/theme)                  │
         │                           │
         ▼                           │
   src/scoring.py  ◄─────────────────┘  (stored, not blended)
 (z -> level/change -> composite -> rank)
         │
         ▼
   src/state.py ──────────► Supabase/Postgres
         │
         ├──────────────► src/alerts.py (band crossings -> email)
         ▼
  dashboard/build.py ────► docs/ ────► GitHub Pages
```

---

## 15. Tech stack

Python 3.11+, `pandas`, `numpy`, `scipy`, `psycopg2`, `transformers` + `torch`
(FinBERT), `plotly` + `jinja2`, `pyyaml`, `requests`, `python-dotenv`,
`pyarrow`, `fredapi`, `lxml`. Runtime deps in `requirements.txt`, test deps in
`requirements-dev.txt`, exact pins in the `.lock` files.

Hosting: **Supabase** (Postgres + Storage + Auth), **GitHub Actions**,
**GitHub Pages**. All free tier.
