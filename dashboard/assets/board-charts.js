// Chart tabs: lazy Plotly renders per tab, the drill-down picker, the cohort
// switch, and re-skinning on a theme change.

var activeCohort = COHORT_REGIONS.length ? COHORT_REGIONS[0] : null;

// ----- Render helpers -----
var _rendered = {};

function renderRRG() {
  if (_rendered.rrg) return;
  _rendered.rrg = true;
  var chart = COHORT_CHARTS[activeCohort];
  if (!chart) return;
  SMTheme.smPlot('rrg-chart', chart.rrg);
}

function renderMovers() {
  if (_rendered.movers) return;
  _rendered.movers = true;
  var chart = COHORT_CHARTS[activeCohort];
  if (!chart) return;
  SMTheme.smPlot('movers-chart', chart.movers);
}

function renderHistory() {
  if (_rendered.history) return;
  _rendered.history = true;
  var chart = COHORT_CHARTS[activeCohort];
  if (!chart) return;
  SMTheme.smPlot('history-chart', chart.history);
}

// One container for the active cohort's track. This used to iterate a
// hardcoded ['US', 'EU'] against per-cohort container ids, which meant that
// after the sector cohorts were retired it looked up backtest-chart-US/EU
// while activeCohort was THEME — and rendered nothing at all.
function renderBacktest() {
  if (_rendered.backtest) return;
  _rendered.backtest = true;
  var el = document.getElementById('backtest-chart');
  var f = el && BACKTEST_DATA[activeHorizon];
  if (el) {
    el.style.display = f ? '' : 'none';
    if (f) SMTheme.smPlot(el, f);
  }
}

function renderCorrelation() {
  if (_rendered.correlation) return;
  _rendered.correlation = true;
  if (CORRELATION_DATA) {
    SMTheme.smPlot('correlation-chart', CORRELATION_DATA);
  }
}

function renderDrilldown() {
  _rendered.drilldown = false; // always re-render on sector change
  updateDrilldown();
}

// Rebuilds the Drill-down sector <select> from the active cohort's own key
// list. Cohorts don't share sector keys (US|Energy vs THEME|Space), so the
// dropdown must be repopulated on every cohort switch rather than filtered.
// Keys are REGION|theme; the reader sees the theme.
function _themeOf(key) {
  var i = key.indexOf('|');
  return i >= 0 ? key.slice(i + 1) : key;
}

function _populateDrilldownSelect() {
  var sel = document.getElementById('sector-select');
  if (!sel) return;
  var chart = COHORT_CHARTS[activeCohort];
  var keys = (chart && chart.keys) || [];
  sel.innerHTML = '';
  keys.forEach(function (k) {
    var opt = document.createElement('option');
    opt.value = k;
    opt.textContent = _themeOf(k);
    sel.appendChild(opt);
  });
}

function updateDrilldown() {
  var sel = document.getElementById('sector-select');
  if (!sel) return;
  var key = sel.value;
  var chart = COHORT_CHARTS[activeCohort];
  var fig = chart && chart.drilldown ? chart.drilldown[key] : null;
  if (!fig) {
    var note = document.createElement('p');
    note.style.cssText = 'padding:24px;color:var(--fg4)';
    note.textContent = 'No data for ' + _themeOf(key);
    document.getElementById('drilldown-chart').replaceChildren(note);
    return;
  }
  SMTheme.smPlot('drilldown-chart', fig);
}

// ----- Cohort switching -----
// Drives RRG / Drill-down / Movers / History / Backtest. Clears the render
// memo and re-renders whichever chart tab is currently visible; other tabs
// pick up the new activeCohort lazily the next time they're activated.
function switchCohort(region) {
  activeCohort = region;
  _rendered = {};
  _populateDrilldownSelect();
  var active = document.querySelector('.tab-panel.active');
  if (!active) return;
  var name = active.id.replace('tab-', '');
  if (name === 'rrg')       renderRRG();
  if (name === 'movers')    renderMovers();
  if (name === 'history')   renderHistory();
  if (name === 'drilldown') renderDrilldown();
  if (typeof renderBacktest === 'function' && name === 'backtest') renderBacktest();
}
window.switchCohort = switchCohort;

// Re-skin whichever chart tab is currently visible when the theme changes —
// via the manual control, or the OS flipping under a reader on Auto. Mirrors
// switchCohort()'s own "find the active tab, re-render only that one" shape;
// every other tab picks up the new theme lazily via smPlot() the next time
// it's opened, same as switchCohort's own comment already explains.
document.addEventListener('sm:theme-changed', function () {
  _rendered = {};
  var active = document.querySelector('.tab-panel.active');
  if (!active) return;
  var name = active.id.replace('tab-', '');
  if (name === 'rrg')       renderRRG();
  if (name === 'movers')    renderMovers();
  if (name === 'history')   renderHistory();
  if (name === 'drilldown') renderDrilldown();
  if (typeof renderBacktest === 'function' && name === 'backtest') renderBacktest();
  if (name === 'correlation') renderCorrelation();
});

_populateDrilldownSelect();
if (window.SMTheme) { window.SMTheme.initControl(); }
