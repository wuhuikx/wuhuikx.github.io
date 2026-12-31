/* Shared by index.html, cases.html and start.html: language, words and numbers, the public points in one form, tooltip. */
(() => {
'use strict';
const C = window.CP = {}, D = window.COMPASS || {}, Q = window.COMPASS_SEARCH || [], $ = (id) => document.getElementById(id);
C.lang = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
const tr = (en, zh) => (C.lang === 'zh' ? zh : en), fixed = (v, n) => v.toLocaleString('en-US', {minimumFractionDigits: n, maximumFractionDigits: n});
const pct = (v, n = 1) => { const t = fixed(Math.abs(v), n); return (+t.replace(/,/g, '') === 0 ? '' : v > 0 ? '+' : '−') + t + '%'; };
const setup = (s) => (s.s ? tr('One server', '一个服务') : tr(s.p[0] + ' prefill + ' + s.d[0] + ' decode', s.p[0] + ' 个 prefill + ' + s.d[0] + ' 个 decode'));
const row = (n, k, cls, t) => '<p><span class="set">' + ('<span class="' + cls + '">' + '<i></i>'.repeat(k) + '</span>').repeat(n) + '</span>' + (t ? '<span>' + t + '</span>' : '') + '</p>';
Object.assign(C, {$, tr, fixed, pct, setup,
  kilo: (v) => fixed(v / 1000, v >= 9995 ? 1 : 2) + 'k', speed: (v) => fixed(v, v >= 99.95 ? 0 : 1), secs: (v) => fixed(v, v >= 9.995 ? 1 : 2) + (C.lang === 'zh' ? ' 秒' : ' s'),
  sessions: (n) => tr(fixed(n, 0) + (n === 1 ? ' session' : ' sessions'), fixed(n, 0) + ' 个会话'), gpus: (n) => tr(n + (n === 1 ? ' GPU' : ' GPUs'), n + ' 张卡'),
  comma: () => tr(', ', '，'), model: (id) => D.models.find((m) => m.id === id).name, median: (a) => { const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; },
  /* a setup of the dashboard (layouts in one string) or of a search (layout per side), always as {s|p,d: [instances, GPUs each, layout], g} */
  shape: (c) => { if (c.p && c.p.length === 3) return c; const t = (c.t || '').split(' + '); return c.s ? {s: c.s.length ? c.s : [c.s, c.t], g: c.g} : {p: [...c.p, t[0]], d: [...c.d, t[1]], g: c.g}; },
  layout: (s) => (s.s ? s.s[1] : s.p[2] + ' + ' + s.d[2]) + (s.o && !C.ROUTER[s.o] ? ' + ' + s.o : ''),
  ROUTER: {least_tokens: ['least_tokens balancing', 'least_tokens 均衡'], round_robin: ['round_robin balancing', 'round_robin 均衡'], prefix_spread: ['prefix_spread balancing', 'prefix_spread 均衡'], 'early handoff': ['early hand-over', '提前交接']},
  /* GPUs as squares; freed = GPUs the other setup needed on the prefill side and this one does not */
  squares: (s, freed, bare) => '<div class="gpus">' + (s.s ? row(1, s.s[0], 'one', bare ? '' : s.s[1] + (s.o ? ' + ' + s.o : '')) : row(s.p[0], s.p[1], 'p', bare ? '' : tr('Prefill, ', 'prefill，') + s.p[2]).replace('</span></span>', '</span>' + (freed ? '<span class="gone">' + '<i></i>'.repeat(freed) + '</span>' : '') + '</span>') + row(s.d[0], s.d[1], 'd', bare ? '' : tr('Decode, ', 'decode，') + s.d[2] + (s.o && !C.ROUTER[s.o] ? ' + ' + s.o : ''))) + '</div>',
  /* change from setup b to setup p in %, k = 's' simulated or 'r' measured, i = 0 speed per user, 1 throughput per GPU, 2 first token. Where a search kept the change under the same order of requests, that one counts. */
  change: (p, b, k, i) => (!p[k] || !b[k] || p[k][i] === null || b[k][i] === null ? null : k === 's' && i < 2 && p.u.dx !== undefined && b.u && b.u.dx === 0 && b.u.dy === 0 ? (i ? p.u.dy : p.u.dx) : (p[k][i] / b[k][i] - 1) * 100),
  tip: (html, e) => { const t = $('tip'); if (!html) { t.hidden = true; return; } t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX + 16)) + 'px'; t.style.top = (e.clientY + h + 24 > innerHeight ? Math.max(8, e.clientY - h - 14) : e.clientY + 16) + 'px'; },
  copy: async (b, el) => { const done = (t) => { b.textContent = t; setTimeout(() => { b.textContent = tr('Copy', '复制'); }, 1800); };
    try { await navigator.clipboard.writeText(el.textContent); done(tr('Copied', '已复制')); } catch (err) { const r = document.createRange(); r.selectNodeContents(el); const g = getSelection(); g.removeAllRanges(); g.addRange(r); done(tr('Selected, press Ctrl+C', '已选中，按 Ctrl+C')); } },
  /* start(page): draws once, again after a language switch or a change of width */
  start: (page) => { const mark = () => document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === C.lang)));
    document.querySelector('.lang').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.lang === C.lang) return; C.lang = b.dataset.lang; document.documentElement.lang = C.lang === 'zh' ? 'zh-CN' : 'en'; try { localStorage.setItem('compass-lang', C.lang); } catch (err) { /* no storage */ }
      const u = new URL(location.href); if (C.lang === 'zh') u.searchParams.set('lang', 'zh'); else u.searchParams.delete('lang'); try { history.replaceState(null, '', u); } catch (err) { /* opened from disk */ } mark(); page('lang'); });
    mark(); page('first'); let seen = innerWidth, wait = 0; addEventListener('resize', () => { if (innerWidth === seen) return; seen = innerWidth; clearTimeout(wait); wait = setTimeout(() => page('size'), 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => page('fonts')); }});

