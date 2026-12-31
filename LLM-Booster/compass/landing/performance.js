/* Performance page of the Compass product site. Data: data.js and search.js. No library. */
(() => {
'use strict';
const D = window.COMPASS, Q = window.COMPASS_SEARCH, $ = (id) => document.getElementById(id);
const SAME = 1.01;   // two trade-offs less than 1% apart on the horizontal axis count as one; the higher throughput stays
let LANG = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
const tr = (en, zh) => (LANG === 'zh' ? zh : en);

/* ---------- words and numbers, as on index.html */
const fixed = (v, n) => v.toLocaleString('en-US', {minimumFractionDigits: n, maximumFractionDigits: n});
const kilo = (v) => fixed(v / 1000, v >= 9995 ? 1 : 2) + 'k';
const speed = (v) => fixed(v, v >= 99.95 ? 0 : 1);
const secs = (v) => fixed(v, v >= 9.995 ? 1 : 2) + tr(' s', ' 秒');
const pct = (v, n = 1) => (Math.abs(v) < .5 * 10 ** -n ? '' : v > 0 ? '+' : '−') + fixed(Math.abs(v), n) + '%';
const sessions = (n) => tr(fixed(n, 0) + (n === 1 ? ' session' : ' sessions'), fixed(n, 0) + ' 个会话');
const gpus = (n) => tr(n + (n === 1 ? ' GPU' : ' GPUs'), n + ' 卡');
const comma = () => tr(', ', '，');

/* ---------- setups: one shape for both data files. s = [GPUs, layout]; p, d = [instances, GPUs each, layout] */
const cfg = D.cfg.map((c) => { const t = c.t.split(' + '); return {m: c.m, g: c.g, sp: c.sp, ...(c.s ? {s: [c.s, c.t]} : {p: [...c.p, t[0]], d: [...c.d, t[1]]})}; });
const setup = (u) => (u.s ? tr('Single instance', '单实例') : tr(u.p[0] + ' prefill + ' + u.d[0] + ' decode', u.p[0] + ' 个 prefill + ' + u.d[0] + ' 个 decode'));
const short = (u) => (u.s ? u.s[1] : u.p[0] + 'P' + u.d[0] + 'D');
const layout = (u) => (u.s ? u.s[1] : u.p[2] + ' + ' + u.d[2]);
const tag = (u) => short(u) + comma() + gpus(u.g);
const slug = (u) => (short(u) + '-' + u.g).replace(/ \+ /g, '+').replace(/ /g, '_');
const squares = (u, freed = 0) => {
  const g = (n, k, cls, t, more = '') => '<p><span class="set">' + ('<span class="' + cls + '">' + '<i></i>'.repeat(k) + '</span>').repeat(n) + more + '</span>' + t + '</p>';
  return '<div class="gpus">' + (u.s ? g(1, u.s[0], 'one', u.s[1]) : g(u.p[0], u.p[1], 'p', 'Prefill' + comma() + u.p[2], freed ? '<span class="gone">' + '<i></i>'.repeat(freed) + '</span>' : '') + g(u.d[0], u.d[1], 'd', 'Decode' + comma() + u.d[2] + (u.o && u.o.startsWith('indexer') ? ', ' + u.o : ''))) + '</div>';
};
const modelOf = (id) => D.models.find((m) => m.id === id);

/* ---------- metrics. i = place in the data, up = higher is better */
const M = {
  thr: {i: 1, up: 1, f: kilo, tick: (v) => (v ? fixed(v / 1000, v % 1e3 ? 1 : 0) + 'k' : '0'), name: ['Throughput per GPU', '每卡吞吐'], row: ['Throughput', '吞吐'], unit: ['tokens/s', 'token/秒'], sub: ['per GPU', '每卡']},
  out: {i: 7, up: 1, f: (v) => fixed(v, v < 99.95 ? 1 : 0), name: ['Output throughput per GPU', '每卡输出吞吐'], row: ['Output', '输出吞吐'], unit: ['tokens/s', 'token/秒'], sub: ['per GPU', '每卡']},
  int90: {i: 0, up: 1, f: speed, name: ['Speed per user, P90', '每个用户的速度，P90'], row: ['Speed', '速度'], unit: ['tokens/s', 'token/秒'], sub: ['per user, P90', '每个用户，P90']},
  int50: {i: 5, up: 1, f: speed, name: ['Speed per user, median', '每个用户的速度，中位数'], unit: ['tokens/s', 'token/秒']},
  ttft: {i: 2, up: 0, log: 1, f: secs, name: ['First token, P90', '首 token，P90'], row: ['First token', '首 token'], unit: ['seconds', '秒'], sub: ['P90', 'P90']},
  e2e: {i: 6, up: 0, log: 1, f: secs, name: ['End to end, median', '端到端，中位数'], row: ['End to end', '端到端'], unit: ['seconds', '秒'], sub: ['median', '中位数']},
  c: {log: 1, f: (v) => fixed(v, 0), name: ['Sessions at once', '同时的会话数'], unit: ['', '']}};
const word = (m, k = 'name') => { const a = M[m][k] || M[m].name; return tr(a[0], a[1]); };
const val = (m, p, o) => (m === 'c' ? p.c : o[M[m].i]);
const short_ = (v) => (v >= 100 ? fixed(v, 0) : String(+v.toFixed(v >= 1 ? 1 : 2)));

/* ---------- state, kept in the address so that a view can be sent to somebody */
const START = {tab: 'perf', m: 'dsv41', c: 0, g: 0, t: 5, v: 0, x: 'int90', y: '', log: 0, view: 'chart', k: '', at: 0, q: '', qc: 0, qx: ''};
const S = {...START}, SHOW = {hw: true, roof: true, front: true};
const hasOut = (m) => D.pts.some((p) => cfg[p.k].m === m && p.s[1] === null);   // some results of this model are published in output tokens only
const yKey = () => S.y || (hasOut(S.m) ? 'out' : 'thr');
function readHash() {
  const h = new URLSearchParams(location.hash.slice(1)); Object.assign(S, START);
  for (const k of Object.keys(START)) if (h.has(k)) S[k] = typeof START[k] === 'number' ? +h.get(k) || 0 : h.get(k);
  if (!D.models.some((m) => m.id === S.m)) S.m = START.m; if (!M[S.x]) S.x = START.x; if (S.y && !M[S.y]) S.y = ''; if (S.tab !== 'search') S.tab = 'perf';
}
function writeHash() {
  const h = new URLSearchParams(); for (const k of Object.keys(START)) if (S[k] !== START[k]) h.set(k, S[k]);
  const s = h.toString(); try { history.replaceState(null, '', location.pathname + location.search + (s ? '#' + s : '')); } catch (e) { /* opened from disk */ }
}

/* ---------- form fields */
const option = (v, t, now) => '<option value="' + v + '"' + (String(v) === String(now) ? ' selected' : '') + '>' + t + '</option>';
const select = (id, opts, now, label) => '<span class="sel"><select id="' + id + '"' + (label ? ' aria-label="' + label + '"' : '') + '>' + opts.map(([v, t]) => option(v, t, now)).join('') + '</select></span>';
const field = (id, label, opts, now) => '<div class="f f-' + id + '"><label for="' + id + '">' + label + '</label>' + select(id, opts, now) + '</div>';
const plain = (label, t) => '<div class="f f-0"><span class="lb">' + label + '</span><b>' + t + '</b></div>';
const PLATFORMS = ['AMD Instinct MI355X'], LOADS = [['AgentX coding agents', 'AgentX 编程 agent']];   // these two become menus once the public dashboard has a second one
const firsts = () => [1, 2, 5, 10, 30].map((v) => [v, v + tr(' s', ' 秒')]).concat([[0, tr('Any', '不限')]]);

/* ---------- drawing. Everything is in CSS pixels, so text keeps its size at every width */
const pen = document.createElement('canvas').getContext('2d');
const wide = (t, b) => { pen.font = (b ? '700 13.5px ' : '400 12.5px ') + '"Commissioner Text", "Microsoft YaHei UI", sans-serif'; return pen.measureText(t).width; };
function scale(vals, a, b, m, log, n, zero) {   // linear scales start at zero unless the values leave more than a third of the axis empty (zero = always)
  let lo = Math.min(...vals), hi = Math.max(...vals); const t = [];
  if (log) { const f = m === 'c' ? 1.22 : 1.28; lo /= f; hi *= f; const l = Math.log(lo), r = Math.log(hi), at = (v) => a + (b - a) * (Math.log(v) - l) / (r - l);
    if (m === 'c') t.push(...[...new Set(vals)].sort((x, y) => x - y)); else for (let e = Math.floor(Math.log10(lo)); e <= Math.log10(hi); e++) for (const k of [1, 2, 5]) if (k * 10 ** e >= lo && k * 10 ** e <= hi) t.push(k * 10 ** e);
    return {at, t}; }
  if (!zero && lo > .36 * hi) { const d = (hi - lo || hi * .1) * .22; lo -= d; hi += d; } else { lo = 0; hi *= 1.07; }
  const raw = (hi - lo) / n, e = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((k) => k * e).find((s) => s >= raw);
  for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi; v += st) t.push(+v.toPrecision(12));
  return {at: (v) => a + (b - a) * (v - lo) / (hi - lo), t};
}
const px = (v) => v.toFixed(1), circle = (x, y, r, cls) => '<circle cx="' + px(x) + '" cy="' + px(y) + '" r="' + r + '" class="' + cls + '"/>';
const diamond = (x, y, cls) => '<path d="M' + px(x) + ' ' + px(y - 4.6) + 'l4.6 4.6-4.6 4.6-4.6-4.6z" class="' + cls + '"/>';
const path = (P) => 'M' + P.map((q) => px(q[0]) + ' ' + px(q[1])).join('L');
let map = null;   // what is on screen: hit = [{x, y, s: series, p: point}]
/* o.series: [{id, cls: ctx | hot | base, name, line, pts: [{c, s, r, o, dim, say}]}]; say = label lines, must = place it first */
function draw(o) {
  const box = $('plot'), W = Math.max(280, Math.floor(box.clientWidth)), slim = W < 560, H = o.H, L = slim ? 44 : 54, R = W - (slim ? 8 : 12), T = 27, B = H - 44;
  const each = (f) => o.series.forEach((s) => s.pts.forEach((p) => f(s, p))), xs = [], ys = [], inside = (v, a) => v !== null && v !== undefined && a.push(v);
  each((s, p) => { if (p.s) { inside(val(o.x, p, p.s), xs); inside(val(o.y, p, p.s), ys); } if (p.r) { inside(val(o.x, p, p.r), xs); inside(val(o.y, p, p.r), ys); } });
  const mx = Math.max(...xs, 0), my = Math.max(...ys, 0);   // the roofline is there for comparison: a point of it may stretch the axes a little, one further out is left outside
  each((s, p) => { if (!p.o) return; const x = val(o.x, p, p.o), y = val(o.y, p, p.o); if (x === null || y === null) return; if (!mx || o.loose || ((o.lx || x <= mx * 1.55) && (o.ly || y <= my * 1.75))) { xs.push(x); ys.push(y); } });
  const X = scale(xs, L, R, o.x, o.lx, slim ? 4 : 8), Y = scale(ys, B, T, o.y, o.ly, H < 360 ? 5 : 7, !o.fit), xy = (p, q) => { const x = val(o.x, p, q), y = val(o.y, p, q); return x === null || y === null || x === undefined ? null : [X.at(x), Y.at(y)]; };
  let g = '', top = '', mid = ''; const hit = [], busy = [], clip = (q) => q[0] >= L - 1 && q[0] <= R + 1 && q[1] >= T - 1 && q[1] <= B + 1;
  /* grid and scales */
  Y.t.forEach((v) => { g += '<path d="M' + L + ' ' + px(Y.at(v)) + 'H' + R + '" stroke="var(--rule)" fill="none"/><text x="' + (L - 8) + '" y="' + px(Y.at(v) + 4) + '" text-anchor="end">' + (M[o.y].tick || short_)(v) + '</text>'; });
  let far = -99; X.t.forEach((v) => { const x = X.at(v), t = o.x === 'c' ? fixed(v, 0) : short_(v), w = wide(t); g += '<path d="M' + px(x) + ' ' + B + 'v5" stroke="var(--edge)" fill="none"/>'; if (x - w / 2 > far + 8) { g += '<text x="' + px(Math.min(x, W - w / 2 - 1)) + '" y="' + (B + 20) + '" text-anchor="middle">' + t + '</text>'; far = x + w / 2; } });
  g += '<path d="M' + L + ' ' + B + 'H' + R + '" stroke="var(--edge)" fill="none"/>';
  const title = (m) => word(m).replace(/[,，] ?(P90|median|中位数)$/, '') + (word(m, 'unit') ? comma() + word(m, 'unit') : '') + (/(P90|median|中位数)$/.test(word(m)) ? tr(' (', '（') + word(m).match(/(P90|median|中位数)$/)[1] + tr(')', '）') : '');
  g += '<text x="' + 0 + '" y="13">' + title(o.y) + '</text><text x="' + R + '" y="' + (B + 38) + '" text-anchor="end">' + title(o.x) + '</text>';
  /* the part of the chart outside the limits, when a limit is on the horizontal axis */
  if (o.shade) { const a = Math.max(L, Math.min(R, X.at(o.shade.v))), lo = o.shade.below, x0 = lo ? L : a, x1 = lo ? a : R; if (x1 - x0 > 3) { g += '<rect x="' + px(x0) + '" y="' + T + '" width="' + px(x1 - x0) + '" height="' + (B - T) + '" fill="var(--land)"/><path d="M' + px(a) + ' ' + T + 'V' + B + '" stroke="var(--edge)" fill="none"/>';
    const w = wide(o.shade.t); if (w + 14 < x1 - x0) { g += '<text x="' + px(lo ? x0 + 8 : x1 - 8) + '" y="' + (T + 16) + '" text-anchor="' + (lo ? 'start' : 'end') + '">' + o.shade.t + '</text>'; busy.push(lo ? [x0, T, x0 + w + 12, T + 22] : [x1 - w - 12, T, x1, T + 22]); } } }
  if (o.front && o.front.length > 1) g += '<path d="' + path(o.front.map((p) => xy(p, p.s || p.o))) + '" stroke="var(--shoal-2)" stroke-width="13" stroke-linejoin="round" stroke-linecap="round" fill="none"/>';
  /* series: context first, the chosen one last */
  const rank = {ctx: 0, base: 1, hot: 2}, order = o.series.slice().sort((a, b) => rank[a.cls] - rank[b.cls]), marks = {ctx: ['ring', 'dot'], base: ['rb', 'rh'], hot: ['rs', 'rh']}, words = [];
  order.forEach((s) => { const [ms, mr] = marks[s.cls], hot = s.cls !== 'ctx', P = {s: [], r: [], o: []}; let ln = '', dots = '', O = null;
    s.pts.forEach((p) => { const q = {s: p.s && xy(p, p.s), r: p.r && xy(p, p.r), o: p.o && xy(p, p.o)}, dim = p.dim ? ' out' : '';
      if (q.s && q.r) ln += '<path class="tie' + dim + '" d="' + path([q.s, q.r]) + '"' + (hot ? ' stroke="var(--ink-2)" stroke-width="1.2" fill="none"' : '') + '/>';
      if (q.o) { P.o.push(q.o); if (clip(q.o)) { dots += o.only ? circle(q.o[0], q.o[1], 4, ms + dim) : diamond(q.o[0], q.o[1], 'rr' + (p.dimO ? ' out' : '')); hit.push({x: q.o[0], y: q.o[1], s, p, o: 1}); if (p.sayO && (!O || p.farO < O.d)) O = {d: p.farO, at: q.o, say: p.sayO}; } }   // one label for the roofline, at the visible load closest to the chosen one
      if (q.r) { P.r.push(q.r); } if (q.s) P.s.push(q.s);
      if (q.s) { dots += circle(q.s[0], q.s[1], hot ? 5 : 4.2, ms + dim); hit.push({x: q.s[0], y: q.s[1], s, p}); } if (q.r) { dots += circle(q.r[0], q.r[1], hot ? 5 : 4, mr + dim); hit.push({x: q.r[0], y: q.r[1], s, p}); }
      const a = q.s || q.r || q.o; [q.s, q.r, hot && q.o].forEach((z) => z && busy.push([z[0] - 5, z[1] - 5, z[0] + 5, z[1] + 5])); if (p.say && a && clip(a)) words.push({at: a, r: p.big ? 11 : 5, say: p.say, cls: p.cls || '', must: p.must || 0, b: p.bold}); }); if (O) words.push({at: O.at, r: 5, say: O.say, cls: 'q', must: 7});
    if (s.line !== false) { const run = (Z, cls) => Z.length > 1 && (ln += '<path class="' + cls + '" d="' + path(Z) + '"/>', hot && Z.forEach((z, i) => { if (i) for (let k = 1, n = Math.ceil(Math.hypot(z[0] - Z[i - 1][0], z[1] - Z[i - 1][1]) / 11); k < n; k++) { const x = Z[i - 1][0] + (z[0] - Z[i - 1][0]) * k / n, y = Z[i - 1][1] + (z[1] - Z[i - 1][1]) * k / n; busy.push([x - 2, y - 2, x + 2, y + 2]); } }));
      run(P.o, hot && !o.only ? 'roof' : s.cls === 'hot' ? 'sim' : 'line'); run(P.s, s.cls === 'hot' ? 'sim' : 'line'); run(P.r, hot ? 'hw' : 'line'); }
    const t = '<g class="' + (hot ? 'top' : 'ctx') + '" data-s="' + s.id + '">' + ln.replace(/class="line"/g, s.cls === 'base' ? 'stroke="var(--ink-2)" stroke-width="1.8" stroke-dasharray="7 5" fill="none"' : 'class="line"') + dots + '</g>'; if (hot) top += t; else mid += t; });
  /* arrows from the baseline to the pick */
  (o.arrows || []).forEach((a) => { const p = xy(a.from.p, a.from.v), q = xy(a.to.p, a.to.v); if (!p || !q) return; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 26) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], s = [p[0] + u[0] * 9, p[1] + u[1] * 9], e = [q[0] - u[0] * 15, q[1] - u[1] * 15], n = [-u[1], u[0]];
    top += '<path class="' + (a.hw ? 'hw' : 'sim') + '" d="' + path([s, e]) + '"/><path d="M' + px(e[0] + u[0] * 7) + ' ' + px(e[1] + u[1] * 7) + 'L' + px(e[0] + n[0] * 5) + ' ' + px(e[1] + n[1] * 5) + 'L' + px(e[0] - n[0] * 5) + ' ' + px(e[1] - n[1] * 5) + 'z" fill="var(--' + (a.hw ? 'ink' : 'rose') + ')"/>';
    for (let k = 0, m = Math.ceil(l / 11); k <= m; k++) busy.push([p[0] + (q[0] - p[0]) * k / m - 3, p[1] + (q[1] - p[1]) * k / m - 3, p[0] + (q[0] - p[0]) * k / m + 3, p[1] + (q[1] - p[1]) * k / m + 3]);
    words.push({at: [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2], r: 5, say: [a.t], cls: '', must: 3, side: a.hw ? -1 : 1}); });
  /* labels: each takes the first free place around its mark; one that finds none stays in the tooltip and the table */
  const lay = (w) => { const lh = 15, b = w.b, ws = w.say.map((t, i) => wide(t, b && !i)), bw = Math.max(...ws), bh = lh * w.say.length, [x, y] = w.at, r = w.r + 4;
    const spot = [[x + r, y - bh / 2, 0], [x - r - bw, y - bh / 2, 2], [x - bw / 2, y - r - bh + 2, 1], [x - bw / 2, y + r - 2, 1], [x + r - 1, y - r - bh + 3, 0], [x + r - 1, y + r - 3, 0], [x - r + 1 - bw, y - r - bh + 3, 2], [x - r + 1 - bw, y + r - 3, 2], [x + r + 7, y - r - bh - 1, 0], [x + r + 7, y + r + 1, 0], [x + r + 11, y - bh / 2, 0], [x - r - 11 - bw, y - bh / 2, 2], [x - bw / 2, y + r + 8, 1], [x - bw - 2, y + r + 8, 2], [x + 2, y + r + 8, 0]]; if (w.side < 0) spot.unshift(spot.splice(1, 1)[0]);
    for (const [a, c, al] of spot) { const q = [a - 2, c, a + bw + 2, c + bh]; if (q[0] < L + 1 || q[2] > W - 2 || q[1] < T - 12 || q[3] > B - 2 || busy.some((z) => q[0] < z[2] && q[2] > z[0] && q[1] < z[3] && q[3] > z[1])) continue; busy.push(q);
      return w.say.map((t, i) => '<text class="t ' + (b && !i ? 'b ' : '') + (i ? 'q ' : '') + w.cls + '" x="' + px(al === 0 ? a : al === 1 ? a + bw / 2 : a + bw) + '" y="' + px(c + lh * i + 11.5) + '" text-anchor="' + ['start', 'middle', 'end'][al] + '">' + t + '</text>').join(''); }
    return ''; };
  const big = words.filter((w) => w.r > 5); big.forEach((w) => { top = circle(w.at[0], w.at[1], 11, 'halo') + top; });
  const said = words.sort((a, b) => b.must - a.must).map(lay).join('');
  box.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + o.alt + '"><defs><clipPath id="in"><rect x="' + (L - 1) + '" y="' + (T - 12) + '" width="' + (R - L + 12) + '" height="' + (B - T + 18) + '"/></clipPath></defs>' + g + '<g clip-path="url(#in)">' + mid + top + '</g>' + said + '<g id="peek"></g></svg>';
  box.classList.toggle('pick', !!o.onpick); map = {hit, o, W, H};
}
/* the height that keeps filters, chart and answer on one screen */
const room = () => { const y = $('plot').getBoundingClientRect().top + scrollY; return innerWidth <= 1000 ? Math.round(Math.max(330, Math.min(innerWidth * .95, 520))) : Math.round(Math.max(380, Math.min(innerHeight - y - 22, 660))); };

