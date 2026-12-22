/* Дуусдаггүй сорил: бодлогыг төхөөрөмж дээр зохионо. window.LittleGen.make(түвшин 1–12, зайлсхийх төрлүүд) → little.js-ийн даалгавар (pr) + type
   Бодлого бүрийн хариу ганц байхыг зохиохдоо шалгана: нүд бүр ганц нөхцөлөөс гардаг, тэмдэг бүр ганц янз. */
(() => {
'use strict';
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), one = a => a[ri(0, a.length - 1)];
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const seqN = n => Array.from({ length: n }, (_, i) => i);
const HO = '<button class="lt-h" aria-label="Хоосон нүд">?</button>';
const N = x => `<b class="lt-num d${x % 10}">${x}</b>`, C = x => x == null ? HO : N(x), E = x => `<span class="lt-e">${x}</span>`, S = x => `<b class="lt-sg">${x}</b>`;
const FR = '🍎 🍌 🍇 🍓 🍊 🍐 🍉 🍒 🍍 🥝 🍑 🍋'.split(' ');
// Тухайн түвшний хамгийн их тоо
const top = l => [0, 6, 8, 10, 10, 12, 14, 16, 18, 20, 20, 20, 20][l];
class No extends Error {}
const need = c => { if (!c) throw new No(); };
// Нүднүүдийг ганц нөхцөлөөс нэг нэгээр нь гаргах дараалал; болохгүй бол дахин зохионо
function deduce(n, cons) {
  const known = new Set(), seq = [];
  while (seq.length < n) { const h = seqN(n).find(h => !known.has(h) && cons.some(c => c.includes(h) && c.every(x => x === h || known.has(x)))); need(h !== undefined); known.add(h); seq.push(h); }
  return seq;
}
function fill(q, cls, html, ans, keys, seq) { need(new Set(keys).size === keys.length && ans.every(a => keys.includes(a))); return { q, kind: 'fill', body: `<div class="lt-b ${cls}">${html}</div>`, keys, ans: ans.map(a => keys.indexOf(a)), seq: seq || seqN(ans.length) }; }
// Тоон товчлуур: бүх хариуг багтаасан 12 (эсвэл 18) дараалсан тоо
function nfill(q, cls, html, ans, seq) {
  const lo = Math.min(...ans), hi = Math.max(...ans), w = hi - lo < 12 ? 12 : 18; need(hi - lo < 18 && lo >= 0);
  const a = Math.max(0, hi - w + 1), b = lo, s = hi < w ? 0 : ri(a, b); return fill(q, cls, html, ans.map(x => 'n:' + x), seqN(w).map(i => 'n:' + (s + i)), seq);
}
const T = {
  eq(l) { // 7 + ? = 12 гэх мэт хоёр, гурван тэгшитгэл
    const A = []; let h = '';
    for (let i = 0; i < (l < 4 ? 2 : 3); i++) { const c = ri(3, top(l)), a = ri(1, c - 1), b = c - a, m = Math.random() < .5 ? [a, '+', b, c] : [c, '−', a, b], k = one(l < 3 ? [2, 3] : [0, 2, 3]), t = k === 3 ? 3 : k; A.push(m[t]); h += `<div>${C(t === 0 ? null : m[0])}${S(m[1])}${C(t === 2 ? null : m[2])}${S('=')}${C(t === 3 ? null : m[3])}</div>`; }
    return nfill('Дутуу тоог ол.', 'eqs', h, A);
  },
  chain(l) { // a + b − c = ?
    const A = []; let h = '';
    for (let i = 0; i < 2; i++) {
      let v = ri(1, Math.ceil(top(l) / 2)); const t = [v], n = l < 7 ? 2 : 3; let s = N(v);
      for (let k = 0; k < n; k++) { const up = v < 3 || (v < top(l) - 1 && Math.random() < .55), d = up ? ri(1, Math.min(9, top(l) - v)) : ri(1, Math.min(9, v - 1)); v += up ? d : -d; t.push(d); s += S(up ? '+' : '−') + N(d); }
      A.push(v); h += `<div>${s}${S('=')}${HO}</div>`;
    }
    return nfill('Дараалуулан бодоод хариуг нь тавь.', 'eqs' + (l < 7 ? '' : ' sm'), h, A);
  },
  pyr(l) {
    const n = l < 8 ? 3 : 4; let L = [seqN(n).map(() => ri(1, l < 5 ? 3 : l < 8 ? 5 : 3))]; while (L[0].length > 1) L.unshift(L[0].slice(1).map((b, i) => L[0][i] + b));
    need(L[0][0] <= Math.max(top(l), 8)); const all = L.flatMap((r, i) => r.map((_, c) => [i, c])), H = mix(all).slice(0, l < 3 ? 2 : l < 8 ? 3 : 5).sort((a, b) => a[0] - b[0] || a[1] - b[1]), ix = (r, c) => H.findIndex(h => h[0] === r && h[1] === c), cons = [];
    for (let r = 0; r < n - 1; r++) for (let c = 0; c <= r; c++) cons.push([ix(r, c), ix(r + 1, c), ix(r + 1, c + 1)].filter(x => x >= 0));
    return nfill('Доод хоёр тооны нийлбэр дээр нь байна. Дутууг нь ол.', 'pyr', L.map((R, r) => `<div>${R.map((x, c) => `<i>${C(ix(r, c) >= 0 ? null : x)}</i>`).join('')}</div>`).join(''), H.map(([r, c]) => L[r][c]), deduce(H.length, cons));
  },
  fruit(l) {
    const k = l < 5 ? 2 : 3, F = mix(FR).slice(0, k), hi = l < 5 ? 5 : l < 9 ? 7 : 10, V = F.map(() => ri(1, hi)), row = [];
    const put = (t, v) => { need(v > 0 && v <= 20); row.push([t, v]); };
    if (l >= 6 && Math.random() < .5) put([0, '+', 0, '+', 0], V[0] * 3); else put([0, '+', 0], V[0] * 2);
    for (let i = 1; i < k; i++) { const p = ri(0, i - 1), m = ri(0, l < 6 ? 1 : 2); if (m === 0) put([p, '+', i], V[p] + V[i]); else if (m === 1) { if (V[i] > V[p]) put([i, '−', p], V[i] - V[p]); else put([i, '+', p], V[p] + V[i]); } else put([i, '+', i, '+', p], V[i] * 2 + V[p]); }
    const R = l < 7 ? row : mix(row), ask = seqN(k);
    return nfill('Жимс бүрийн ард ямар тоо нуугдсан бэ?', 'eqs', R.map(([t, v]) => `<div>${t.map(x => typeof x === 'number' ? E(F[x]) : S(x)).join('')}${S('=')}${N(v)}</div>`).join('') + `<div class="ask">${ask.map(i => `<span>${E(F[i])}${S('=')}${HO}</span>`).join('')}</div>`, V, deduce(k, R.map(([t]) => [...new Set(t.filter(x => typeof x === 'number'))])));
  },
  signs(l) {
    const A = []; let h = ''; const n = l < 4 ? 2 : l < 9 ? 3 : 4;
    for (let i = 0; i < (n === 2 ? 3 : 2); i++) {
      const a = seqN(n).map(() => ri(1, Math.min(9, top(l) - 1))), all = seqN(2 ** (n - 1)).map(m => { let v = a[0], ok = true; const s = a.slice(1).map((x, j) => { const p = m >> j & 1; v += p ? x : -x; if (v < 0) ok = false; return p ? '+' : '−'; }); return { s, v, ok }; }), g = one(all.filter(x => x.ok)); need(g && all.filter(x => x.v === g.v).length === 1 && g.v <= top(l));
      A.push(...g.s); h += `<div>${N(a[0])}${a.slice(1).map(x => HO + N(x)).join('')}${S('=')}${N(g.v)}</div>`;
    }
    need(new Set(A).size === 2); return fill('Нэмэх үү, хасах уу? Тэмдгийг нь тавь.', 'eqs' + (n < 4 ? '' : ' sm'), h, A.map(a => 'op:' + a), ['op:+', 'op:−']);
  },
  machine(l) {
    const dbl = l >= 5 && Math.random() < .35, d = one([1, 2, 3, 4, 5].slice(0, l < 4 ? 3 : 5)) * (Math.random() < .5 ? 1 : -1), f = x => dbl ? x * 2 : x + d, hi = dbl ? Math.floor(top(l) / 2) : top(l) - Math.max(d, 0), P = mix(seqN(hi + 1).slice(Math.max(1, dbl ? 1 : -d + 1))).slice(0, 4); need(P.length === 4);
    return nfill('Шидэт машин тоог яаж өөрчилж байна вэ?', 'mach', P.map((a, i) => `<div>${N(a)}<b class="ar">➜</b><span class="lt-e">⚙️</span><b class="ar">➜</b>${i > 1 ? HO : N(f(a))}</div>`).join(''), P.slice(2).map(f));
  },
  house(l) {
    const n = ri(Math.max(5, top(l) - 5), top(l)), R = mix(seqN(n - 1).map(i => i + 1)).slice(0, l < 4 ? 3 : 4), A = []; need(R.length > 2);
    return nfill('Давхар бүрийн хоёр тоо нийлээд дээврийн тоо болно.', 'house', `<div class="roof">${N(n)}</div>` + R.map(a => { const left = Math.random() < .5; A.push(n - a); return `<div class="fl"><i>${C(left ? null : a)}</i><i>${C(left ? a : null)}</i></div>`; }).join(''), A);
  },
  scale(l) {
    const n = l < 4 ? 1 : 2, L = seqN(n).map(() => ri(1, Math.ceil(top(l) / 2))), a = ri(1, Math.ceil(top(l) / 2)), left = [...L, a], sum = left.reduce((s, x) => s + x), r = l < 3 ? [sum] : (x => [x, sum - x])(ri(1, sum - 1)); need(sum <= top(l) + 2 && r.every(x => x > 0));
    const s1 = mix([...L.map(x => N(x)), HO]), s2 = r.map(x => N(x)), sd = x => `<span>${x.map(y => `<i>${y}</i>`).join('')}</span>`;
    return nfill('Хоёр тал тэнцүү болтол ямар тоо тавих вэ?', 'scale' + (n > 1 ? ' s3' : ''), `<div class="pans">${Math.random() < .5 ? sd(s1) + sd(s2) : sd(s2) + sd(s1)}</div><svg viewBox="0 0 300 62" aria-hidden="true"><path d="M20 8H280" stroke="#17203d" stroke-width="8" stroke-linecap="round"/><path d="M150 10L122 56H178Z" fill="#ffc21a" stroke="#17203d" stroke-width="4" stroke-linejoin="round"/></svg>`, [a]);
  },
  seq(l) { // тогтмол алхам эсвэл алхам нь өсдөг
    const m = l < 4 ? 0 : ri(0, 1); let L;
    if (m === 0) { const d = ri(1, l < 4 ? 2 : l < 8 ? 3 : 5) * (Math.random() < .5 ? 1 : -1), s = d > 0 ? ri(1, 6) : ri(-5 * d, -5 * d + 5); L = seqN(6).map(i => s + d * i); }
    else { let v = ri(1, 4); L = [v]; for (let i = 1; i < 6; i++) L.push(v += i); }
    need(Math.max(...L) <= 30 && Math.min(...L) >= 0); const H = m === 0 && l > 2 ? mix([2, 3, 4, 5]).slice(0, 2).sort((x, y) => x - y) : [4, 5]; need(m || ((H[0] + H[1]) % 2 && !(H[0] === 2 && H[1] === 3))); // хоёр өөр хээ гэж уншигдахаас сэргийлнэ
    return nfill('Тоонууд яаж өөрчлөгдөж байна вэ? Дутууг нь тавь.', 'sq', `<div>${L.map((x, i) => `<i>${C(H.includes(i) ? null : x)}</i>`).join('')}</div>`, H.map(i => L[i]));
  },
  shop(l) {
    const G = mix('🍎 🍌 🍦 🍪 🍩 🧃 🍭 🍰 🎈 ⚽ 🧸 🚗'.split(' ')).slice(0, l < 6 ? 2 : 3), P = mix(seqN(l < 6 ? 5 : 8).map(i => i + 1)).slice(0, G.length), A = []; let h = `<div class="tags">${G.map((g, i) => `<span>${E(g)}${N(P[i])}</span>`).join('')}</div>`; const used = new Set();
    for (let i = 0; i < (l < 6 ? 2 : 3); i++) { const b = seqN(l < 4 ? 2 : 3).map(() => ri(0, G.length - 1)), k = b.slice().sort().join(), v = b.reduce((s, x) => s + P[x], 0); need(!used.has(k) && v <= top(l) + 4); used.add(k); A.push(v); h += `<div>${b.map(x => E(G[x])).join(S('+'))}${S('=')}${HO}</div>`; }
    return nfill('Үнийг нь хараад нийт хэд болохыг ол.', 'eqs shop', h, A);
  },
  magic(l) {
    const m = Math.floor(top(l) / 2), [a, b, c, d] = seqN(4).map(() => ri(1, m)), V = [a, b, a + b, c, d, c + d, a + c, b + d], H = mix(seqN(8)).slice(0, l < 4 ? 3 : 4).sort((x, y) => x - y), ix = x => H.indexOf(x);
    const seq = deduce(H.length, [[0, 1, 2], [3, 4, 5], [0, 3, 6], [1, 4, 7]].map(t => t.map(ix).filter(x => x >= 0)));
    return nfill('Хажуу тийш, доош нэмээд шар нүдний тоо гарна.', 'magic', V.map((x, i) => `<i class="${[2, 5, 6, 7].includes(i) ? 't' : ''}">${C(ix(i) >= 0 ? null : x)}</i>`).join(''), H.map(i => V[i]), seq);
  },
  sud(l) {
    const P = mix(one(['🍎 🍌 🍇 🍓', '🐶 🐱 🐰 🐻', '🚗 🚲 🚀 ⛵', '🐸 🦊 🐼 🐵', '🌞 🌙 ⭐ ☁️', '🍩 🍪 🍦 🍭']).split(' ')), g = one([['0123', '2301', '1032', '3210'], ['0123', '2301', '3210', '1032'], ['0123', '3210', '2301', '1032'], ['0123', '2310', '1032', '3201']]).map(r => [...r].map(Number));
    const cell = mix(seqN(16)), H = cell.slice(0, Math.min(5 + Math.floor(l / 2), 10)).sort((a, b) => a - b), un = new Set(H), at = i => g[i >> 2][i % 4], seq = [], peer = i => seqN(16).filter(j => j !== i && (i >> 2 === j >> 2 || i % 4 === j % 4 || (i >> 3 === j >> 3 && (i % 4 >> 1) === (j % 4 >> 1))));
    need(seqN(16).every(i => peer(i).every(j => at(i) !== at(j))));
    while (un.size) { const x = [...un].find(i => new Set(peer(i).filter(j => !un.has(j)).map(at)).size === 3); need(x !== undefined); un.delete(x); seq.push(H.indexOf(x)); }
    return fill('Мөр, багана, хайрцаг бүрд зураг бүр нэг удаа орно.', 'sud4', seqN(16).map(i => `<i>${H.includes(i) ? HO : E(P[at(i)])}</i>`).join(''), H.map(i => P[at(i)]), mix(P), seq);
  },
  sum(l) {
    const n = l < 4 ? 2 : 3, t = ri(Math.max(6, top(l) - 5), Math.min(20, top(l) + 2)), hi = Math.min(t - 1, 12), sol = mix(seqN(hi).map(i => i + 1)).slice(0, n - 1), r = t - sol.reduce((a, b) => a + b, 0); need(r > 0 && r <= 12 && !sol.includes(r)); sol.push(r);
    const cards = mix([...sol, ...mix(seqN(hi).map(i => i + 1).filter(x => !sol.includes(x))).slice(0, l < 4 ? 2 : 3)]); need(cards.length === n + (l < 4 ? 2 : 3));
    if (n === 3) need(!cards.some((a, i) => cards.some((b, j) => j > i && a + b === t))); // гурван карт заавал хэрэгтэй
    return { q: 'Нийлээд яг ийм тоо болох картуудыг дар.', kind: 'sum', e: one(['🚀', '🎒', '🚂', '🛒']), target: t, cards, sol: sol.map(x => cards.indexOf(x)) };
  },
  hop(l) {
    let v = ri(1, 10); const start = v, steps = [], path = [];
    for (let i = 0; i < (l < 3 ? 2 : 3 + (l > 5)); i++) { const o = seqN(10).map(x => x + 1 - v).filter(d => Math.abs(d) > 1 && (!steps.length || Math.sign(d) !== Math.sign(steps[i - 1]) || Math.random() < .3)); need(o.length); const d = one(o); steps.push(d); path.push(v += d); }
    return { q: 'Тэмдгийг нь хараад үсрүүлээрэй: хаана буух вэ?', kind: 'hop', who: one(['🐸', '🐰', '🦘']), start, steps, top: 10, path };
  },
  trail(l) {
    const w = l < 4 ? 4 : 5, step = (l < 3 ? 1 : l < 6 ? 2 : ri(2, l < 9 ? 3 : 5)) * (Math.random() < .5 ? 1 : -1), k = Math.min(l < 4 ? 7 : 9, 1 + Math.floor((l < 9 ? 24 : 36) / Math.abs(step))), nb = c => [c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w < w * w ? c + w : -1].filter(x => x >= 0), p = [ri(0, w * w - 1)];
    while (p.length < k) { const o = nb(p[p.length - 1]).filter(x => !p.includes(x)); need(o.length); p.push(one(o)); }
    const s0 = ri(1, 4), vals = seqN(k).map(i => step > 0 ? s0 + step * i : s0 - step * (k - 1 - i)), V = Array(w * w).fill(null), lo = Math.min(...vals), hi = Math.max(...vals); p.forEach((c, i) => { V[c] = vals[i]; }); V.forEach((x, i) => { if (x === null) V[i] = ri(Math.max(1, lo - 1), hi + 1); });
    need(p.slice(1).every((c, i) => nb(p[i]).filter(x => V[x] === vals[i + 1]).length === 1));
    const [who, goal] = one([['🐶', '🦴'], ['🐱', '🥛'], ['🐭', '🧀'], ['🐰', '🥕'], ['🐵', '🍌'], ['🐝', '🌻'], ['🐻', '🍯']]); return { q: 'Эхний тооноос тэмдгийнх нь дагуу алхаж очоорой.', kind: 'trail', who, goal, w, step, cells: V, path: p };
  }
};
// Төрөл бүр аль түвшингээс эхлэх, хэзээ хэтэрхий амархан болох
const RANGE = { eq: [1, 12], house: [1, 7], hop: [1, 6], scale: [1, 12], signs: [1, 12], sum: [1, 12], machine: [2, 12], seq: [2, 12], pyr: [2, 12], fruit: [2, 12], trail: [2, 12], chain: [3, 12], shop: [3, 12], magic: [3, 12], sud: [3, 12] };
function make(level, avoid = []) {
  const l = Math.max(1, Math.min(12, level)), ok = Object.keys(RANGE).filter(t => l >= RANGE[t][0] && l <= RANGE[t][1]), L = ok.filter(t => !avoid.includes(t));
  return build(one(L.length ? L : ok), l);
}
function build(type, l) {
  for (let i = 0; i < 4000; i++) { try { return { ...T[type](l), type }; } catch (e) { if (!(e instanceof No)) throw e; } }
  throw new Error('LittleGen ' + type + ' ' + l);
}
window.LittleGen = { make, build, RANGE, MAX: 12 };
})();