/* every simulated, measured or limit point of one model, each setup at each load once: {id, c, u: setup, s, r, o, q, i, base, pick, runs, what, late} with s, r, o = [P90 tokens/s per user, tokens/s per GPU, P90 first token in s] */
C.points = (m) => {
  const all = new Map(), key = (u, c, what) => (u.s ? u.s.join(' ') : u.p.join(' ') + '|' + u.d.join(' ')) + '|' + (u.o || '') + '|' + (what && what !== 'now' ? what : '') + '|' + c, full = (v) => v && v[0] !== null && v[1] !== null && v[2] !== null;
  Q.filter((q) => q.m === m && q.kind !== 'roof').forEach((q) => q.set.forEach((u, i) => u.pts.forEach((p) => { const k = key(u, p.c, u.what), was = all.get(k); if (!was || (i === q.pick && was.i !== q.pick)) all.set(k, {id: k, c: p.c, u, s: p.s, r: p.r || null, q, i, base: q.set[q.base].pts.find((b) => b.c === p.c) || q.set[q.base].pts[0], baseSet: q.set[q.base], pick: i === q.pick, recipe: i === q.base, runs: u.runs, what: u.what, st: p.st, trap: !!p.trap}); })));
  D.pts.filter((p) => D.cfg[p.k].m === m).forEach((p) => { const u = C.shape(D.cfg[p.k]), k = key(u, p.c), was = all.get(k); if (was) { if (!was.r && p.r) was.r = p.r; was.store = p.store; } else all.set(k, {id: k, c: p.c, u, s: p.s, r: p.r || null, store: p.store}); });
  return [...all.values()].map((p) => Object.assign(p, {full: full(p.s), measured: full(p.r)}));
};
/* Nobody has computed the roofline of the DeepSeek layouts with prefill on 2 GPUs, so those points are estimates (est) until somebody does: up to 64 sessions the search showed, and hardware confirmed, that 2 prefill GPUs give the same total throughput and speed as 4,
   so the limit of the 4-GPU layout is spread over 2 GPUs fewer. 32 sessions come from half of the computed 2 + 2 deployment at 64. */
C.limits = (m) => { const all = new Map(), add = (u, c, o) => { if (o[0] === null || o[1] === null || o[2] === null) return; all.set(o.slice(0, 3).map((v) => v.toPrecision(3)).join(' '), {c, u, s: o});   // the same run can be in both files
    if (m !== 'dsv41' || !u.p || u.p[2] !== 'DEP4' || c > 64) return; const n = u.p[0] === 2 && u.d[0] === 2 ? 2 : u.p[0] === 1 ? 1 : 0; if (!n || c < n) return; const g = u.g / n - 2; all.set('est' + u.g + u.d.join() + c, {c: c / n, u: {p: [1, 2, 'DEP2'], d: [u.d[0] / n, u.d[1], u.d[2]], g}, s: [o[0], o[1] * u.g / n / g, o[2]], est: true}); };
  Q.filter((q) => q.m === m && q.kind === 'roof').forEach((q) => q.set.forEach((u) => u.pts.forEach((p) => add(u, p.c, p.o)))); D.roof.filter((p) => D.cfg[p.k].m === m).forEach((p) => add(C.shape(D.cfg[p.k]), p.c, p.o));
  return [...all.values()]; };
/* the best trade-offs: nothing else is both faster for each user and gives more per GPU. Two that differ by less than 1% in speed count as one. */
C.frontier = (pts, v = (p) => p.s, limit = 5) => { const out = []; pts.filter((p) => v(p)[2] <= limit).sort((a, b) => v(b)[1] - v(a)[1] || v(b)[0] - v(a)[0]).forEach((p) => { if (!out.length || v(p)[0] > v(out[out.length - 1])[0] * 1.01) out.push(p); }); return out; };
})();