/* ---------- tab 1: performance */
const lim = (o) => (!S.t || o[2] <= S.t) && (!S.v || o[0] >= S.v);
const meets = (p) => lim(p.s) && (!p.r || lim(p.r));   // a prediction counts only if a measurement does not contradict it
function frontier(P, x, y, src = 's') {
  const g = (p) => { const v = val(x, p, p[src]); return M[x].up ? v : 1 / v; }, out = [];
  for (const p of P.slice().sort((a, b) => val(y, b, b[src]) - val(y, a, a[src]) || g(b) - g(a))) if (!out.length || g(p) > g(out[out.length - 1]) * SAME) out.push(p);
  return out;
}
function perf() {
  const y = yKey(), x = S.x === y ? 'c' : S.x, rk = y === 'thr' ? 'thr' : hasOut(S.m) ? 'out' : 'thr', all = D.pts.filter((p) => cfg[p.k].m === S.m), can = (p) => [x, y, rk].every((m) => { const v = val(m, p, p.s); return v !== null && v !== undefined; });
  const pool = all.filter((p) => can(p) && (!S.c || p.c === S.c) && (!S.g || cfg[p.k].g <= S.g)), inn = pool.filter(meets), top = (P) => P.reduce((a, b) => (!a || val(rk, b, b.s) > val(rk, a, a.s) ? b : a), null), best = top(inn);
  let cur = best; if (S.k) { const mine = pool.filter((p) => slug(cfg[p.k]) === S.k); cur = mine.find((p) => p.c === S.at) || top(mine.filter(meets)) || mine.reduce((a, b) => (!a || b.s[2] < a.s[2] ? b : a), null); if (!cur) { S.k = ''; S.at = 0; cur = best; } }
  const F = (y === 'thr' || y === 'out') && x !== 'c' ? frontier(inn, x, y) : [], left = all.filter((p) => !can(p) && (!S.c || p.c === S.c) && (!S.g || cfg[p.k].g <= S.g));
  return {x, y, rk, all, pool, inn, best, cur, F, left, mine: cur ? pool.filter((p) => p.k === cur.k).sort((a, b) => a.c - b.c) : []};
}
const roofAt = (p) => (D.roof.find((r) => r.k === p.k && r.c === p.c) || {}).o, roofs = (k) => D.roof.filter((r) => r.k === k && (!S.c || r.c === S.c));
function perfBar() {
  const P = D.pts.filter((p) => cfg[p.k].m === S.m), uniq = (f) => [...new Set(P.map(f))].sort((a, b) => a - b), any = [0, tr('Any', '不限')];
  $('bar').innerHTML = plain(tr('Platform', '平台'), PLATFORMS[0]) + field('m', tr('Model', '模型'), D.models.map((m) => [m.id, m.name]), S.m) + plain(tr('Workload', '负载'), tr(...LOADS[0])) + '<span class="split"></span>'
    + field('c', tr('Sessions at once', '同时的会话数'), [any, ...uniq((p) => p.c).map((v) => [v, fixed(v, 0)])], S.c) + field('g', tr('GPUs', '卡数'), [any, ...uniq((p) => cfg[p.k].g).map((v) => [v, tr(v === 1 ? '1' : v + ' or fewer', v === 1 ? '1' : '不超过 ' + v)])], S.g)
    + field('t', tr('First token within (P90)', '首 token 不超过（P90）'), firsts(), S.t) + field('v', tr('Speed per user at least (P90)', '每个用户速度不低于（P90）'), [any, ...[20, 50, 100, 150, 200, 300].map((v) => [v, v + tr(' tokens/s', ' token/秒')])], S.v);
}
function perfHead(V) {
  const ys = [...(hasOut(S.m) ? ['out', 'thr'] : ['thr']), 'int90', 'ttft', 'e2e'], xs = ['int90', 'int50', 'ttft', 'e2e', 'c'];
  $('axes').innerHTML = select('y', ys.map((m) => [m, word(m)]), V.y, tr('Vertical axis', '纵轴')) + '<span class="dim">' + tr('against', '对') + '</span>' + select('x', xs.filter((m) => m !== V.y).map((m) => [m, word(m)]), V.x, tr('Horizontal axis', '横轴'));
  $('log').checked = !!S.log; $('log-l').hidden = false;
  const line = (cls, mark) => '<svg width="34" height="12" aria-hidden="true" class="plot" style="margin:0">' + '<path d="M1 6H33" class="' + cls + '"/>' + mark + '</svg>', on = (k, t, s) => '<button type="button" data-show="' + k + '" aria-pressed="' + SHOW[k] + '">' + s + t + '</button>';
  $('legend').innerHTML = '<span>' + line('sim', circle(17, 6, 4.4, 'rs')) + tr('Compass, predicted', 'Compass 预测') + '</span>' + on('hw', tr('Hardware, measured', '真机实测'), line('hw', circle(17, 6, 4.4, 'rh'))) + (V.cur && !roofs(V.cur.k).length ? '<span class="how">' + tr('No roofline for this setup', '这个方案没有 roofline') + '</span>' : on('roof', tr('Roofline, hardware limit', 'Roofline，硬件上限'), line('roof', diamond(17, 6, 'rr'))))
    + (V.F.length > 1 ? on('front', tr('Best trade-offs', '最优折中'), '<svg width="34" height="12" aria-hidden="true"><path d="M6 6H28" stroke="var(--shoal-2)" stroke-width="11" stroke-linecap="round"/></svg>') : '') + '<span class="how">' + tr('Pale: outside your limits', '浅色：不满足条件') + '</span>';
}
const bare = (k) => (k ? [k] : []);
function perfChart(V) {
  const by = new Map(), P = (p) => ({...p, r: SHOW.hw ? p.r : null, dim: !meets(p)}), cur = V.cur, one = !!S.c; V.pool.forEach((p) => { if (!by.has(p.k)) by.set(p.k, []); by.get(p.k).push(p); });
  const series = [...by].map(([k, a]) => { const mine = cur && cur.k === k, pts = a.sort((m, n) => m.c - n.c).map((p) => { const q = P(p); q.src = p;
    if (p === cur) Object.assign(q, {big: true, bold: true, must: 9, dim: false, say: [tag(cfg[k]), sessions(p.c)]});
    else if (one) Object.assign(q, {must: V.F.includes(p) ? 5 : p.dim ? 1 : 3, say: [tag(cfg[k])], cls: q.dim ? 'q' : ''});
    else if (mine && V.mine.length > 1) Object.assign(q, {must: 4, say: [fixed(p.c, 0)], cls: 'q'});
    else if (SHOW.front && V.F.includes(p)) Object.assign(q, {must: 5, say: [short(cfg[k]) + comma() + fixed(p.c, 0)]});
    return q; });
    if (cur && mine) pts.forEach((q) => { if (q.src !== cur && q.dim) q.say = null; });
    if (mine && SHOW.roof) { roofs(k).filter((r) => lim(r.o) || r.c === cur.c).forEach((r) => { let q = pts.find((p) => p.c === r.c); if (!q) pts.push(q = {c: r.c, k});
      Object.assign(q, {o: r.o, dimO: !lim(r.o), farO: Math.abs(Math.log(r.c / cur.c)), sayO: [tr('Roofline, ' + sessions(r.c), 'Roofline，' + sessions(r.c))]}); }); }
    return {id: k, cls: mine ? 'hot' : 'ctx', pts: pts.sort((m, n) => m.c - n.c)}; });
  const shade = V.x === 'ttft' && S.t ? {v: S.t, t: tr('First token too late', '首 token 太慢')} : V.x === 'int90' && S.v ? {v: S.v, below: true, t: tr('Too slow for each user', '每个用户太慢')} : null;
  draw({H: room(), x: V.x, y: V.y, loose: one, lx: M[V.x].log, ly: S.log || M[V.y].log, series, front: SHOW.front ? V.F : null, shade, onpick: pickPoint, tip: perfTip,
    alt: tr(word(V.y) + ' against ' + word(V.x) + ' for ' + modelOf(S.m).name + ', ' + V.pool.length + ' results. The table view has the same numbers.', modelOf(S.m).name + '：' + word(V.y) + '对' + word(V.x) + '，共 ' + V.pool.length + ' 个结果。表格里有同样的数字。')});
}
function pickPoint(h) { if (!h.p.s) return; S.k = slug(cfg[h.s.id]); S.at = h.p.c; render('point'); }
const rowsOf = (p, rk) => [rk, 'int90', 'ttft', 'e2e'].filter((m) => p.s && p.s[M[m].i] !== null && p.s[M[m].i] !== undefined);
function perfTip(h) {
  const u = cfg[h.s.id], p = h.p, o = D.roof.find((r) => r.k === h.s.id && r.c === p.c), src = p.src || p, rk = yKey() === 'thr' ? 'thr' : hasOut(S.m) ? 'out' : 'thr', cols = [src.s && [src.s, 'Compass'], src.r && [src.r, tr('Hardware', '真机')], o && h.s.cls === 'hot' && [o.o, 'Roofline']].filter(Boolean);
  return '<b>' + setup(u) + '</b><br>' + layout(u) + comma() + gpus(u.g) + comma() + sessions(p.c) + '<table><tr><td></td>' + cols.map((c) => '<th>' + c[1] + '</th>').join('') + '</tr>' + [rk, 'int90', 'ttft'].map((m) => '<tr><td>' + word(m, 'row') + '</td>' + cols.map((c) => '<td>' + (c[0][M[m].i] === null || c[0][M[m].i] === undefined ? '–' : M[m].f(c[0][M[m].i])) + '</td>').join('') + '</tr>').join('') + '</table>' + (src.s && !meets(src) ? '<p>' + tr('Outside your limits', '不满足条件') + '</p>' : '');
}
function perfSide(V) {
  const p = V.cur, ks = [...new Set(V.pool.map((q) => q.k))].sort((a, b) => cfg[a].g - cfg[b].g || (cfg[a].p && cfg[b].p ? cfg[a].p[0] - cfg[b].p[0] : 0)), grp = (t, f) => { const a = ks.filter(f); return a.length ? '<optgroup label="' + t + '">' + a.map((k) => option(slug(cfg[k]), tag(cfg[k]) + (cfg[k].s ? '' : comma() + layout(cfg[k])), S.k)).join('') + '</optgroup>' : ''; };
  let h = '<div class="f one"><label for="k">' + tr('Setup', '方案') + '</label><span class="sel"><select id="k">' + option('', tr('Best within your limits', '满足条件的最好方案'), S.k) + grp(tr('Single instance', '单实例'), (k) => cfg[k].s) + grp(tr('Prefill and decode apart', 'prefill 与 decode 分离'), (k) => !cfg[k].s) + '</select></span></div>';
  if (!p) return h + none(V);
  const u = cfg[p.k], o = SHOW.roof ? roofAt(p) : null, r = p.r, out = (v) => [[!S.t || v[2] <= S.t, () => tr('the first token takes ', '首 token 要 ') + secs(v[2])], [!S.v || v[0] >= S.v, () => tr('each user gets ' + speed(v[0]) + ' tokens/s', '每个用户只有 ' + speed(v[0]) + ' token/秒')]].filter((a) => !a[0]).map((a) => a[1]());
  h += '<div><h2>' + setup(u) + '</h2><p>' + gpus(u.g) + comma() + tr(sessions(p.c) + (p.c > 1 ? ' at once' : ''), (p.c > 1 ? '同时 ' : '') + sessions(p.c)) + '</p></div>' + squares(u);
  if (!meets(p)) { const a = out(p.s), b = r ? out(r) : []; h += '<p class="warn small">' + tr('Outside your limits: ', '不满足条件：') + (a.length ? a.join(tr(' and ', '，')) + tr(' in the prediction', '（预测）') : '') + (a.length && b.length ? tr('; ', '；') : '') + (b.length ? b.join(tr(' and ', '，')) + tr(' on hardware', '（真机）') : '') + tr('.', '。') + '</p>'; }
  const rows = rowsOf(p, V.rk), th = (cls, t) => '<th><svg class="key plot" viewBox="0 0 22 6" style="margin:0 0 3px auto" aria-hidden="true"><path d="M1 3H21" class="' + cls + '"/></svg>' + t + '</th>';
  h += '<table class="nums' + (o ? ' four' : '') + '"><thead><tr><th class="hd">' + tr('tokens/s', 'token/秒') + '</th>' + th('sim', 'Compass') + (r ? th('hw', tr('Hardware', '真机')) + '<th>' + tr('Off by', '相差') + '</th>' : '<th>' + tr('Hardware', '真机') + '</th>') + (o ? th('roof', 'Roofline') : '') + '</tr></thead><tbody>'
    + rows.map((m, i) => { const k = M[m].i, a = p.s[k], b = r && r[k], z = o && o[k]; return '<tr><th>' + word(m, 'row') + '<small>' + word(m, 'sub') + '</small></th><td><b>' + M[m].f(a) + '</b></td>' + (r ? '<td>' + (b === null ? '–' : M[m].f(b)) + '</td><td class="off">' + (b === null ? '–' : pct((a / b - 1) * 100)) + '</td>' : i ? '' : '<td class="none" rowspan="' + rows.length + '">' + tr('Not run yet', '尚未实测') + '</td>') + (o ? '<td class="rf">' + (z === null || z === undefined ? '–' : M[m].f(z)) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table>';
  if (p.store) h += '<p class="small dim">' + tr('In this hardware run the shared KV store failed reads, which delayed the first token.', '这次真机运行里共享 KV 存储读取失败，首 token 因此变慢。') + '</p>';
  if (p.cal) h += '<p class="small dim">' + tr('This hardware run also served to fit the simulation, so it is not an independent check.', '这次真机数据也用来拟合过仿真参数，不能算独立验证。') + '</p>';
  if (V.mine.length > 1) h += '<div class="at" role="group" aria-label="' + tr('Sessions at once', '同时的会话数') + '"><span>' + tr('Sessions', '会话数') + '</span>' + V.mine.map((q) => '<button type="button" id="at-' + q.c + '" data-at="' + q.c + '" aria-pressed="' + (q === p) + '">' + fixed(q.c, 0) + '</button>').join('') + '</div>';
  const i = V.F.indexOf(p); if (V.F.length > 1) { if (i < 0) h += '<p class="small"><button type="button" class="linkish" id="home">' + tr('Back to the best within your limits: ', '回到满足条件的最好方案：') + tag(cfg[V.best.k]) + '</button></p>';
    else h += '<div class="step"><button type="button" id="less" data-to="' + (i - 1) + '"' + (i ? '' : ' disabled') + '>← ' + tr('More per GPU', '每卡更多') + '</button><button type="button" id="more" data-to="' + (i + 1) + '"' + (i < V.F.length - 1 ? '' : ' disabled') + '>' + (M[V.x].up ? tr('Faster per user', '每人更快') : V.x === 'ttft' ? tr('Earlier start', '首 token 更早') : tr('Done earlier', '更早完成')) + ' →</button></div>'; }
  h += '<p class="small dim">' + tr('Run with ', '配置：') + [u.sp, modelOf(S.m).kv].filter(Boolean).join(comma()) + tr('. ', '。') + leftNote(V) + '</p>';
  return h;
}
const leftNote = (V) => { if (!V.left.length) return ''; const n = [...new Set(V.left.map((p) => tag(cfg[p.k])))].join(tr(' and ', '、')); return V.y === 'thr' || V.rk === 'thr' ? tr(n + ' are published in output tokens only and are not in this chart.', n + ' 只公布了输出 token，不在这张图里。') : tr(n + ' have no published value for this axis.', n + ' 没有公布这个指标。'); };
function none(V) {   // nothing meets the limits: say what comes closest and offer to loosen one of them
  const far = (o) => Math.max(S.t ? o[2] / S.t : 0, S.v ? S.v / o[0] : 0), miss = (p) => Math.max(far(p.s), p.r ? far(p.r) : 0), n = V.pool.reduce((a, b) => (!a || miss(b) < miss(a) ? b : a), null), u = n && cfg[n.k], v = n && n.r && far(n.r) > far(n.s) ? n.r : n && n.s;
  return '<div><h2>' + tr('Nothing here meets these limits', '没有方案能满足这些条件') + '</h2>' + (n ? '<p>' + tr('Closest is ' + tag(u) + ' at ' + sessions(n.c) + ': first token after ' + secs(v[2]) + ', ' + speed(v[0]) + ' tokens/s for each user.', '最接近的是 ' + tag(u) + '、' + sessions(n.c) + '：首 token ' + secs(v[2]) + '，每个用户 ' + speed(v[0]) + ' token/秒。') + '</p>' : '<p>' + tr('No setup was tested with these filters.', '这些条件下没有测过的方案。') + '</p>') + '</div><div class="relax">'
    + ([['t', 'Drop the first-token limit', '去掉首 token 限制'], ['v', 'Drop the speed limit', '去掉速度限制'], ['g', 'Allow more GPUs', '允许更多卡'], ['c', 'Any number of sessions', '不限会话数']].filter(([k]) => helps(k)).map(([k, en, zh]) => '<button type="button" id="r-' + k + '" data-relax="' + k + '">' + tr(en, zh) + '</button>').join('') || '<button type="button" id="r-all" data-relax="t c g v">' + tr('Clear all limits', '清除全部条件') + '</button>') + '</div>';
}
const helps = (k) => { const o = S[k]; if (!o) return false; S[k] = 0; const n = perf().inn.length; S[k] = o; return n > 0; };   // only a button that leads to a result is offered
function perfTable(V) {   // * and † are explained above the table, see tableHead
  const cols = [V.rk, 'int90', 'ttft'], hd = (m) => '<th class="g" colspan="3">' + word(m, 'row') + ' <small>' + word(m, 'sub') + '</small></th>', mark = (p, m) => (p.cal && m === cols[0] ? '<i class="mk">*</i>' : p.store && m === 'ttft' ? '<i class="mk">†</i>' : '');
  return '<table class="pin"><thead><tr><th rowspan="2">' + tr('Setup', '方案') + '</th><th rowspan="2" class="tx">' + tr('Layout', '并行方式') + '</th><th rowspan="2">' + tr('GPUs', '卡数') + '</th><th rowspan="2">' + tr('Sessions', '会话数') + '</th>' + cols.map(hd).join('') + '</tr><tr>' + cols.map(() => '<th class="g">Compass</th><th>' + tr('Hardware', '真机') + '</th><th>' + tr('Off by', '相差') + '</th>').join('') + '</tr></thead><tbody>'
    + V.pool.slice().sort((a, b) => meets(b) - meets(a) || val(V.rk, b, b.s) - val(V.rk, a, a.s)).map((p) => { const u = cfg[p.k]; return '<tr class="' + (meets(p) ? '' : 'off') + (p === V.cur ? ' cur' : '') + '"><td><button type="button" class="linkish" data-row="' + slug(u) + '|' + p.c + '">' + short(u) + '</button></td><td class="tx">' + layout(u) + '</td><td>' + u.g + '</td><td>' + fixed(p.c, 0) + '</td>'
      + cols.map((m) => { const k = M[m].i, a = p.s[k], b = p.r ? p.r[k] : null; return '<td class="g">' + M[m].f(a) + '</td><td>' + (b === null ? '–' : M[m].f(b) + mark(p, m)) + '</td><td>' + (b === null ? '–' : pct((a / b - 1) * 100)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
}
/* the line above a table: what it holds, and what its marks mean */
function tableHead(V) {
  const one = (f, t) => { const v = [...new Set(V.q.set.flatMap((s) => s.pts.map((p) => f(s, p))))]; return v.length === 1 ? comma() + t(v[0]) : ''; }, note = [];
  $('axes').innerHTML = '<b>' + modelOf(S.m).name + (V.q ? one((s, p) => p.c, sessions) + one((s) => s.g, gpus) : '') + '</b>'; $('log-l').hidden = true;
  if (V.pool) { if (V.pool.some((p) => p.cal)) note.push('<b>*</b> ' + tr('also used to fit the simulation', '也用来拟合过仿真参数')); if (V.pool.some((p) => p.store)) note.push('<b>†</b> ' + tr('the shared KV store failed reads in this run', '这次运行里共享 KV 存储读取失败')); if (V.pool.some((p) => !meets(p))) note.push(tr('Grey rows: outside your limits', '灰色的行：不满足条件')); }
  else if (V.q.set.some((s) => RIVAL[s.o])) note.push(tr('Load balancing and early hand-over bring no gain over the default, so the pick keeps the default.', '负载均衡选项和提前交接与默认设置相比没有提升，所以选中的方案保留默认。'));
  else if (V.kind === 'store') note.push(tr('Grey rows: collapsed, too many requests waiting', '灰色的行：已经崩溃，请求排队过多')); else if (V.kind === 'roof' && S.t) note.push(tr('Grey rows: first token over the limit', '灰色的行：首 token 超过限制'));
  $('legend').innerHTML = note.map((t) => '<span class="how">' + t + '</span>').join(''); $('legend').hidden = !note.length;
}

/* ---------- tab 2: configuration search */
const KINDS = {few: ['Fewer GPUs for the same service', '同样的服务，少用几张卡'], ratio: ['How many prefill and decode instances', 'prefill 和 decode 各要几个实例'], decode: ['Two layouts for decode', '两种 decode 布局'], store: ['What holds a deployment back', '找出部署的瓶颈'], roof: ['Rank layouts by roofline alone', '只用 roofline 给布局排序']};
const RIVAL = {least_tokens: ['least_tokens balancing', 'least_tokens 均衡'], round_robin: ['round_robin balancing', 'round_robin 均衡'], prefix_spread: ['prefix_spread balancing', 'prefix_spread 均衡'], 'early handoff': ['early hand-over', '提前交接']};
const STAGE = {now: ['Today', '现在的系统'], s800: ['Repaired, 800 GiB', '修好后，800 GiB'], s848: ['Repaired, 848 GiB', '修好后，848 GiB'], s1024: ['Repaired, 1,024 GiB', '修好后，1,024 GiB'], s1152: ['Repaired, 1,152 GiB', '修好后，1,152 GiB'], ptok08: ['faster prefill too', '再加快 prefill'], sl05: ['faster store loads too', '再加快存储读取'], combo: ['both faster', '两样都加快']};
function find() {
  const mine = Q.filter((q) => q.m === S.m), kinds = [...new Set(mine.map((q) => q.kind))], kind = kinds.includes(S.q) ? S.q : kinds[0], same = mine.filter((q) => q.kind === kind), q = same.find((z) => z.c === S.qc) || same[same.length > 1 && kind === 'few' ? 1 : 0];
  return {q, kind, kinds, same, x: kind === 'decode' || kind === 'store' ? 'c' : S.qx === 'ttft' || S.qx === 'int90' ? S.qx : kind === 'ratio' ? 'ttft' : 'int90'};
}
const who = (s, kind) => (s.what ? tr(...STAGE[s.what]) : s.o && RIVAL[s.o] ? tr(...RIVAL[s.o]) : kind === 'few' ? (s.p[0] * s.d[0] > 1 ? short(s) + comma() : '') + layout(s) : kind === 'decode' ? s.d[2] + (s.o ? ' + ' + s.o : '') : short(s) + comma() + gpus(s.g));
const nick = (s, q) => short(s) + (s.s || q.set.every((z) => z.s || z.d[2] === s.d[2]) ? '' : ' ' + s.d[2]);   // names of the roofline searches: 1P1D DEP8
/* what each roofline search shows. vs = the two layouts compared below the text; R = their loads that still answer in time: [sessions, change per GPU, speed, first token in %] */
const about = (v) => { const a = v.map((x) => Math.round(Math.abs(x))), lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? lo + '%' : tr(lo + '% to ' + hi + '%', lo + '%–' + hi + '%'); };
const ROOF = {
  dsv41: {vs: ['1P1D DEP8', '1P2D DEP4'], h: ['One big decode beats two small ones', '一个大的 decode 胜过两个小的'], th: ['One DEP8 decode<br>against two DEP4', '一个 DEP8 decode，<br>与两个 DEP4 相比'],
    p: (R) => tr('On the same 12 GPUs, one 8-GPU decode instance with DEP8 is ' + about(R.map((r) => r[2])) + ' faster for each user than two with DEP4, and gives slightly more per GPU. From 512 sessions on, the first token comes a little later.', '同样 12 张卡，一个 8 卡 DEP8 的 decode 实例比两个 4 卡 DEP4 让每个用户快 ' + about(R.map((r) => r[2])) + '，每卡产出也略多。512 个会话起，首 token 稍晚一点。')},
  m31: {vs: ['1P1D TP4', '1P1D DEP4'], h: ['TP4 for decode, and watch prefill', 'decode 用 TP4，留意 prefill'], th: ['TP4 + indexer CP4<br>against DEP4', 'TP4 + indexer CP4，<br>与 DEP4 相比'],
    p: () => tr('Up to 16 sessions, TP4 with indexer CP4 beats DEP4 on all three counts. At 64 it gives a little more per GPU, but the first token comes later. At 128, only the setup with two prefill instances still answers in time.', '16 个会话以内，TP4 + indexer CP4 三项都比 DEP4 好。到 64 个会话，每卡仍多产出一点，但首 token 更晚。到 128 个会话，只有两个 prefill 实例的方案还能及时响应。')},
  kimi: {vs: ['1P2D TP8 + DCP8', '1P1D TP8 + DCP8'], h: ['The smallest split gives the most', '最小的分离部署产出最多'], th: ['A second decode<br>against one', '两个 decode，<br>与一个相比'],
    p: (R) => { const B = R.filter((r) => r[0] >= 16); return tr('One prefill and one decode instance on 16 GPUs give the most per GPU at every load. From 16 to 64 sessions, a second decode instance makes each user ' + about(B.map((r) => r[2])) + ' faster, for ' + about(B.map((r) => r[1])) + ' less per GPU.', '16 张卡的一个 prefill 加一个 decode，在每种负载下每卡产出都最多。16 到 64 个会话时，再加一个 decode 能让每个用户快 ' + about(B.map((r) => r[2])) + '，每卡产出少 ' + about(B.map((r) => r[1])) + '。'); }},
  qwen: {vs: ['TP1', '1P1D'], h: ['One GPU is enough up to 32 sessions', '32 个会话以内，一张卡就够'], th: ['One GPU<br>against 1P1D', '单卡，<br>与 1P1D 相比'],
    p: (R) => tr('A single GPU gives about twice as much per GPU as prefill and decode apart. The cost is speed: ' + about([R[R.length - 1][2]]) + ' less for each user at 32 sessions. At 64 it is overloaded. ATOM cannot split this model yet, so the split setups exist only here.', '单卡的每卡产出大约是分离部署的两倍。代价是速度：32 个会话时，每个用户慢 ' + about([R[R.length - 1][2]]) + '。到 64 个会话它就过载了。ATOM 目前还不支持这个模型的分离部署，这些方案只存在于估算里。')},
  glm: {h: ['A 4-GPU prefill is enough up to 32 sessions', '32 个会话以内，4 卡 prefill 就够'],
    p: (R, at) => tr('One prefill and one decode instance on 8 GPUs give the most per GPU up to 32 sessions. At 64 the prefill instance falls behind and the first token takes ' + fixed(at('1P1D TP4', 64)[2], 0) + ' s. With TP8 on both sides it takes ' + secs(at('1P1D TP8', 64)[2]) + '.', '32 个会话以内，8 张卡的一个 prefill 加一个 decode 每卡产出最多。到 64 个会话，prefill 跟不上，首 token 要 ' + fixed(at('1P1D TP4', 64)[2], 0) + ' 秒。两边都用 TP8 时是 ' + secs(at('1P1D TP8', 64)[2]) + '。')}};
const full = (s) => (s.what ? (/^s\d|now/.test(s.what) ? '' : tr('Repaired, ', '修好后，')) + tr(...STAGE[s.what]) : short(s) + comma() + layout(s) + (s.o ? comma() + (RIVAL[s.o] ? tr(...RIVAL[s.o]) : s.o) : ''));
function searchBar(V) {
  $('bar').innerHTML = plain(tr('Platform', '平台'), PLATFORMS[0]) + field('m', tr('Model', '模型'), D.models.map((m) => [m.id, m.name]), S.m) + plain(tr('Workload', '负载'), tr(...LOADS[0])) + '<span class="split"></span>' + field('q', tr('Search', '寻优'), V.kinds.map((k) => [k, tr(...KINDS[k])]), V.kind)
    + (V.same.length > 1 ? field('qc', tr('Sessions at once', '同时的会话数'), V.same.map((q) => [q.c, fixed(q.c, 0)]), V.q.c) : '') + (V.kind === 'roof' ? field('t', tr('First token within (P90)', '首 token 不超过（P90）'), firsts(), S.t) : '');
}
function searchHead(V) {
  $('axes').innerHTML = V.x === 'c' ? '<b>' + word('thr') + tr(' against ', ' 对 ') + word('c') + '</b>' : '<b>' + word('thr') + '</b><span class="dim">' + tr('against', '对') + '</span>' + select('qx', ['int90', 'ttft'].map((m) => [m, word(m)]), V.x, tr('Horizontal axis', '横轴'));
  $('log-l').hidden = true; const sv = (s) => '<svg width="34" height="12" aria-hidden="true" class="plot" style="margin:0">' + s + '</svg>', ring = (c) => circle(17, 6, 4.4, c), l = (c) => '<path d="M1 6H33" class="' + c + '"/>', two = V.kind === 'decode' ? 'DEP4' : V.kind === 'store' ? tr('Today', '现在的系统') : tr('Public recipe', '公开 recipe');
  $('legend').innerHTML = V.kind === 'roof' ? '<span>' + sv('<path d="M1 6H33" stroke="var(--ctx-line)" stroke-width="1.6"/>' + ring('ring')) + tr('Roofline of one layout, from few to many sessions', '一种布局的 roofline，会话数从少到多') + '</span><span><svg width="34" height="12" aria-hidden="true"><path d="M6 6H28" stroke="var(--shoal-2)" stroke-width="11" stroke-linecap="round"/></svg>' + tr('Best trade-offs', '最优折中') + '</span><span class="how">' + tr('Pale: first token over the limit.', '浅色：首 token 超过限制。') + '</span>'
    : '<span>' + sv(l('sim') + ring('rs')) + (V.kind === 'decode' ? tr('TP4 with indexer CP4, predicted', 'TP4 + indexer CP4，预测') : V.kind === 'store' ? tr('Repaired, 1,152 GiB per pool, predicted', '修好后，每池 1,152 GiB，预测') : tr("Compass's pick, predicted", 'Compass 选出的方案，预测')) + '</span><span>' + sv('<path d="M1 6H33" stroke="var(--ink-2)" stroke-width="1.8" stroke-dasharray="7 5"/>' + ring('rb')) + two + tr(', predicted', '，预测') + '</span><span>' + sv(ring('rh')) + tr('Hardware, measured', '真机实测') + '</span><span class="how">' + (V.kind === 'store' || V.kind === 'decode' ? tr('Pale: collapsed, too many requests waiting.', '浅色：已经崩溃，请求排队过多。') : tr('Grey: the other candidates.', '灰色：其他候选。')) + '</span>';
}
function searchChart(V) {
  const {q, kind} = V, base = q.set[q.base], pick = q.set[q.pick], roof = kind === 'roof', over = (p) => (roof ? S.t && p.o[2] > S.t : p.trap || (kind === 'decode' && p.s[2] > 60)), F = roof ? frontier(q.set.flatMap((s) => s.pts.map((p) => ({...p, of: s}))).filter((p) => !over(p)), V.x, 'thr', 'o') : [];
  const b = base && base.pts[0], w = pick && pick.pts[0], series = q.set.map((s, i) => { const cls = roof ? 'ctx' : i === q.pick ? 'hot' : i === q.base ? 'base' : 'ctx', last = s.pts[s.pts.length - 1], pts = s.pts.map((p) => { const z = {...p, dim: !!over(p)}, f = roof && F.find((w) => w.of === s && w.c === p.c);
    if (roof) { if (f) Object.assign(z, {must: 5, say: [nick(s, q) + comma() + fixed(p.c, 0)]}); }
    else if (kind === 'few' || kind === 'ratio') { if (i === q.pick) Object.assign(z, {big: true, bold: true, must: 9, say: kind === 'few' ? [tr("Compass's pick", 'Compass 选出的方案'), gpus(s.g)] : [who(s, kind), i === q.base ? tr('public recipe, the best', '公开 recipe，也是最好的') : tr('most per GPU', '每卡产出最多')]}); else if (i === q.base) Object.assign(z, {bold: true, must: 8, say: [tr('Public recipe', '公开 recipe'), kind === 'few' ? gpus(s.g) : who(s, kind)]}); else if (!(s.o && [b, w].some((t) => Math.abs(p.s[0] / t.s[0] - 1) < .05 && Math.abs(p.s[1] / t.s[1] - 1) < .05))) Object.assign(z, {must: 2, say: [who(s, kind)], cls: 'q'}); }   // an option that changes nothing needs no label
    else if (p === last || (kind === 'store' && s.pts.length === 1)) Object.assign(z, {bold: i === q.pick, must: i === q.pick ? 9 : i === q.base ? 8 : 4, say: [who(s, kind)], cls: cls === 'ctx' ? 'q' : ''});
    return z; }); return {id: i, cls, line: kind !== 'few' && kind !== 'ratio', pts}; });
  const A = []; if ((kind === 'few' || kind === 'ratio') && base !== pick) { const g = (k) => pct((w[k][1] / b[k][1] - 1) * 100); A.push({from: {p: b, v: b.s}, to: {p: w, v: w.s}, t: tr(g('s') + ' predicted', '预测 ' + g('s'))}); if (b.r && w.r) A.push({hw: 1, from: {p: b, v: b.r}, to: {p: w, v: w.r}, t: tr(g('r') + ' measured', '实测 ' + g('r'))}); }
  const lx = V.x === 'ttft' ? 1 : V.x === 'c' && kind === 'decode' ? 1 : 0;
  draw({H: Math.max(300, room() - $('steps').offsetHeight), x: V.x, y: 'thr', lx, ly: 0, fit: kind === 'few' || kind === 'store', series, front: roof ? F : null, arrows: A, only: roof, shade: roof && V.x === 'ttft' && S.t ? {v: S.t, t: tr('First token too late', '首 token 太慢')} : null, tip: (h) => searchTip(h, V),
    alt: modelOf(S.m).name + tr(': ', '：') + tr(...KINDS[kind]) + tr('. The table view has the same numbers.', '。表格里有同样的数字。')});
}
function searchTip(h, V) {
  const s = V.q.set[h.s.id], p = h.p, cols = [p.s && [p.s, 'Compass'], p.r && [p.r, tr('Hardware', '真机')], p.o && [p.o, 'Roofline']].filter(Boolean);
  return '<b>' + (s.what ? full(s) : setup(s)) + '</b><br>' + (s.what ? short(s) + comma() : layout(s) + comma() + (s.o ? (RIVAL[s.o] ? tr(...RIVAL[s.o]) : s.o) + comma() : '')) + gpus(s.g) + comma() + sessions(p.c) + '<table><tr><td></td>' + cols.map((c) => '<th>' + c[1] + '</th>').join('') + '</tr>' + ['thr', 'int90', 'ttft'].map((m) => '<tr><td>' + word(m, 'row') + '</td>' + cols.map((c) => '<td>' + (c[0][M[m].i] === null ? '–' : M[m].f(c[0][M[m].i])) + '</td>').join('') + '</tr>').join('') + '</table>'
    + (p.trap ? '<p>' + tr('Collapsed: requests queue for prefill and cached prompts are pushed out.', '已崩溃：请求在 prefill 前排队，缓存的前缀被挤掉。') + '</p>' : '') + (p.st ? '<p>' + tr(fixed(p.st, 0) + ' GiB in each store pool', '每个存储池 ' + fixed(p.st, 0) + ' GiB') + '</p>' : '') + (s.runs === 1 ? '<p>' + tr('Simulated once, the finalists six times.', '只仿真了一次，入围方案各六次。') + '</p>' : '');
}
/* gain and cost of the pick against the baseline; each row: [gain | cost | same, name, Compass, hardware] */
const deal = (rows, hw, head) => '<table class="nums"><thead><tr><th class="hd">' + head + '</th><th>Compass</th><th>' + tr('Hardware', '真机') + '</th></tr></thead><tbody>' + rows.map((r, i) => '<tr><th><small>' + r[0] + '</small>' + r[1] + '</th><td><b>' + r[2] + '</b></td>' + (hw ? '<td><b>' + (r[3] || '–') + '</b></td>' : i ? '' : '<td class="none" rowspan="' + rows.length + '">' + tr('Not run yet', '尚未实测') + '</td>') + '</tr>').join('') + '</tbody></table>';
/* the search itself, one step after the other, under the chart */
const steps = (a) => { $('steps').innerHTML = '<h3>' + tr('How the search went', '寻优过程') + '</h3><ol>' + a.map((t) => '<li>' + t + '</li>').join('') + '</ol>'; $('steps').hidden = false; return ''; };
const h2p = (h, p) => '<div><h2>' + h + '</h2><p>' + p + '</p></div>';
function searchSide(V) {
  const {q, kind} = V, base = q.set[q.base], pick = q.set[q.pick], n = q.set.length, GAIN = tr('Gain', '收益'), COST = tr('Cost', '代价'), SAMEAS = tr('Unchanged', '不变');
  const ch = (a, b, i) => pct((a[i] / b[i] - 1) * 100), was_ = (t) => '<small>' + tr('from ' + t, '原来 ' + t) + '</small>', from = (a, b, f = secs) => f(a) + '</b>' + was_(f(b)) + '<b>';
  if (kind === 'few') { const b = base.pts[0], w = pick.pts[0], d = (i) => [ch(w.s, b.s, i), ch(w.r, b.r, i)];
    return h2p(tr('Two GPUs fewer, same service', '少用两张卡，服务不变'), tr('The public recipe serves ' + sessions(q.c) + ' on 12 GPUs. Prefill needs only 2 of its 4 GPUs.', '公开 recipe 用 12 张卡服务 ' + sessions(q.c) + '。prefill 的 4 张卡其实 2 张就够。')) + squares(pick, 2)
      + deal([[GAIN, tr('Throughput per GPU', '每卡吞吐'), ...d(1)], [COST, tr('First token, P90', '首 token，P90'), ...d(2)], [SAMEAS, tr('Speed per user, P90', '每个用户的速度，P90'), ...d(0)]], true, tr('Against the recipe', '与 recipe 相比'))
      + (q.c === 64 ? '<p class="small dim">' + tr("Two hardware runs of the recipe itself differ by 4% in speed, so −5% is close to run-to-run variation.", 'recipe 自己的两次真机运行速度就差 4%，所以 −5% 接近运行之间的波动。') + '</p>' : '')
      + steps([tr('Start from the public recipe.', '以公开 recipe 为基线。'), tr('Simulate ' + (n - 1) + ' other setups on CPUs' + (q.c === 64 ? ': layouts, instance counts, load balancing.' : ': layouts and instance counts.'), '在 CPU 上仿真另外 ' + (n - 1) + ' 种方案' + (q.c === 64 ? '：布局、实例数、负载均衡方式。' : '：布局和实例数。')), tr('Keep the one that gives more per GPU at the same speed.', '选出速度不变、每卡产出更多的那个。'), tr('Run it and the recipe on the same servers, one after the other.', '和 recipe 在同一组服务器上先后各跑一遍。')])
      + '<p class="small"><a href="../dsv41_pd_c32c64_search.html">' + tr('Full report (in Chinese)', '完整的寻优报告') + '</a></p>'; }
  if (kind === 'ratio') { const b = base.pts[0], w = pick.pts[0], hw = !!(b.r && w.r), less = q.set.find((s) => s.d[0] === base.d[0] && s.p[0] === base.p[0] - 1), more = q.set.find((s) => s.d[0] === base.d[0] && s.p[0] === base.p[0] + 1), tot = (s, k) => s.pts[0][k][1] * s.g, F = (s) => s.pts[0].s;
    const walk = steps([tr("Keep the recipe's layouts, DEP2 for prefill and DEP8 for decode.", '布局不变：prefill 用 DEP2，decode 用 DEP8。'), tr('Simulate ' + n + ' combinations of instance counts on CPUs.', '在 CPU 上仿真 ' + n + ' 种实例数组合。'), tr('Weigh throughput per GPU against the first token.', '同时看每卡吞吐和首 token。'), hw ? tr('Run the recipe and the pick on hardware.', 'recipe 和选出的方案都上真机。') : tr('So far only the recipe has run on hardware.', '目前只有 recipe 上过真机。')]);
    if (q.c === 768) return h2p(tr('The recipe is already the best', '现在的 recipe 就是最好的'), tr('None of the other ' + (n - 1) + ' combinations gives more per GPU at ' + sessions(q.c) + '.', sessions(q.c) + '时，另外 ' + (n - 1) + ' 种组合的每卡吞吐都不如它。')) + squares(base)
      + '<table class="nums"><thead><tr><th class="hd">' + tr('If you changed it', '如果改动') + '</th><th>' + tr('Per GPU', '每卡吞吐') + '</th><th>' + tr('First token', '首 token') + '</th></tr></thead><tbody>' + [[tr('As it is', '保持不变'), base], [tr('One prefill fewer', '少一个 prefill'), less], [tr('One prefill more', '多一个 prefill'), more]].map(([t, s]) => '<tr><th>' + t + '<small>' + gpus(s.g) + '</small></th><td><b>' + (s === base ? kilo(F(s)[1]) : ch(F(s), F(base), 1)) + '</b></td><td><b>' + secs(F(s)[2]) + '</b></td></tr>').join('') + '</tbody></table>' + walk;
    const tie = q.c === 1280, text = tie ? tr('One prefill instance fewer gives 0.1% more per GPU, which is within the simulation error. Users would wait far longer for the first token.', '少一个 prefill 实例，每卡只多 0.1%，在仿真误差之内，首 token 却要多等很久。') : tr('One prefill instance fewer gives more per GPU, but users wait about 10 s for the first token. Keep the recipe unless that is acceptable.', '少一个 prefill 实例，每卡产出更多，但首 token 要等 10 秒左右。除非能接受，否则保留 recipe。');
    return h2p(tie ? tr('A tie, with a longer wait', '打平，但要等更久') : tr('A gain with a high price', '有提升，但代价很大'), text) + squares(pick, 2)
      + deal([[GAIN, tr('Throughput per GPU', '每卡吞吐'), ch(w.s, b.s, 1), hw && ch(w.r, b.r, 1)], [COST, tr('First token, P90', '首 token，P90'), from(w.s[2], b.s[2]), hw && from(w.r[2], b.r[2])], [COST, tr('Total throughput', '总吞吐'), pct((tot(pick, 's') / tot(base, 's') - 1) * 100), hw && pct((tot(pick, 'r') / tot(base, 'r') - 1) * 100)]], hw, tr('Against the recipe', '与 recipe 相比')) + walk; }
  if (kind === 'decode') { const R = pick.pts.map((p, i) => [p, base.pts[i]]).filter(([p, b]) => p.r && b.r);
    return h2p(tr('The right order at every load', '每种负载下都排对了'), tr('Two decode layouts on the same 8 GPUs. Compass put TP4 with indexer CP4 ahead at all ' + pick.pts.length + ' loads. ' + R.length + ' of them were measured, and hardware agrees.', '同样 8 张卡，两种 decode 布局。Compass 在全部 ' + pick.pts.length + ' 种负载下都判断 TP4 + indexer CP4 更好。其中 ' + R.length + ' 种上了真机，结论一致。')) + squares(pick)
      + '<table class="nums"><thead><tr><th class="hd">' + tr('Throughput per GPU<br>against DEP4', '每卡吞吐，<br>与 DEP4 相比') + '</th><th>Compass</th><th>' + tr('Hardware', '真机') + '</th></tr></thead><tbody>' + R.map(([p, b]) => '<tr><th>' + sessions(p.c) + '</th><td><b>' + ch(p.s, b.s, 1) + '</b></td><td><b>' + ch(p.r, b.r, 1) + '</b></td></tr>').join('') + '</tbody></table>'
      + '<p class="small dim">' + tr('Speed and first token were not recorded in these hardware runs. From 140 sessions on, both layouts are overloaded: the first token takes minutes.', '这组真机运行没有记录速度和首 token。140 个会话起两种布局都过载，首 token 要等几分钟。') + '</p>'
      + '<p class="small dim">' + tr('At 32 sessions the compass advice command itself still named DEP4: a few very short requests lay outside the calibrated range of the other layout, and it does not recommend what it has to extrapolate.', '32 个会话时，compass advice 命令给出的仍是 DEP4：另一种布局有几个极短的请求超出了校准范围，需要外推的点它不推荐。') + '</p>'; }
  if (kind === 'store') { const now = base.pts[0], w = pick.pts.reduce((a, b) => (b.s[1] > a.s[1] ? b : a)), all = q.set.find((s) => s.what === 'combo').pts[0];
    return h2p(tr('Know what to repair first', '先弄清该修什么'), tr('It peaks at ' + now.c + ' sessions today. Beyond that, queued requests push cached prompts out of GPU memory, and loading them again slows it down.', '现在这个部署到 ' + sessions(now.c) + '就到顶了。再多，请求就在 prefill 前排队，缓存的前缀被挤出显存，重新加载又拖慢一切。')) + squares(pick)
      + deal([[GAIN, tr('Throughput per GPU', '每卡吞吐'), ch(w.s, now.s, 1)], [GAIN, tr('Sessions', '会话数'), from(w.c, now.c, String)], [COST, tr('Speed per user, P90', '每个用户的速度，P90'), ch(w.s, now.s, 0)], [COST, tr('First token, P90', '首 token，P90'), from(w.s[2], now.s[2])], [COST, tr('Store memory', '存储内存'), from(w.st * 4 / 1024, now.st * 4 / 1024, (v) => fixed(v, 1) + ' TiB')]], false, tr('Once repaired', '修好之后'))
      + '<p class="small dim">' + tr('It needs two fixes that do not exist yet: store loads without contention and a faster hand-over to decode. With faster loads and prefill too, ' + all.c + ' sessions would give ' + ch(all.s, now.s, 1) + '. The prediction for today\'s system is ' + ch(now.s, now.r, 1) + ' off the hardware run.', '需要两处还没有的软件修复：存储读取不再互相争用，向 decode 的交接更快。如果读取和 prefill 也加快，' + sessions(all.c) + '时收益是 ' + ch(all.s, now.s, 1) + '。对现在系统的预测与真机相差 ' + ch(now.s, now.r, 1) + '。') + '</p>'; }
  /* roofline: two layouts compared at every load that still answers in time, or the best layout at each load */
  const T = ROOF[S.m], of = (name) => q.set.find((s) => nick(s, q) === name), at = (name, c) => of(name).pts.find((p) => p.c === c).o, tr_ = (a) => tr(a[0], a[1]);
  const pair = (max) => (T.vs ? of(T.vs[0]).pts.map((p) => [p, of(T.vs[1]).pts.find((r) => r.c === p.c)]).filter(([a, b]) => b && (!max || Math.min(a.o[2], b.o[2]) <= max)).map(([a, b]) => [a.c, ...[1, 0, 2].map((i) => (a.o[i] / b.o[i] - 1) * 100)]) : []);
  const none_ = (n) => '<td class="dim" colspan="' + n + '">' + tr('none within ' + S.t + ' s', '没有方案能在 ' + S.t + ' 秒内响应') + '</td>', rows = pair(S.t), cs = [...new Set(q.set.flatMap((s) => s.pts.map((p) => p.c)))].sort((a, b) => a - b);
  const body = T.vs ? '<thead><tr><th class="hd">' + tr_(T.th) + '</th><th>' + tr('Per GPU', '每卡吞吐') + '</th><th>' + tr('Speed', '速度') + '</th><th>' + tr('First token', '首 token') + '</th></tr></thead><tbody>' + (rows.map((r) => '<tr><th>' + sessions(r[0]) + '</th>' + r.slice(1).map((v) => '<td>' + pct(v) + '</td>').join('') + '</tr>').join('') || '<tr><th></th>' + none_(3) + '</tr>')
    : '<thead><tr><th class="hd">' + tr('Sessions', '会话数') + '</th><th>' + tr('Most per GPU', '每卡产出最多') + '</th><th>' + tr('First token', '首 token') + '</th></tr></thead><tbody>' + cs.map((c) => { const w = q.set.map((s) => [s, s.pts.find((p) => p.c === c)]).filter(([, p]) => p && (!S.t || p.o[2] <= S.t)).reduce((a, b) => (!a || b[1].o[1] > a[1].o[1] ? b : a), null); return '<tr><th>' + fixed(c, 0) + '</th>' + (w ? '<td>' + nick(w[0], q) + comma() + gpus(w[0].g) + '</td><td>' + secs(w[1].o[2]) + '</td>' : none_(2)) + '</tr>'; }).join('');
  return h2p(tr_(T.h), T.p(pair(5), at)) + '<table class="nums cmp">' + body + '</tbody></table>'
    + '<p class="small dim">' + tr('Every GPU step runs at the hardware limit here, so these numbers rank layouts and do not predict results. They need no calibration, only a few minutes of GPU time to read memory sizes.', '这里 GPU 每一步都按硬件上限计时，所以这些数字只用来排序，不是对结果的预测。不需要校准，只要几分钟 GPU 时间读取显存占用。') + '</p>';
}
function searchTable(V) {
  const {q, kind} = V, roof = kind === 'roof', k = roof ? 'o' : 's', cmp = (kind === 'few' || kind === 'ratio') && q.set[q.base].pts[0], any = q.set.some((s) => s.pts.some((p) => p.r)), list = q.set.flatMap((s, i) => s.pts.map((p) => ({s, p, i}))).sort((a, b) => a.p.c - b.p.c || b.p[k][1] - a.p[k][1]);
  const G = new Set(list.map((z) => z.s.g)).size > 1, C = new Set(list.map((z) => z.p.c)).size > 1;   // a column that says the same in every row is in the line above the table instead
  return '<table><thead><tr>' + (C ? '<th>' + tr('Sessions', '会话数') + '</th>' : '') + '<th class="tx">' + tr('Setup', '方案') + '</th>' + (G ? '<th>' + tr('GPUs', '卡数') + '</th>' : '') + '<th class="g">' + (roof ? 'Roofline<br>' : 'Compass<br>') + tr('per GPU', '每卡吞吐') + '</th>' + (cmp ? '<th>' + tr('against<br>recipe', '与 recipe<br>相比') + '</th>' : '') + '<th>' + tr('speed<br>per user', '每个用户<br>的速度') + '</th><th>' + tr('first<br>token', '首<br>token') + '</th>' + (any ? '<th class="g">' + tr('Hardware<br>per GPU', '真机<br>每卡吞吐') + '</th>' + (cmp ? '<th>' + tr('against<br>recipe', '与 recipe<br>相比') + '</th>' : '<th>' + tr('off by', '相差') + '</th>') + '<th>' + tr('speed<br>per user', '每个用户<br>的速度') + '</th><th>' + tr('first<br>token', '首<br>token') + '</th>' : '') + '</tr></thead><tbody>'
    + list.map(({s, p, i}) => { const v = p[k], r = p.r, f = (m, x) => (x === null || x === undefined ? '–' : M[m].f(x)), dy = s.dy !== undefined ? s.dy : cmp ? (v[1] / cmp.s[1] - 1) * 100 : 0, pale = p.trap || (roof && S.t && v[2] > S.t); return '<tr class="' + (i === q.pick ? 'cur' : '') + (pale ? ' off' : '') + '">' + (C ? '<td>' + fixed(p.c, 0) + '</td>' : '') + '<td class="tx">' + full(s) + (p.st && !/^s\d/.test(s.what) ? ' <small>' + fixed(p.st, 0) + ' GiB</small>' : '') + (cmp && i === q.base ? ' <small>' + tr('public recipe', '公开 recipe') + '</small>' : cmp && i === q.pick ? ' <small>' + tr('picked', '选中') + '</small>' : '') + '</td>' + (G ? '<td>' + s.g + '</td>' : '') + '<td class="g">' + f('thr', v[1]) + '</td>' + (cmp ? '<td>' + (i === q.base ? '–' : pct(dy)) + '</td>' : '') + '<td>' + f('int90', v[0]) + '</td><td>' + f('ttft', v[2]) + '</td>'
      + (any ? (r ? '<td class="g">' + f('thr', r[1]) + '</td><td>' + (cmp ? (i === q.base || !cmp.r ? '–' : pct((r[1] / cmp.r[1] - 1) * 100)) : pct((v[1] / r[1] - 1) * 100)) + '</td><td>' + f('int90', r[0]) + '</td><td>' + f('ttft', r[2]) + '</td>' : '<td class="g">–</td><td>–</td><td>–</td><td>–</td>') : '') + '</tr>'; }).join('') + '</tbody></table>';
}

/* ---------- putting it on screen */
let V = null;
function render(why) {
  const a = document.activeElement && document.activeElement.id, find_ = S.tab === 'search', table = S.view === 'table'; hideTip();
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
  for (const [id, on] of [['t-perf', !find_], ['t-search', find_]]) { $(id).setAttribute('aria-selected', String(on)); $(id).tabIndex = on ? 0 : -1; } $('panel').setAttribute('aria-labelledby', find_ ? 't-search' : 't-perf');
  $('lead').textContent = find_ ? tr('How a better setup was found on CPUs, and what it gains and costs.', '怎样在 CPU 上找到更好的方案，收益多少，代价多少。') : tr('Set your limits and see the best setup. Up is more from each GPU.', '设好你的条件，看最好的方案。越往上，每张卡产出越多。');
  document.querySelectorAll('#view button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === S.view)));
  $('plot').hidden = table; $('sheet').hidden = !table; $('legend').hidden = table; $('steps').hidden = true;
  if (find_) { V = find(); searchBar(V); searchHead(V); $('side').innerHTML = searchSide(V); if (table) $('sheet').innerHTML = searchTable(V); else searchChart(V); }
  else { V = perf(); perfBar(); perfHead(V); $('lead').textContent = lead(V); $('side').innerHTML = perfSide(V); if (table) $('sheet').innerHTML = perfTable(V); else perfChart(V); }
  if (table) { tableHead(V); $('sheet').style.maxHeight = innerWidth <= 1000 ? '70vh' : Math.max(300, innerHeight - ($('sheet').getBoundingClientRect().top + scrollY) - 22 - $('steps').offsetHeight) + 'px'; $('sheet').setAttribute('aria-label', tr('All results as a table', '全部结果')); }
  else $('plot').setAttribute('aria-label', find_ ? tr('Chart', '图表') : tr('Chart. The left and right arrow keys move from result to result.', '图表。按左右方向键在各个结果之间移动。'));
  if (a && document.activeElement !== $(a) && $(a)) $(a).focus({preventScroll: true});
  if (why !== 'size') writeHash();
}
const lead = (V) => { const up = {thr: ['Up: more from each GPU.', '越往上，每张卡产出越多。'], out: ['Up: more from each GPU.', '越往上，每张卡产出越多。'], int90: ['Up: faster for each user.', '越往上，每个用户越快。'], ttft: ['Down: earlier first token.', '越往下，首 token 越早。'], e2e: ['Down: finished earlier.', '越往下，越早完成。']}[V.y], rt = {int90: ['Right: faster for each user.', '越往右，每个用户越快。'], int50: ['Right: faster for each user.', '越往右，每个用户越快。'], ttft: ['Left: earlier first token.', '越往左，首 token 越早。'], e2e: ['Left: finished earlier.', '越往左，越早完成。'], c: ['Right: more sessions at once.', '越往右，同时的会话越多。']}[V.x]; return tr(up[0] + ' ' + rt[0], up[1] + rt[1]); };

/* ---------- pointing at the chart */
const tip = $('tip'); function hideTip() { tip.hidden = true; const p = $('peek'); if (p) p.innerHTML = ''; document.querySelectorAll('.plot .ctx.hot').forEach((g) => g.classList.remove('hot')); }
function near(e, far) { const b = $('plot').firstElementChild.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = null, d = far; for (const h of map.hit) { const q = Math.hypot(h.x - x, h.y - y); if (q < d) { d = q; m = h; } } return m; }
function point(e, far = 26) {
  if (!map || $('plot').hidden) return null; const h = near(e, far); hideTip(); if (!h) return null;
  const g = document.querySelector('#plot g.ctx[data-s="' + h.s.id + '"]'); if (g) g.classList.add('hot'); $('peek').innerHTML = circle(h.x, h.y, 8.5, 'peek'); tip.innerHTML = map.o.tip(h); tip.hidden = false;
  const b = $('plot').firstElementChild.getBoundingClientRect(), w = tip.offsetWidth, t = tip.offsetHeight, x = b.left + h.x, y = b.top + h.y; tip.style.left = Math.max(8, x + 18 + w < innerWidth - 8 ? x + 18 : x - 18 - w) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - t - 8, y - t / 2)) + 'px'; return h;
}
$('plot').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') point(e); }); $('plot').addEventListener('pointerleave', hideTip); addEventListener('scroll', hideTip, {passive: true});
$('plot').addEventListener('click', (e) => { const h = map && near(e, 30); if (h && map.o.onpick && h.p.s) map.o.onpick(h); else if (h) point(e, 34); });
$('plot').tabIndex = 0; $('plot').addEventListener('keydown', (e) => {   // left and right walk through the results in the order they stand on the horizontal axis
  if (S.tab !== 'perf' || !V.cur || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault();
  const P = V.pool.slice().sort((a, b) => val(V.x, a, a.s) - val(V.x, b, b.s) || val(V.y, a, a.s) - val(V.y, b, b.s)), n = P[P.indexOf(V.cur) + (e.key === 'ArrowRight' ? 1 : -1)]; if (n) { S.k = slug(cfg[n.k]); S.at = n.c; render('point'); $('plot').focus({preventScroll: true}); } });

/* ---------- controls */
document.addEventListener('change', (e) => { const id = e.target.id, v = e.target.value; if (id === 'log') S.log = e.target.checked ? 1 : 0; else if (id === 'k') { S.k = v; S.at = 0; } else if (id === 'm') Object.assign(S, {m: v, c: 0, g: 0, k: '', at: 0, y: '', q: '', qc: 0, qx: ''}); else if (id === 'q') Object.assign(S, {q: v, qc: 0, qx: ''}); else if (['c', 'g', 't', 'v', 'qc'].includes(id)) S[id] = +v; else if (['x', 'y', 'qx'].includes(id)) S[id] = v; else return; render(); });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.lang) { if (d.lang === LANG) return; LANG = d.lang; document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : 'en'; try { localStorage.setItem('compass-lang', LANG); } catch (err) { /* no storage */ } const u = new URL(location.href); if (LANG === 'zh') u.searchParams.set('lang', 'zh'); else u.searchParams.delete('lang'); try { history.replaceState(null, '', u); } catch (err) { /* opened from disk */ } render(); }
  else if (b.id === 't-perf' || b.id === 't-search') { S.tab = b.id === 't-perf' ? 'perf' : 'search'; render(); } else if (d.view) { S.view = d.view; render(); } else if (d.show) { SHOW[d.show] = !SHOW[d.show]; render(); const n = document.querySelector('[data-show="' + d.show + '"]'); if (n) n.focus(); }
  else if (d.at) { S.k = slug(cfg[V.cur.k]); S.at = +d.at; render(); } else if (d.to) { const p = V.F[+d.to], id = b.id; S.k = slug(cfg[p.k]); S.at = p.c; render(); if ($(id) && $(id).disabled) $(id === 'less' ? 'more' : 'less').focus(); }
  else if (b.id === 'home') { S.k = ''; S.at = 0; render(); $('k').focus({preventScroll: true}); } else if (d.relax) { d.relax.split(' ').forEach((k) => { S[k] = 0; }); render(); $('k').focus({preventScroll: true}); } else if (d.row) { [S.k, S.at] = [d.row.split('|')[0], +d.row.split('|')[1]]; render(); const n = document.querySelector('[data-row="' + d.row + '"]'); if (n) n.focus({preventScroll: true}); } });
document.querySelector('[role="tablist"]').addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; S.tab = S.tab === 'perf' ? 'search' : 'perf'; render(); $(S.tab === 'perf' ? 't-perf' : 't-search').focus(); });
let tick = 0, was = innerWidth + 'x' + innerHeight; addEventListener('resize', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(() => { const n = innerWidth + 'x' + innerHeight, wider = was.split('x')[0] !== String(innerWidth); if (n === was || (innerWidth <= 1000 && !wider)) return; was = n; render('size'); }); });
addEventListener('hashchange', () => { readHash(); render('hash'); });

readHash(); render('size'); if (document.fonts) document.fonts.ready.then(() => render('size'));
})();
