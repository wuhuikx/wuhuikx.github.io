(function () {
  'use strict';
  const L = window.CompassLogic, {esc, fmt, pct, byId} = L, IN = window.COMPASS_INTERNAL, S = window.COMPASS_PRODUCT;
  // The internal preview adds one model and its case; the published page has neither.
  const D = IN ? Object.assign({}, S, {models: S.models.concat(IN.model), configs: S.configs.concat(IN.configs), cases: IN.cases.concat(S.cases)}) : S;
  const $ = (id) => document.getElementById(id);
  const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-');
  const badge = (s) => '<span class="badge ' + slug(s) + '">' + esc(s) + '</span>';
  const inner = (c) => (c.internal ? '<span class="badge internal">Internal preview</span>' : '');
  const links = (a) => '<ul class="links">' + a.map((l) => '<li><a href="' + esc(l.href) + '"' + (/^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(l.label) + '</a></li>').join('') + '</ul>';
  const gainOf = (c) => (c.gain === null ? c.predicted : c.gain);

  // ---- hero
  function gpus(side, total) {
    let h = '';
    for (let i = 0; i < total; i++) h += '<i class="' + (i < side.prefill ? 'p' : i < side.prefill + side.decode ? 'd' : 'free') + '"></i>';
    return '<div class="gpus" role="img" aria-label="' + side.prefill + ' prefill GPUs, ' + side.decode + ' decode GPUs, ' + (total - side.gpus) + ' free">' + h + '</div>';
  }
  function hero() {
    const c = D.cases.find((x) => x.gain !== null);
    $('proof').innerHTML = '<div class="tags"><b>' + esc(c.model) + ' on ' + esc(c.platform) + '</b>' + badge(c.status) + inner(c) + '</div>'
      + '<p class="mega">' + pct(c.gain) + '<small>throughput per GPU in use</small></p>'
      + '<div class="ba"><div><span>Before</span><b>' + c.before.gpus + ' GPUs</b>' + gpus(c.before, c.before.gpus) + '</div>'
      + '<div><span>After</span><b>' + c.after.gpus + ' GPUs</b>' + gpus(c.after, c.before.gpus) + '</div></div>'
      + '<p class="gkey"><i class="p"></i> Prefill <i class="d"></i> Decode <i class="free"></i> Freed</p>'
      + '<dl class="pm"><div><dt>Compass predicted</dt><dd>' + pct(c.predicted) + '</dd></div><div><dt>Hardware measured</dt><dd>' + pct(c.gain) + '</dd></div></dl>'
      + '<p class="cond">' + esc(c.short) + ' <button type="button" class="textbtn" data-case="' + esc(c.id) + '">See the full case</button></p>';
  }
  const STATS = [
    {id: 'validated', n: () => S.stats.validated + ' / ' + S.stats.measured, t: 'measured points within 10% error'},
    {id: 'models', n: () => S.stats.models, t: 'models with published results'},
    {id: 'calibrated', n: () => S.stats.calibrated, t: 'calibrated configurations'},
    {id: 'layouts', n: () => S.stats.layouts, t: 'additional layouts explored'}];
  function statView(id) {
    const s = S.stats, x = STATS.find((i) => i.id === id);
    const def = {
      validated: s.measured + ' points were measured on hardware. In ' + s.validated + ' of them, simulated throughput, P90 TTFT and P90 TPOT are all within 10% of the measurement. '
        + s.fitted + ' of the ' + s.validated + ' were also used for calibration, so they are not independent checks. The other ' + (s.measured - s.validated) + ' are labelled Calibration Pending.',
      models: 'Models that have at least one configuration on the technical dashboard.',
      calibrated: 'Deployment configurations simulated with models calibrated on GPU recordings.',
      layouts: 'Layouts simulated at the hardware limit (step roofline) to rank options. None of them is a measured result.'}[id];
    open(head(x.n() + ' ' + x.t, '<p>' + esc(def) + '</p>')
      + '<h3>How the totals fit together</h3><p>The dashboard has ' + s.points + ' points: one configuration at one concurrency each. ' + s.measured + ' were measured and ' + (s.points - s.measured) + ' are simulation only. They come from '
      + (s.calibrated + s.layouts) + ' configurations: ' + s.calibrated + ' calibrated and ' + s.layouts + ' what-if layouts.</p>' + (IN ? '<p>' + esc(IN.model.name) + ' points in this internal preview are not counted.</p>' : '') + provenance({
        file: S.source.file, experiment: 'All points in constants CURVES and ROOF_LAYOUTS', commit: null, metric: def}));
  }
  function stats() {
    if (!$('stats')) return;
    $('stats').innerHTML = STATS.map((i) => '<button type="button" data-stat="' + i.id + '"><b>' + i.n() + '</b><span>' + esc(i.t) + '</span></button>').join('');
  }

  // ---- cases
  const acc = {platform: '', model: '', workload: ''};
  function matchCase(c) {
    if (acc.platform && c.platform !== acc.platform) return false;
    if (acc.model) { const m = byId(D.models, acc.model); if (!m || c.model !== m.name) return false; }
    if (acc.workload) { const w = byId(D.workloads, acc.workload); if (!w || c.workload !== w.name) return false; }
    return true;
  }
  function cases() {
    const card = (c) => {
      const max = Math.max(c.before.thr, c.after.thr), bar = (n, s, k) => '<div class="tbar ' + k + '"><span>' + n + ' · ' + (s.text || s.gpus + ' GPUs') + '</span><i style="width:' + (s.thr / max * 100).toFixed(1) + '%"></i><b>' + fmt(s.thr, 0) + '</b></div>';
      return '<article class="case ' + (c.gain === null ? 'sim' : 'real') + '"><div class="tags">' + badge(c.status) + inner(c) + '</div>'
        + '<h3>' + esc(c.model) + ' <small>' + esc(c.platform) + '</small></h3>'
        + '<p class="big">' + pct(gainOf(c)) + '<small>throughput per GPU' + (c.gain === null ? ', predicted' : ' in use, measured') + '</small></p>'
        + '<div class="bars">' + bar('Before', c.before, 'b') + bar('After', c.after, 'a') + '<small>Tokens per second per GPU</small></div>'
        + '<p class="cond">' + esc(c.short) + '</p><button type="button" class="btn small" data-case="' + esc(c.id) + '" aria-label="Explore case: ' + esc(c.model) + '">Explore case</button></article>';
    };
    const val = D.cases.filter((c) => c.gain !== null && matchCase(c));
    const opp = D.cases.filter((c) => c.gain === null && matchCase(c));
    $('validated').innerHTML = val.length ? val.map(card).join('') : '<p class="sub">No validated cases match the current filter.</p>';
    $('opportunities').innerHTML = opp.length ? opp.map(card).join('') : '<p class="sub">No optimization opportunities match the current filter.</p>';
  }

  // ---- explorer
  let state = L.parse(D, location.hash), shown = [], note = '';
  function steps() {
    const sel = (n, key, title, opts) => {
      const id = 'pick-' + key;
      const body = opts.length
        ? '<select id="' + id + '" data-pick="' + key + '">' + opts.map((o) => '<option value="' + esc(o.id) + '"' + (state[key] === o.id ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') + '</select>'
        : '<select id="' + id + '" disabled><option>No results published</option></select>';
      return '<div class="step"><label for="' + id + '"><i>' + n + '</i>' + title + '</label>' + body + '</div>';
    };
    const plats = D.platforms.map((p) => ({id: p.id, label: p.name.replace('AMD Instinct ', '') + (L.modelsOf(D, p.id).length ? '' : ' (No results yet)')}));
    const mods = L.modelsOf(D, state.platform).map((m) => ({id: m.id, label: m.name}));
    const loads = state.model ? L.loadsOf(D, state.model).map((w) => ({id: w.id, label: w.name})) : [];
    $('steps').innerHTML = sel(1, 'platform', 'GPU platform', plats) + sel(2, 'model', 'Model', mods) + sel(3, 'workload', 'Workload', loads);
  }
  const ticks = (hi) => { const p = Math.pow(10, Math.floor(Math.log10(hi))), s = [.1, .2, .5, 1, 2, 5].map((m) => m * p).find((x) => hi / x <= 5), a = []; for (let v = 0; v <= hi * 1.0001; v += s) a.push(v); return a; };
  const short = (v) => (v >= 1000 ? fmt(v / 1000, v % 1000 ? 1 : 0) + 'k' : String(+v.toPrecision(2)));
  function bars(c, key, title, digits) {
    const W = 400, H = 220, l = 44, b = 26, t = 8, pts = c.points.slice().sort((x, y) => x.c - y.c);
    const all = pts.flatMap((p) => (p.real ? [p.sim[key], p.real[key]] : [p.sim[key]])), top = Math.max(...all), low = Math.min(...all);
    // Latency can span three decades. Bars from zero would hide all but the last one, so it switches to points on a log scale.
    const log = key !== 'thr' && top / low > 30, hi = top * (log ? 1.3 : 1.05), lo = low / 1.3;
    const Y = (v) => H - b - (log ? Math.log(v / lo) / Math.log(hi / lo) : v / hi) * (H - b - t), slot = (W - l) / pts.length, w = Math.min(26, slot * .36);
    const marks = log ? [-3, -2, -1, 0, 1, 2, 3, 4].map((e) => Math.pow(10, e)).filter((v) => v >= lo && v <= hi) : ticks(hi);
    let g = marks.map((v) => '<line class="gl" x1="' + l + '" x2="' + W + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (l - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + short(v) + '</text>').join('');
    pts.forEach((p, i) => {
      const x = l + slot * (i + .5), one = (v, k, x0) => (log ? '<circle class="' + k + '" r="5" cx="' + (p.real ? x + (k === 'sim' ? -6 : 6) : x).toFixed(1) + '" cy="' + Y(v).toFixed(1)
        : '<rect class="' + k + '" x="' + x0.toFixed(1) + '" y="' + Y(v).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(1, H - b - Y(v)).toFixed(1)) + '"><title>' + esc('Concurrency ' + p.c + ', ' + (k === 'sim' ? 'simulated' : 'measured') + ': ' + fmt(v, digits)) + '</title></' + (log ? 'circle>' : 'rect>');
      g += one(p.sim[key], 'sim', p.real ? x - w - 1 : x - w / 2) + (p.real ? one(p.real[key], 'real', x + 1) : '') + '<text x="' + x + '" y="' + (H - 8) + '" text-anchor="middle">' + p.c + '</text>';
    });
    return '<figure class="chart"><figcaption>' + esc(title) + (log ? '<small>log scale</small>' : '') + '</figcaption><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(title) + ' by concurrency, simulated and measured">' + PAT + g + '</svg></figure>';
  }
  const PAT = '<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#f0c48d"/><rect width="3" height="6" fill="#c8741a"/></pattern></defs>';
  function compare(list, cur) {
    const W = 860, H = 320, l = 60, r = 16, t = 12, b = 46, pts = [];
    list.forEach((c) => c.points.forEach((p) => ['sim', 'real'].forEach((k) => { if (p[k]) pts.push({k, c, p, x: p[k].int90, y: p[k].thr}); })));
    const lx = Math.log(Math.min(...pts.map((p) => p.x)) * .92), hx = Math.log(Math.max(...pts.map((p) => p.x)) * 1.08), hi = Math.max(...pts.map((p) => p.y)) * 1.08;
    const X = (v) => l + (Math.log(v) - lx) / (hx - lx) * (W - l - r), Y = (v) => H - b - v / hi * (H - t - b);
    let g = ticks(hi).map((v) => '<line class="gl" x1="' + l + '" x2="' + (W - r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (l - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + short(v) + '</text>').join('');
    let last = -99;
    [5, 7, 10, 15, 20, 30, 40, 50, 70, 100, 150, 200, 300, 500, 700, 1000, 1500].forEach((v) => { if (Math.log(v) >= lx && Math.log(v) <= hx && X(v) - last > 40) { last = X(v); g += '<text x="' + last + '" y="' + (H - b + 18) + '" text-anchor="middle">' + v + '</text>'; } });
    list.concat(cur).forEach((c, i) => {
      const on = i === list.length ? ' on' : ' off';
      if (c === cur && on === ' off') return;
      ['sim', 'real'].forEach((k) => {
        const a = pts.filter((p) => p.c === c && p.k === k).sort((p, q) => p.p.c - q.p.c);
        g += '<polyline class="' + k + on + '" points="' + a.map((p) => X(p.x).toFixed(1) + ',' + Y(p.y).toFixed(1)).join(' ') + '"/>'
          + a.map((p) => '<circle class="' + k + on + '" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="5" data-pick="config" data-value="' + esc(c.id) + '"><title>' + esc(c.name + ', concurrency ' + p.p.c + ', ' + (k === 'sim' ? 'simulated' : 'measured') + ': ' + fmt(p.y, 0)) + '</title></circle>').join('');
      });
    });
    return '<figure class="chart"><figcaption>Compare configurations <small>Up and to the right is better. Click a point to select its configuration.</small></figcaption><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Throughput per GPU against P90 interactivity for all configurations">' + g
      + '<text class="ax" x="' + (W + l) / 2 + '" y="' + (H - 6) + '" text-anchor="middle">P90 interactivity (tokens/s per user, log scale)</text><text class="ax" transform="translate(13 ' + (H - b) / 2 + ') rotate(-90)" text-anchor="middle">Tokens/s per GPU</text></svg></figure>';
  }
  function results() {
    steps();
    $('notice').textContent = note;
    const list = L.configsOf(D, state), cur = byId(list, state.config);
    shown = [];
    if (!cur) {
      const e = list.length ? {status: 'Data Unavailable', text: 'Unknown configuration "' + state.config + '".'} : L.explain(D, state);
      $('results').innerHTML = '<div class="empty">' + badge(e.status) + '<p>' + esc(e.text) + '</p><button type="button" class="btn small" data-reset>Show the default example</button></div>';
      return;
    }
    const out = cur.points[0].metric === 'output', n = {};
    cur.points.forEach((p) => { n[p.status] = (n[p.status] || 0) + 1; });
    list.forEach((c) => c.points.forEach((p) => shown.push({config: c, model: byId(D.models, c.model), point: p})));
    $('results').innerHTML = '<div class="cfgs" role="group" aria-label="Configuration"><span>Configuration</span>' + list.map((c) => '<button type="button" data-pick="config" data-value="' + esc(c.id) + '" aria-pressed="' + (c === cur) + '">' + esc(c.name) + '</button>').join('') + '</div>'
      + '<div class="answer"><div><p class="verdict">' + esc(L.verdict(cur)) + '</p><p class="sub">' + esc([cur.parallelism, cur.topology, cur.gpus + (cur.gpus === 1 ? ' GPU' : ' GPUs')].join(' · ')) + '</p></div><p class="tags">' + Object.keys(n).map((k) => badge(k) + ' ' + n[k]).join(' ') + '</p></div>'
      + '<p class="keys"><i class="sim"></i> Simulated <i class="real"></i> Measured <span>Horizontal axis: concurrency</span></p>'
      + '<div class="trio">' + bars(cur, 'thr', (out ? 'Output tokens' : 'Tokens') + '/s per GPU', 0) + bars(cur, 'ttft90', 'P90 time to first token (s)', 2) + bars(cur, 'tpot90', 'P90 time per output token (ms)', 2) + '</div>'
      + (list.length > 1 ? compare(list, cur) : '')
      + '<details class="rows"><summary>Detailed results: ' + shown.length + ' points in ' + list.length + (list.length === 1 ? ' configuration' : ' configurations') + '</summary>' + table() + '</details>';
  }
  function table() {
    return '<div class="tablewrap" tabindex="0" role="region" aria-label="Results table"><table><thead><tr><th>Configuration</th><th>Topology</th><th class="n">GPUs</th><th class="n">Concurrency</th><th class="n">Simulated tok/s/GPU</th><th class="n">Measured tok/s/GPU</th><th class="n">Error</th><th>Validation</th><th><span class="sr">Details</span></th></tr></thead><tbody>'
      + shown.map((r, i) => { const p = r.point; return '<tr><td>' + esc(r.config.name) + '<small>' + esc(r.config.parallelism) + '</small></td><td>' + esc(r.config.topology) + '</td><td class="n">' + r.config.gpus + '</td><td class="n">' + p.c + '</td><td class="n">' + fmt(p.sim.thr, 0) + (p.metric === 'output' ? '<small>output</small>' : '')
        + '</td><td class="n">' + (p.real ? fmt(p.real.thr, 0) : '–') + '</td><td class="n">' + (p.err && p.err.thr !== null ? pct(p.err.thr * 100) : '–') + '</td><td>' + badge(p.status) + '</td><td><button type="button" class="textbtn" data-row="' + i + '" aria-label="Details: ' + esc(r.config.name + ' concurrency ' + p.c) + '">Details</button></td></tr>'; }).join('') + '</tbody></table></div>';
  }

  // ---- accuracy
  const METRICS = {thr: ['Throughput', 'tokens/s per GPU'], ttft90: ['P90 TTFT', 's'], tpot90: ['P90 TPOT', 'ms']};
  let metric = 'thr';
  function accSteps() {
    const sel = (n, key, title, opts) => {
      const id = 'acc-' + key;
      return '<div class="step"><label for="' + id + '"><i>' + n + '</i>' + title + '</label><select id="' + id + '" data-acc="' + key + '">'
        + opts.map((o) => '<option value="' + esc(o.id) + '"' + (acc[key] === o.id ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('')
        + '</select></div>';
    };
    const plats = [{id: '', label: 'All platforms'}].concat(D.platforms.map((p) => ({id: p.id, label: p.name.replace('AMD Instinct ', '') + (L.modelsOf(D, p.id).length ? '' : ' (No results yet)')})));
    const rawMods = acc.platform ? L.modelsOf(D, acc.platform) : D.models;
    const mods = [{id: '', label: 'All models'}].concat(rawMods.map((m) => ({id: m.id, label: m.name})));
    const rawLoads = acc.model ? L.loadsOf(D, acc.model) : D.workloads;
    const loads = [{id: '', label: 'All workloads'}].concat(rawLoads.map((w) => ({id: w.id, label: w.name})));
    $('acc-steps').innerHTML = sel(1, 'platform', 'GPU platform', plats) + sel(2, 'model', 'Model', mods) + sel(3, 'workload', 'Workload', loads);
  }
  function parity() {
    accSteps();
    $('metric').innerHTML = Object.keys(METRICS).map((k) => '<button type="button" data-metric="' + k + '" aria-pressed="' + (k === metric) + '">' + METRICS[k][0] + '</button>').join('');
    const cfgs = S.configs.filter((c) => {
      if (acc.platform && ((byId(S.models, c.model) || {}).platform !== acc.platform)) return false;
      if (acc.model && c.model !== acc.model) return false;
      if (acc.workload && !c.workloads.includes(acc.workload)) return false;
      return true;
    });
    const pts = cfgs.flatMap((c) => c.points.filter((p) => p.real).map((p) => ({c, p, x: p.real[metric], y: p.sim[metric]})));
    if (!pts.length) {
      $('parity').innerHTML = '<div class="empty">' + badge('Data Unavailable') + '<p>No measured hardware points match the current filter.</p><button type="button" class="btn small" data-acc-reset>Show all measured points</button></div>';
      return;
    }
    const W = 860, H = 420, l = 64, b = 46, t = 10, r = 16, all = pts.flatMap((p) => [p.x, p.y]);
    const lo = Math.log10(Math.min(...all) * .8), hi = Math.log10(Math.max(...all) * 1.25), X = (v) => l + (Math.log10(v) - lo) / (hi - lo) * (W - l - r), Y = (v) => H - b - (Math.log10(v) - lo) / (hi - lo) * (H - b - t);
    const A = Math.pow(10, lo), B = Math.pow(10, hi), cl = (v) => Math.min(B, Math.max(A, v));
    let g = '<polygon class="within" points="' + [[A, cl(A * 1.1)], [B / 1.1, B], [B, B], [B, B * .9], [A / .9, A], [A, A]].map((q) => X(q[0]) + ',' + Y(q[1])).join(' ') + '"/><line class="same" x1="' + X(A) + '" y1="' + Y(A) + '" x2="' + X(B) + '" y2="' + Y(B) + '"/>';
    for (let e = Math.ceil(lo); e <= hi; e++) { const v = Math.pow(10, e); g += '<line class="gl" x1="' + l + '" x2="' + (W - r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (l - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + short(v) + '</text><text x="' + X(v) + '" y="' + (H - b + 18) + '" text-anchor="middle">' + short(v) + '</text>'; }
    let near = 0;
    pts.forEach((p) => { const ok = Math.abs(p.y / p.x - 1) <= .1; near += ok; g += '<circle class="' + (ok ? 'real' : 'miss') + '" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="5"><title>' + esc(byId(S.models, p.c.model).name + ', ' + p.c.name + ', concurrency ' + p.p.c + ': simulated ' + fmt(p.y, 2) + ', measured ' + fmt(p.x, 2)) + '</title></circle>'; });
    const u = METRICS[metric], filtered = acc.platform || acc.model || acc.workload, hidden = filtered ? 0 : S.stats.measured - pts.length;
    $('parity').innerHTML = '<p class="verdict">' + near + ' of ' + pts.length + ' points are within 10% on ' + u[0] + '.</p><figure class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Simulated against measured ' + u[0] + '">' + g
      + '<text class="ax" x="' + (W + l) / 2 + '" y="' + (H - 6) + '" text-anchor="middle">Measured on hardware (' + u[1] + ', log scale)</text><text class="ax" transform="translate(13 ' + (H - b) / 2 + ') rotate(-90)" text-anchor="middle">Simulated</text></svg></figure>'
      + '<p class="sub">' + (hidden ? hidden + ' more measured point (GLM-5.3-Flash TP2, concurrency 32) was rejected with a P90 TTFT error of 29.1%. The dashboard does not publish its measured values, so it is not drawn. ' : '') + (metric === 'thr' ? 'MiniMax-M3.1 1P1D and 1P2D are output tokens; all others are input plus output.' : '') + '</p>';
  }

  // ---- dialogs
  const head = (t, s) => '<div class="dhead"><h2 id="dtitle">' + esc(t) + '</h2><button type="button" class="textbtn" data-close>Close</button></div>' + (s || '');
  const facts = (a) => '<dl class="facts">' + a.map((x) => '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1] === null || x[1] === undefined ? 'Not recorded' : x[1]) + '</dd></div>').join('') + '</dl>';
  const provenance = (p, status, own) => '<h3>Where this number comes from</h3>' + facts([['Source file', p.file], ['Experiment ID', p.experiment], ['Code commit of the runs', p.commit]]
    .concat(own ? [] : [['Dashboard data commit', S.source.commit.slice(0, 12)]], status ? [['Validation status', status]] : [], [['Metric definition', p.metric]]));
  function open(html) { const d = $('detail'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
  function pointView(r) {
    const c = r.config, p = r.point, e = p.err || {};
    const row = (n, k, d) => '<tr><td>' + n + '</td><td class="n">' + fmt(p.sim[k], d) + '</td><td class="n">' + (p.real ? fmt(p.real[k], d) : '–') + '</td><td class="n">' + (e[k] === undefined || e[k] === null ? '–' : pct(e[k] * 100)) + '</td></tr>';
    open(head(r.model.name + ' · ' + c.name + ' · concurrency ' + p.c, '<p>' + badge(p.status) + '</p><p>' + esc(p.why) + '</p>')
      + '<table><thead><tr><th>Metric</th><th class="n">Simulated</th><th class="n">Measured</th><th class="n">Error</th></tr></thead><tbody>'
      + row((p.metric === 'output' ? 'Output throughput' : 'Throughput') + ' (tok/s/GPU)', 'thr', 0) + row('P90 TTFT (s)', 'ttft90', 2) + row((c.source ? 'P90 ITL' : 'P90 TPOT') + ' (ms)', 'tpot90', 2) + '</tbody></table>'
      + facts([['Platform', r.model.platform], ['GPUs', c.gpus + (c.nodes ? ' on ' + c.nodes + ' nodes' : '')], ['Topology', c.topology], ['Parallelism', c.parallelism], ['Speculative decoding', c.speculative],
        ['Load', r.model.load], ['Precision', r.model.precision], ['Method', c.method], ['Data as of', c.asOf], ['Measured / simulated run time', p.minutes ? p.minutes[0] + ' / ' + p.minutes[1] + ' min' : null]])
      + (p.note ? '<h3>Note from the source</h3><p>' + esc(p.note) + '</p>' : '')
      + provenance({file: c.source || S.source.file, experiment: c.id + ', concurrency ' + p.c, commit: null, metric: (p.metric === 'output' ? 'Output' : 'Input plus output') + ' tokens per second, divided by the GPUs in use'}, p.status, c.source) + links(c.links));
  }
  function caseView(c) {
    open(head(c.title, '<p>' + badge(c.status) + ' ' + esc(c.model + ' · ' + c.platform + ' · ' + c.workload) + '</p><p>' + esc(c.summary) + '</p><p class="caveat">' + esc(c.caveat) + '</p>')
      + '<dl class="facts"><div><dt>Baseline</dt><dd>' + esc(c.baseline) + '</dd></div><div><dt>Optimized</dt><dd>' + esc(c.optimized) + '</dd></div></dl>'
      + '<div class="tablewrap"><table><thead><tr><th>Run</th><th>Configuration</th><th class="n">GPUs</th><th>Source</th><th class="n">Tok/s/GPU</th><th class="n">P90 TTFT (s)</th><th class="n">P90 ITL (ms)</th></tr></thead><tbody>'
      + c.rows.map((r) => '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.config) + '</td><td class="n">' + r.gpus + '</td><td>' + esc(r.source) + '</td><td class="n">' + fmt(r.thr, 0) + '</td><td class="n">' + fmt(r.ttft90, 2) + '</td><td class="n">' + fmt(r.itl90, 2) + '</td></tr>').join('') + '</tbody></table></div>'
      + facts([['Predicted gain', pct(c.predicted)], ['Measured gain', c.gain === null ? 'Not measured' : pct(c.gain)], ['Simulation accuracy', c.accuracy], ['CPU simulation time', c.cpuTime], ['GPU time', c.gpuTime]])
      + '<h3>Bottleneck</h3><p>' + esc(c.bottleneck) + '</p><h3>What was explored</h3><p>' + esc(c.exploration) + '</p><h3>Recommendation</h3><p>' + esc(c.recommendation) + '</p>'
      + '<h3>Limits of this result</h3><ul>' + c.limitations.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul><p class="trace">' + esc(c.trace) + '</p>' + provenance(c.provenance, c.status, c.internal) + links(c.evidence));
  }

  // ---- events
  function go(next, text, focus) {
    state = next; note = text || '';
    history.replaceState(null, '', L.format(state));
    results();
    // The buttons were rebuilt; give focus back to the one that was used.
    if (focus) { const el = [...document.querySelectorAll('button[data-pick="' + focus + '"]')].find((x) => x.dataset.value === state[focus]); if (el) el.focus({preventScroll: true}); }
  }
  function setView(v) {
    const k = v === 'guide' || v === 'accuracy' ? v : 'status';
    $('view-status').hidden = k !== 'status';
    $('view-accuracy').hidden = k !== 'accuracy';
    $('view-guide').hidden = k !== 'guide';
    document.querySelectorAll('[role="tab"][data-view]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.view === k)));
  }
  document.addEventListener('change', (ev) => {
    const a = ev.target.closest('select[data-acc]');
    if (a) {
      const k = a.dataset.acc;
      acc[k] = a.value;
      if (k === 'platform' && acc.model && !L.modelsOf(D, acc.platform).some((m) => m.id === acc.model)) { acc.model = ''; acc.workload = ''; }
      if (k !== 'workload' && acc.model && acc.workload && !L.loadsOf(D, acc.model).some((w) => w.id === acc.workload)) { acc.workload = ''; }
      parity(); cases();
      return;
    }
    const s = ev.target.closest('select[data-pick]');
    if (!s) return;
    const c = L.choose(D, state, s.dataset.pick, s.value);
    go(c.state, c.note, s.dataset.pick);
  });
  // Preview of the agent flow. It reads the request with simple keyword rules and checks the published data. It does not run anything.
  const FLOW = [
    'Read the request: GPU platform, model, GPU count, workload',
    'Look up calibrated simulations for that model and platform',
    'Run any missing CPU simulations (many at once, no GPU needed)',
    'Rank candidate layouts (parallelism, P/D ratio, concurrency) by throughput per GPU and P90 latency',
    'Return the top options, each with its validation status'];
  function readRequest(q) {
    const t = q.toLowerCase(), o = {};
    o.platform = D.platforms.find((p) => t.includes(p.id.toLowerCase())) || null;
    o.model = D.models.find((m) => t.includes(m.name.toLowerCase())) || null;
    // "64 MI355X GPUs" or "64 GPUs" or "64卡". The number must not be part of a name like MI355X.
    const n = t.match(/(?<![a-z\d.])(\d+)\s*(?:x|×|\*)?\s*(?:[a-z\d.-]+\s+)?(?:gpus?|卡)/);
    o.gpus = n ? n[1] : null;
    o.workload = /disaggregat|p\/d|pd分离|pd 分离|prefill|decode/.test(t) ? D.workloads.find((w) => w.id === 'pd') : null;
    return o;
  }
  function flowHtml(q) {
    const o = readRequest(q), li = (k, v) => '<li><span>' + k + '</span><b>' + (v ? esc(v) : '<em>not stated</em>') + '</b></li>';
    let note = '';
    if (o.model) {
      const n = D.configs.filter((c) => c.model === o.model.id).length;
      const on = o.platform ? o.model.platform === o.platform.id : true;
      note = on
        ? '<p class="sub">' + esc(o.model.name) + ' has ' + n + ' configuration' + (n === 1 ? '' : 's') + ' on the published dashboard, so the agent would start from those.</p>'
        : '<p class="sub">' + esc(o.model.name) + ' has no published results on ' + esc(o.platform.name) + ' yet. The agent would say so and offer simulation-only layouts instead.</p>';
    } else if (o.platform || o.gpus) {
      note = '<p class="sub">No model matched a published model name. Use the name as listed in the Performance page.</p>';
    }
    return '<p class="agent-h">What the agent reads from your request</p>'
      + '<ul class="detected">' + li('GPU platform', o.platform && o.platform.name) + li('Model', o.model && o.model.name) + li('GPUs', o.gpus) + li('Workload', o.workload && o.workload.name) + '</ul>'
      + note
      + '<p class="agent-h">Flow</p><ol class="flow">' + FLOW.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>'
      + '<p class="sub">Preview only. Steps are shown but nothing runs yet; the live backend is not connected.</p>';
  }
  document.addEventListener('submit', (ev) => {
    if (ev.target.id !== 'agent-form') return;
    ev.preventDefault();
    const q = ($('agent-input').value || '').trim();
    const r = $('agent-reply');
    r.hidden = false;
    r.innerHTML = q ? flowHtml(q) : '<b>Enter a request or click an example above.</b>';
  });
  document.addEventListener('click', (ev) => {
    if (ev.target === $('detail')) { $('detail').close(); return; }
    const t = ev.target.closest('[data-case],[data-row],[data-close],[data-stat],[data-pick],[data-metric],[data-reset],[data-acc-reset],[data-view],[data-prompt]'), d = t && t.dataset;
    if (!t || t.tagName === 'SELECT') return;
    if ('close' in d) $('detail').close();
    else if (d.view) { setView(d.view); history.replaceState(null, '', '#' + d.view); window.scrollTo({top: 0}); }
    else if (d.prompt) { $('agent-input').value = d.prompt; $('agent-form').dispatchEvent(new Event('submit', {cancelable: true, bubbles: true})); }
    else if (d.case) caseView(byId(D.cases, d.case));
    else if (d.row) pointView(shown[+d.row]);
    else if (d.stat) statView(d.stat);
    else if (d.metric) { metric = d.metric; parity(); document.querySelector('[data-metric="' + metric + '"]').focus({preventScroll: true}); }
    else if ('accReset' in d) { acc.platform = ''; acc.model = ''; acc.workload = ''; parity(); cases(); }
    else if ('reset' in d) go(Object.assign({}, L.DEFAULT));
    else if (d.pick) { const c = L.choose(D, state, d.pick, d.value); go(c.state, c.note, d.pick); }
  });
  function route() {
    const h = location.hash;
    if (h === '#guide' || h === '#overview' || h === '#capabilities' || h === '#quickstart' || h === '#agent') { setView('guide'); return; }
    if (h === '#accuracy' || h === '#cases') { setView('accuracy'); return; }
    setView('status');
    if (!h.startsWith('#explore?')) return;
    state = L.parse(D, h); note = '';
    results();
    $('explore').scrollIntoView();  // "#explore?..." is not an element id, so the browser does not scroll by itself
  }
  window.addEventListener('hashchange', route);

  if ($('status-meta')) $('status-meta').textContent = 'Updated ' + S.source.asOf + ' · commit ' + S.source.commit.slice(0, 8);
  $('legend').innerHTML = Object.keys(L.LABELS).map((k) => '<div><dt>' + badge(k) + '</dt><dd>' + esc(L.LABELS[k]) + '</dd></div>').join('');
  $('foot').innerHTML = '<p>Results as of ' + esc(S.source.asOf) + '. Generated from <a href="../index.html">the technical dashboard</a>, commit ' + esc(S.source.commit.slice(0, 12)) + '. Loads are AgentX multi-turn agentic traffic.</p>';
  hero(); stats(); cases(); parity(); results(); route();
})();
