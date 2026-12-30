// Pure functions of the page. No DOM access here.
(function (root) {
  'use strict';
  const LABELS = {
    'Hardware Validated': 'Measured on hardware. For explorer points, throughput, P90 TTFT and P90 TPOT are all within 10% of the simulation. For cases, the gain itself was measured.',
    'Simulated Only': 'Predicted by Compass. No accepted hardware run exists for it.',
    'Calibration Pending': 'A hardware run exists, but the simulation is more than 10% off on at least one of the three metrics.',
    'Unsupported': 'The serving engine cannot run this combination today.',
    'Data Unavailable': 'No Compass result is published for this selection.',
  };
  const KEYS = ['platform', 'model', 'workload', 'config'];
  // Shown when a visitor has not chosen anything: seven measured points on one configuration.
  const DEFAULT = {platform: 'MI355X', model: 'dsv41', workload: 'serving', config: 'dsv41.dpa4'};

  const byId = (a, id) => a.find((x) => x.id === id);
  const modelsOf = (data, platform) => data.models.filter((m) => m.platform === platform);
  const loadsOf = (data, model) => data.workloads.filter((w) => data.configs.some((c) => c.model === model && c.workloads.includes(w.id)));
  const configsOf = (data, s) => data.configs.filter((c) => c.model === s.model && c.workloads.includes(s.workload) && (byId(data.models, c.model) || {}).platform === s.platform);
  const measured = (c) => c.points.filter((p) => p.real).length;
  // The configuration with the most hardware evidence comes first.
  const lead = (list) => list.slice().sort((a, b) => measured(b) - measured(a) || b.points.length - a.points.length)[0];

  function parse(data, hash) {
    const q = new URLSearchParams(String(hash || '').split('?')[1] || ''), s = {};
    KEYS.forEach((k) => { s[k] = q.get(k) || ''; });
    return KEYS.some((k) => s[k]) ? fill(data, s) : Object.assign({}, DEFAULT);
  }
  // Fills in only what was left open. A value that was given is never replaced, even if it has no data.
  function fill(data, s) {
    const o = Object.assign({}, s);
    if (!o.platform) o.platform = o.model ? (byId(data.models, o.model) || {platform: DEFAULT.platform}).platform : DEFAULT.platform;
    if (!o.model) o.model = (modelsOf(data, o.platform).find((m) => !o.workload || loadsOf(data, m.id).some((w) => w.id === o.workload)) || {id: ''}).id;
    if (!o.workload) o.workload = (loadsOf(data, o.model)[0] || {id: ''}).id;
    if (!o.config) o.config = (lead(configsOf(data, o)) || {id: ''}).id;
    return o;
  }
  // A click on one step. Later steps are kept if they still have data; otherwise they change and `note` says so.
  function choose(data, s, key, value) {
    const o = Object.assign({}, s, {[key]: value});
    let note = '';
    if (key === 'platform' && !modelsOf(data, value).some((m) => m.id === o.model)) { o.model = ''; o.workload = ''; }
    if (key !== 'workload' && o.model && !loadsOf(data, o.model).some((w) => w.id === o.workload)) {
      const was = byId(data.workloads, o.workload), now = loadsOf(data, o.model)[0];
      if (was && now) note = byId(data.models, o.model).name + ' has no ' + was.name + ' results. Showing ' + now.name + '.';
      o.workload = '';
    }
    if (key !== 'config') o.config = '';
    return {state: fill(data, o), note};
  }
  function format(s) {
    const p = new URLSearchParams();
    KEYS.forEach((k) => { if (s[k]) p.set(k, s[k]); });
    return '#explore?' + p.toString();
  }
  // Why a selection is empty: {status, text}.
  function explain(data, s) {
    const na = (text) => ({status: 'Data Unavailable', text});
    const plat = byId(data.platforms, s.platform), model = byId(data.models, s.model), load = byId(data.workloads, s.workload);
    if (!plat) return na('Unknown platform "' + s.platform + '".');
    if (!modelsOf(data, plat.id).length) return na('No Compass results are published for ' + plat.name + ' yet.');
    if (!model) return na('No published results for model "' + s.model + '".');
    if (model.platform !== plat.id) return na(model.name + ' has no published results on ' + plat.name + '.');
    if (!load) return na('Unknown workload "' + s.workload + '".');
    if (s.model === 'qwen' && s.workload === 'pd') {
      return {status: 'Unsupported', text: 'ATOM cannot run ' + model.name + ' with separate prefill and decode instances today. What-if Analysis has simulated layouts.'};
    }
    return na(model.name + ' has no published ' + load.name + ' results.');
  }
  // One sentence about a configuration, computed from its points.
  function verdict(c) {
    const m = c.points.filter((p) => p.err && p.err.thr !== null);
    if (!m.length) return 'Simulation only: no accepted hardware run for this configuration.';
    const worst = Math.max(...m.map((p) => Math.abs(p.err.thr))) * 100;
    return 'Simulated throughput is within ' + worst.toFixed(1) + '% of hardware at ' + (m.length === 1 ? 'the one measured concurrency level.' : 'all ' + m.length + ' measured concurrency levels.');
  }
  const pct = (v) => (v === null || v === undefined ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%');
  const fmt = (v, d) => (v === null || v === undefined ? '–' : v.toLocaleString('en-US', {maximumFractionDigits: d, minimumFractionDigits: d}));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  root.CompassLogic = {LABELS, DEFAULT, byId, modelsOf, loadsOf, configsOf, parse, choose, format, explain, verdict, pct, fmt, esc};
})(typeof window !== 'undefined' ? window : globalThis);
