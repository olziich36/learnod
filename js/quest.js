/* Ухааны цамхаг: мат, судоку, логикийн 17 тоглоом, 83 даалгавар, 200 од (data/quest4.json, css/quest.css).
   app.js зөвхөн #/quest, #/eq нээхэд ачаална. window.Quest.view(app, parts, st), stop(). «X-ийг ол» хэсэг (js/eq.js) энэ дэлгэцийг дундаа хэрэглэж, Quest.K-д төрлөө нэмнэ.
   Тоглоом бүр K[kind](t) → { html, act, key, hint, wrong, won, full, sol }: t.pr даалгавар, t.s төлөв (JSON), t.put(төлөв) хадгалж дахин зурна. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (Math.round(n * 100) / 100).toString().replace('.', ',');
const fmtT = n => String(Math.floor(n + 1e-6)); // цуглуулсан од: бүхлээр, доош нь
const seq = n => Array.from({ length: n }, (_, i) => i);
const clone = x => JSON.parse(JSON.stringify(x));
const WORLDS = [['math', '🔢', 'Мат', 'Тоо, тооцооны оньсого'], ['sudoku', '🧩', 'Судоку', '4×4-өөс 9×9 хүртэл'], ['logic', '🧠', 'Логик', 'Бод, ажигла, тайл']];
const MAXH = 3;
let book = null, st = null, app = null, T = null; // T: нээлттэй даалгавар

/* ================= Тор: мөр, багана, хөрш ================= */
const line = (n, i) => ({ r: Math.floor(i / n), c: i % n });
const around = (n, i) => { const { r, c } = line(n, i); return [r > 0 && i - n, r < n - 1 && i + n, c > 0 && i - 1, c < n - 1 && i + 1].filter(x => x !== false); };
const arrows = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
function move(t, e, n) {
  const d = arrows[e.key]; if (!d) return false;
  const { r, c } = line(n, t.sel ?? 0), y = r + d[0], x = c + d[1];
  if (t.sel == null) t.sel = 0; else if (y >= 0 && x >= 0 && y < n && x < n) t.sel = y * n + x;
  t.draw(); return true;
}
// Бүсийн хил дээр зузаан зураас
const edges = (n, i, same) => { const { r, c } = line(n, i); return (r && !same(i, i - n) ? ' bt' : '') + (c && !same(i, i - 1) ? ' bl' : ''); };
const pad = (list, extra = '') => `<div class="q-pad">${list.map(d => `<button data-d="${d}">${d}</button>`).join('')}${extra}<button data-d="x" aria-label="Арилгах">⌫</button></div>`;
const cls = (t, i) => (t.sel === i ? ' sel' : '') + (t.bad.includes(i) ? ' bad' : '') + (t.glow.includes(i) ? ' glow' : '');
const mini = (n, a, f = x => x) => `<div class="q-mini" style="--n:${n}">${a.map(x => `<span>${f(x)}</span>`).join('')}</div>`;

/* ---------- Нүдэнд тоо бичдэг тоглоомуудын нийтлэг хэсэг: төлөв { v: [] }, ганц шийдтэй тул pr.s-тэй тулгана ---------- */
function cells(t, given, max) {
  const { pr } = t, free = seq(pr.s.length).filter(i => given[i] == null);
  if (!t.s) t.s = { v: seq(pr.s.length).map(i => given[i] ?? null) };
  const set = (i, x) => { if (i == null || given[i] != null) return; const s = clone(t.s); s.v[i] = x; if (s.n) s.n[i] = 0; t.put(s); };
  return {
    free, set,
    // нэг оронтой бол солино, олон оронтой бол залгаж бичнэ
    type(d) {
      const i = t.sel; if (i == null) return t.say('Эхлээд хоосон нүд дээр дар.'); if (given[i] != null) return;
      if (d === 'x') return set(i, max > 9 && t.s.v[i] > 9 ? Math.floor(t.s.v[i] / 10) : null);
      if (max <= 9) return set(i, t.s.v[i] === +d ? null : +d);
      const x = (t.fresh === i ? t.s.v[i] || 0 : 0) * 10 + +d; t.fresh = i; set(i, x > max ? +d : x);
    },
    key(e, n) { if (/^\d$/.test(e.key)) { if (max > 9 || (+e.key && +e.key <= max)) this.type(e.key); return true; } if (e.key === 'Backspace' || e.key === 'Delete') { this.type('x'); return true; } return n ? move(t, e, n) : false; },
    pick(i) { t.sel = i; t.fresh = null; t.draw(); },
    wrong: () => free.filter(i => t.s.v[i] != null && t.s.v[i] !== +pr.s[i]),
    won: () => free.every(i => t.s.v[i] === +pr.s[i]),
    full: () => free.every(i => t.s.v[i] != null),
    empty: () => free.filter(i => t.s.v[i] == null)
  };
}

const K = {
  /* ---------- Судоку: энгийн, хэлбэрт (reg), диагональтай (diag) ---------- */
  sud(t) {
    const { pr } = t, n = pr.n, box = i => { const { r, c } = line(n, i); return pr.reg ? +pr.reg[i] : Math.floor(r / pr.bh) * (n / pr.bw) + Math.floor(c / pr.bw); };
    const C = cells(t, [...pr.g].map(x => +x || null), n); if (!t.s.n) t.s.n = seq(n * n).map(() => 0);
    const all = seq(n * n), U = [...seq(n).map(r => ['Энэ мөрөнд', all.filter(i => line(n, i).r === r)]), ...seq(n).map(c => ['Энэ баганад', all.filter(i => line(n, i).c === c)]), ...seq(n).map(k => [pr.reg ? 'Энэ хэлбэрт' : 'Энэ хүрээнд', all.filter(i => box(i) === k)])];
    if (pr.diag) U.push(['Энэ диагональд', seq(n).map(i => i * n + i)], ['Энэ диагональд', seq(n).map(i => i * n + n - 1 - i)]);
    const peers = all.map(i => [...new Set(U.filter(u => u[1].includes(i)).flatMap(u => u[1]))].filter(j => j !== i));
    const can = i => seq(n).map(d => d + 1).filter(d => !peers[i].some(j => t.s.v[j] === d));
    return {
      ...C,
      html() {
        const v = t.s.v, sv = t.sel != null ? v[t.sel] : null, left = d => n - v.filter(x => x === d).length;
        return `<div class="q-grid sud" style="--n:${n}">${all.map(i => { const x = v[i], dup = x && peers[i].some(j => v[j] === x); return `<button data-i="${i}" class="${pr.g[i] !== '0' ? 'fix' : ''}${edges(n, i, (a, b) => box(a) === box(b))}${pr.reg ? ' r' + box(i) : ''}${pr.diag && (line(n, i).r === line(n, i).c || line(n, i).r + line(n, i).c === n - 1) ? ' dg' : ''}${t.sel != null && peers[t.sel].includes(i) ? ' peer' : ''}${sv && x === sv ? ' same' : ''}${dup ? ' dup' : ''}${cls(t, i)}" aria-label="${line(n, i).r + 1}-р мөр, ${line(n, i).c + 1}-р багана${x ? ', ' + x : ', хоосон'}">${x || (t.s.n[i] ? `<small style="--k:${n > 6 ? 3 : n > 4 ? 3 : 2}">${seq(n).map(d => `<i>${t.s.n[i] >> d & 1 ? d + 1 : ''}</i>`).join('')}</small>` : '')}</button>`; }).join('')}</div>
        <div class="q-pad">${seq(n).map(d => `<button data-d="${d + 1}"${left(d + 1) <= 0 ? ' class="gone"' : ''}>${d + 1}</button>`).join('')}<button data-note="1" class="${t.note ? 'on' : ''}" aria-pressed="${!!t.note}" aria-label="Жижиг тэмдэглэгээ">✏️</button><button data-d="x" aria-label="Арилгах">⌫</button></div>`;
      },
      type(d) { const i = t.sel; if (t.note && d !== 'x' && i != null && pr.g[i] === '0') { const s = clone(t.s); s.v[i] = null; s.n[i] ^= 1 << (d - 1); return t.put(s); } C.type(d); },
      act(b) { if (b.dataset.i != null) C.pick(+b.dataset.i); else if (b.dataset.note) { t.note = !t.note; t.draw(); } else this.type(b.dataset.d); },
      key(e) { return C.key.call(this, e, n); },
      hint() {
        const E = C.empty();
        for (const [w, u] of U) for (const d of seq(n).map(x => x + 1)) { if (u.some(i => t.s.v[i] === d)) continue; const o = u.filter(i => !t.s.v[i] && can(i).includes(d)); if (o.length === 1) return { cells: u, sel: o[0], msg: `${w} ${d} зөвхөн тодорсон нүдэнд орно.` }; }
        const i = E.find(x => can(x).length === 1) ?? E[0]; return { cells: [i], sel: i, msg: `Энэ нүдэнд ганц боломж бий: ${pr.s[i]}.` };
      },
      sol: () => mini(n, [...pr.s])
    };
  },
  /* ---------- Тооны тор ---------- */
  ken(t) {
    const { pr } = t, n = pr.n, of = []; pr.cages.forEach((c, k) => c.c.forEach(i => { of[i] = k; }));
    const C = cells(t, seq(n * n).map(() => null), n), rc = i => seq(n * n).filter(j => j !== i && (line(n, i).r === line(n, j).r || line(n, i).c === line(n, j).c));
    return {
      ...C,
      html: () => `<div class="q-grid ken" style="--n:${n}">${seq(n * n).map(i => { const g = pr.cages[of[i]], x = t.s.v[i]; return `<button data-i="${i}" class="${edges(n, i, (a, b) => of[a] === of[b])}${t.sel != null && of[t.sel] === of[i] ? ' peer' : ''}${x && rc(i).some(j => t.s.v[j] === x) ? ' dup' : ''}${cls(t, i)}" aria-label="${line(n, i).r + 1}-р мөр, ${line(n, i).c + 1}-р багана, хүрээ ${g.t}${g.op}${x ? ', ' + x : ''}">${g.c[0] === i ? `<em>${g.t}${g.op}</em>` : ''}${x || ''}</button>`; }).join('')}</div>${pad(seq(n).map(d => d + 1))}`,
      act(b) { b.dataset.i != null ? C.pick(+b.dataset.i) : C.type(b.dataset.d); },
      key: e => C.key(e, n),
      hint() {
        const E = C.empty(), one = E.find(i => pr.cages[of[i]].c.length === 1); if (one != null) return { cells: [one], sel: one, msg: `Ганц нүдтэй хүрээ: шууд ${pr.s[one]} гэж бич.` };
        const last = E.find(i => pr.cages[of[i]].c.every(j => j === i || t.s.v[j])); if (last != null) return { cells: pr.cages[of[last]].c, sel: last, msg: `Энэ хүрээнд ганц нүд үлджээ. ${pr.cages[of[last]].t}${pr.cages[of[last]].op} гарахын тулд ${pr.s[last]} хэрэгтэй.` };
        const i = E.find(x => seq(n).filter(d => !rc(x).some(j => t.s.v[j] === d + 1)).length === 1) ?? E[0]; return { cells: [i], sel: i, msg: `Энэ нүдэнд ${pr.s[i]} байна.` };
      },
      sol: () => mini(n, [...pr.s])
    };
  },
  /* ---------- Тоон пирамид ---------- */
  pyr(t) {
    const { pr } = t, C = cells(t, pr.g, 199), rows = []; let k = 0; for (let r = 0; r < pr.n; r++) rows.push(seq(r + 1).map(() => k++));
    const tri = rows.slice(0, -1).flatMap((R, r) => R.map((a, c) => [a, rows[r + 1][c], rows[r + 1][c + 1]]));
    return {
      ...C,
      html: () => `<div class="q-pyr" style="--n:${pr.n}">${rows.map(R => `<div>${R.map(i => `<button data-i="${i}" class="${pr.g[i] != null ? 'fix' : ''}${cls(t, i)}" aria-label="Чулуу${t.s.v[i] != null ? ' ' + t.s.v[i] : ', хоосон'}">${t.s.v[i] ?? ''}</button>`).join('')}</div>`).join('')}</div>${pad([1, 2, 3, 4, 5, 6, 7, 8, 9, 0])}`,
      act(b) { b.dataset.i != null ? C.pick(+b.dataset.i) : C.type(b.dataset.d); },
      key(e) { const j = C.free.indexOf(t.sel), m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (m) { C.pick(C.free[(j + m + C.free.length) % C.free.length]); return true; } return C.key(e); },
      hint() {
        const v = t.s.v;
        for (const [a, b, c] of tri) { const m = [a, b, c].filter(i => v[i] == null); if (m.length === 1) return { cells: [a, b, c], sel: m[0], msg: m[0] === a ? `Доорх хоёрыг нэм: ${v[b]} + ${v[c]}.` : `Дээдээс нь хас: ${v[a]} − ${v[m[0] === b ? c : b]}.` }; }
        const i = C.empty().pop(); return { cells: [i], sel: i, msg: `Шууд гарах чулуу алга. Энэ чулуу ${pr.s[i]}, эндээс цааш бод.` };
      },
      sol: () => `<div class="q-pyr done" style="--n:${pr.n}">${rows.map(R => `<div>${R.map(i => `<span>${pr.s[i]}</span>`).join('')}</div>`).join('')}</div>`
    };
  },
  /* ---------- Шидэт квадрат ---------- */
  mag(t) {
    const { pr } = t, n = pr.n, C = cells(t, pr.g, 199);
    const L = [...seq(n).map(r => seq(n).map(c => r * n + c)), ...seq(n).map(c => seq(n).map(r => r * n + c)), seq(n).map(i => i * n + i), seq(n).map(i => i * n + n - 1 - i)];
    const total = l => l.reduce((a, i) => a + (t.s.v[i] ?? NaN), 0), show = l => { const x = total(l); return Number.isNaN(x) ? '' : `<b class="${pr.sum && x !== pr.sum ? 'no' : pr.sum ? 'yes' : ''}">${x}</b>`; };
    return {
      ...C,
      html: () => `<p class="q-goal">Нийлбэр: <b>${pr.sum ?? '?'}</b></p><div class="q-mag" style="--n:${n}">${seq(n).map(r => seq(n).map(c => { const i = r * n + c; return `<button data-i="${i}" class="${pr.g[i] != null ? 'fix' : ''}${cls(t, i)}" aria-label="${r + 1}-р мөр, ${c + 1}-р багана${t.s.v[i] != null ? ', ' + t.s.v[i] : ', хоосон'}">${t.s.v[i] ?? ''}</button>`; }).join('') + `<span>${show(L[r])}</span>`).join('')}${seq(n).map(c => `<span>${show(L[n + c])}</span>`).join('')}<span>${show(L[2 * n])}</span></div>${pad([1, 2, 3, 4, 5, 6, 7, 8, 9, 0])}`,
      act(b) { b.dataset.i != null ? C.pick(+b.dataset.i) : C.type(b.dataset.d); },
      key: e => C.key(e, n),
      hint() {
        const v = t.s.v, S = pr.sum || L.map(total).find(x => !Number.isNaN(x));
        if (S) for (const l of L) { const m = l.filter(i => v[i] == null); if (m.length === 1) return { cells: l, sel: m[0], msg: `Энэ шугамд ганц нүд дутуу: ${S} − ${l.filter(i => v[i] != null).map(i => v[i]).join(' − ')}.` }; }
        if (S && n === 3 && v[4] == null) return { cells: [4], sel: 4, msg: `Голын тоо = нийлбэр ÷ 3 = ${S} ÷ 3.` };
        const i = n === 3 && v[4] == null ? 4 : C.empty()[0]; return { cells: [i], sel: i, msg: `Энэ нүдэнд ${pr.s[i]} байна. Эндээс цааш бод.` };
      },
      sol: () => mini(n, pr.s)
    };
  },
  /* ---------- Нууц үг ---------- */
  cry(t) {
    const { pr } = t, C = cells(t, seq(pr.L.length).map(() => null), 9), N = Math.max(pr.a.length, pr.b.length, pr.r.length);
    const row = (w, s) => `<div><span class="s">${s}</span>${seq(N - w.length).map(() => '<span></span>').join('')}${[...w].map(c => { const i = pr.L.indexOf(c), x = t.s.v[i]; return `<button data-i="${i}" class="${x != null && t.s.v.filter(y => y === x).length > 1 ? 'dup' : ''}${cls(t, i)}" aria-label="${c}${x != null ? ' = ' + x : ''}"><b>${c}</b><i>${x ?? '·'}</i></button>`; }).join('')}</div>`;
    return {
      ...C,
      html: () => `<div class="q-cry" style="--n:${N + 1}">${row(pr.a, '')}${row(pr.b, '+')}<hr>${row(pr.r, '=')}</div><div class="q-pad">${seq(10).map(d => `<button data-d="${d}"${t.s.v.includes(d) ? ' class="gone"' : ''}>${d}</button>`).join('')}<button data-d="x" aria-label="Арилгах">⌫</button></div>`,
      type(d) { if (t.sel == null) return t.say('Эхлээд үсэг дээр дар.'); C.set(t.sel, d === 'x' || t.s.v[t.sel] === +d ? null : +d); },
      act(b) { b.dataset.i != null ? C.pick(+b.dataset.i) : this.type(b.dataset.d); },
      key(e) { const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (m) { C.pick(((t.sel ?? -1) + m + pr.L.length) % pr.L.length); return true; } if (/^\d$/.test(e.key)) { this.type(e.key); return true; } if (e.key === 'Backspace') { this.type('x'); return true; } const i = pr.L.indexOf(e.key.toUpperCase()); if (i >= 0) { C.pick(i); return true; } },
      hint() { const o = [pr.r[0], pr.a[0], ...pr.L].map(c => pr.L.indexOf(c)).find(i => t.s.v[i] == null); return { cells: [o], sel: o, msg: `${pr.L[o]} = ${pr.s[o]}. Одоо энэ цифрийг байранд нь тавиад дараагийн оронг бод.` }; },
      sol: () => `<p>${esc(pr.why)}</p>`
    };
  },
  /* ---------- Тооны зам ---------- */
  way(t) {
    const { pr } = t, step = (v, c) => { const x = +c.slice(1); return { '+': v + x, '−': v - x, '×': v * x, '÷': v / x }[c[0]]; }; t.s ||= [];
    const vals = () => t.s.reduce((a, i) => [...a, step(a[a.length - 1], pr.cards[i])], [pr.start]);
    return {
      html() {
        const v = vals();
        return `<div class="q-way"><span class="end">${pr.start}</span>${seq(pr.k).map(j => t.s[j] != null ? `<button data-u="${j}" class="${t.glow.includes(j) ? 'glow' : ''}" aria-label="${pr.cards[t.s[j]]} картыг буцаах">${pr.cards[t.s[j]]}</button><span class="v">${v[j + 1]}</span>` : '<span class="hole"></span>').join('')}<span class="arr">→</span><span class="end goal">🏁 ${pr.t}</span></div>
        <div class="q-cards">${pr.cards.map((c, i) => `<button data-c="${i}"${t.s.includes(i) ? ' disabled' : ''}>${c}</button>`).join('')}</div>`;
      },
      act(b) {
        if (b.dataset.u != null) return t.put(t.s.slice(0, +b.dataset.u));
        if (t.s.length >= pr.k) return t.say('Зам дүүрчээ. Нэг картыг буцаагаад дахин үз.');
        const v = vals().pop(), x = step(v, pr.cards[+b.dataset.c]);
        if (x < 0) return t.say(`${v}-аас ${pr.cards[+b.dataset.c].slice(1)}-ыг хасаж болохгүй.`); if (x % 1) return t.say(`${v} нь ${pr.cards[+b.dataset.c].slice(1)}-т үлдэгдэлгүй хуваагдахгүй.`);
        t.put([...t.s, +b.dataset.c]);
      },
      key(e) { if (e.key === 'Backspace' && t.s.length) { t.put(t.s.slice(0, -1)); return true; } },
      won: () => t.s.length === pr.k && vals().pop() === pr.t,
      full: () => t.s.length === pr.k, fullMsg: () => `${vals().pop()} гарлаа, ${pr.t} хэрэгтэй. Картын дарааллаа соль.`,
      hint() { const k = t.s.findIndex((i, j) => pr.cards[i] !== pr.s[j]); return k >= 0 ? { cells: [k], msg: `${k + 1}-р карт өөр байх ёстой: ${pr.s[k]}.` } : { cells: [], msg: `Дараагийн карт: ${pr.s[t.s.length]}.` }; },
      sol: () => { let v = pr.start; return `<p>${pr.start} ${pr.s.map(c => { v = step(v, c); return `→ (${c}) ${v}`; }).join(' ')}</p>`; }
    };
  },
  /* ---------- 24-ийг ол ---------- */
  t24(t) {
    const { pr } = t, OPS = ['+', '−', '×', '÷']; t.s ||= pr.nums.slice(); t.op = null;
    const calc = (a, o, b) => o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : b ? a / b : NaN, ok = x => x >= 0 && x % 1 === 0;
    const find = L => { // тоонууд → эхний алхам [a, o, b] эсвэл null
      for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) if (i !== j) for (const o of OPS) { const x = calc(L[i], o, L[j]); if (!ok(x)) continue; const R = [...L.filter((_, k) => k !== i && k !== j), x]; if (R.length === 1 ? x === 24 : find(R)) return [L[i], o, L[j], x]; }
      return null;
    };
    const left = () => t.s.filter(x => x != null);
    return {
      html: () => `<p class="q-goal">Зорилт: <b>24</b></p><div class="q-nums">${t.s.map((x, i) => x == null ? '<span></span>' : `<button data-i="${i}" class="${t.sel === i ? 'sel' : ''}">${x}</button>`).join('')}</div><div class="q-cards ops">${OPS.map(o => `<button data-o="${o}" class="${t.op === o ? 'on' : ''}" aria-pressed="${t.op === o}">${o}</button>`).join('')}</div>`,
      act(b) {
        if (b.dataset.o) { if (t.sel == null) return t.say('Эхлээд тоо сонго.'); t.op = b.dataset.o; return t.draw(); }
        const i = +b.dataset.i; if (t.sel == null || !t.op || i === t.sel) { t.sel = t.sel === i ? null : i; if (t.sel == null) t.op = null; return t.draw(); }
        const a = t.s[t.sel], x = calc(a, t.op, t.s[i]);
        if (!ok(x)) return t.say(t.op === '−' ? `${a} нь ${t.s[i]}-аас бага тул хасахгүй.` : `${a} нь ${t.s[i]}-т үлдэгдэлгүй хуваагдахгүй.`);
        const s = t.s.slice(); s[t.sel] = null; s[i] = x; t.op = null; t.sel = s.filter(y => y != null).length > 1 ? i : null; t.put(s);
      },
      key(e) { const o = { '+': '+', '-': '−', '*': '×', '/': '÷' }[e.key]; if (o && t.sel != null) { t.op = o; t.draw(); return true; } },
      reset() { t.op = null; t.sel = null; },
      won: () => left().length === 1 && left()[0] === 24, full: () => left().length === 1, fullMsg: () => `${left()[0]} гарлаа. ↶ Буцаах дараад өөрөөр үз.`,
      hint() { const f = find(left()); return f ? { cells: [], msg: `${f[0]} ${f[1]} ${f[2]} = ${f[3]} гэж үз.` } : { cells: [], msg: 'Эндээс 24 гарахгүй. ↶ Буцаах дараад өөр алхам хий.' }; },
      sol: () => `<p>${pr.why}</p>`
    };
  },
  /* ---------- Нууц зураг ---------- */
  pic(t) {
    const { pr } = t, { w, h } = pr; t.s ||= seq(w * h).map(() => 0); t.pen ||= 1; // 0 хоосон, 1 будсан, 2 ✕
    const runs = a => { const o = []; let k = 0; a.forEach(x => { if (x === 1) k++; else { if (k) o.push(k); k = 0; } }); if (k) o.push(k); return o.length ? o : [0]; };
    const row = r => seq(w).map(c => r * w + c), col = c => seq(h).map(r => r * w + c), same = (a, b) => a.join() === b.join();
    const fits = (cl, n) => { if (cl[0] === 0) return [seq(n).map(() => 0)]; const o = [], rec = (k, a) => { if (k === cl.length) return o.push([...a, ...seq(n - a.length).map(() => 0)]); const need = cl.slice(k).reduce((x, y) => x + y, 0) + cl.length - k - 1; for (let g = 0; a.length + g + need <= n; g++) rec(k + 1, [...a, ...seq(g).map(() => 0), ...seq(cl[k]).map(() => 1), ...(k < cl.length - 1 ? [0] : [])]); }; rec(0, []); return o; };
    const okR = r => same(runs(row(r).map(i => t.s[i])), pr.R[r]), okC = c => same(runs(col(c).map(i => t.s[i])), pr.C[c]);
    return {
      html: () => `<div class="q-pic" style="--w:${w};--h:${h};--pc:${pr.col}" id="qpic"><span class="cn"></span>${pr.C.map((c, k) => `<span class="ct${okC(k) ? ' ok' : ''}${k && k % 5 === 0 ? ' bl' : ''}">${c.map(x => `<i>${x}</i>`).join('')}</span>`).join('')}${seq(h).map(r => `<span class="rt${okR(r) ? ' ok' : ''}${r && r % 5 === 0 ? ' bt' : ''}">${pr.R[r].map(x => `<i>${x}</i>`).join('')}</span>` + row(r).map(i => `<button data-i="${i}" class="s${t.s[i]}${r && r % 5 === 0 ? ' bt' : ''}${i % w && i % w % 5 === 0 ? ' bl' : ''}${cls(t, i)}" aria-label="${r + 1}-р мөр, ${i % w + 1}-р багана${['', ', будсан', ', хоосон гэж тэмдэглэсэн'][t.s[i]]}"></button>`).join('')).join('')}</div>
        <div class="q-cards ops"><button data-pen="1" class="${t.pen === 1 ? 'on' : ''}" aria-pressed="${t.pen === 1}">🖌️ Будах</button><button data-pen="2" class="${t.pen === 2 ? 'on' : ''}" aria-pressed="${t.pen === 2}">✕ Хоосон</button></div>`,
      act(b, e) { if (b.dataset.pen) { t.pen = +b.dataset.pen; return t.draw(); } if (e.detail === 0) { const s = t.s.slice(), i = +b.dataset.i; s[i] = s[i] === t.pen ? 0 : t.pen; t.put(s); } }, // хулгана, хуруу нь доорх чирэлтээр
      bind(el) {
        const g = el.querySelector('#qpic'); let s = null, to = 0;
        const at = e => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('#qpic [data-i]'); if (!b || !s) return; const i = +b.dataset.i; if (s[i] === to) return; s[i] = to; b.classList.remove('s0', 's1', 's2'); b.classList.add('s' + to); };
        g.onpointerdown = e => { const b = e.target.closest('[data-i]'); if (!b || t.over) return; e.preventDefault(); s = t.s.slice(); to = s[+b.dataset.i] === t.pen ? 0 : t.pen; try { g.setPointerCapture(e.pointerId); } catch (x) {} at(e); };
        g.onpointermove = at; const end = () => { if (!s) return; const n = s; s = null; if (!same(n, t.s)) t.put(n); }; g.onpointerup = end; g.onpointercancel = end;
      },
      wrong: () => seq(w * h).filter(i => t.s[i] && (t.s[i] === 1) !== (pr.s[i] === '1')),
      won: () => seq(h).every(okR) && seq(w).every(okC), full: () => false,
      hint() {
        for (const [ids, cl, nm] of [...seq(h).map(r => [row(r), pr.R[r], `${r + 1}-р мөр`]), ...seq(w).map(c => [col(c), pr.C[c], `${c + 1}-р багана`])].sort((a, b) => b[1].reduce((x, y) => x + y) - a[1].reduce((x, y) => x + y))) {
          const F = fits(cl, ids.length).filter(f => f.every((x, k) => !t.s[ids[k]] || (t.s[ids[k]] === 1) === !!x)), must = ids.filter((i, k) => t.s[i] !== 1 && F.every(f => f[k]));
          if (F.length && must.length) return { cells: must, msg: `${nm} (${cl.join(', ')}): яаж ч байрлуулсан тодорсон нүд заавал будагдана.` };
        }
        for (const [ids, cl, nm] of [...seq(h).map(r => [row(r), pr.R[r], `${r + 1}-р мөр`]), ...seq(w).map(c => [col(c), pr.C[c], `${c + 1}-р багана`])]) {
          const F = fits(cl, ids.length).filter(f => f.every((x, k) => !t.s[ids[k]] || (t.s[ids[k]] === 1) === !!x)), no = ids.filter((i, k) => !t.s[i] && F.every(f => !f[k]));
          if (F.length && no.length) return { cells: no, msg: `${nm} (${cl.join(', ')}): тодорсон нүд заавал хоосон. ✕ тавь.` };
        }
        const i = [...pr.s].findIndex((x, k) => x === '1' && t.s[k] !== 1); return { cells: [i], msg: 'Тодорсон нүдийг буд.' };
      },
      wonMsg: () => `${pr.ic} ${pr.name}!`,
      sol: () => `<div class="q-mini img" style="--n:${w};--pc:${pr.col}">${[...pr.s].map(x => `<span class="s${x}"></span>`).join('')}</div>`
    };
  },
  /* ---------- Нар, сар ---------- */
  sun(t) {
    const { pr } = t, n = pr.n, I = ['', '☀️', '🌙'], fix = [...pr.g].map(Number); t.s ||= fix.slice();
    const lines = i => { const { r, c } = line(n, i); return [seq(n).map(x => r * n + x), seq(n).map(y => y * n + c)]; };
    const clash = (s, i) => lines(i).map(l => { const v = l.map(j => s[j]), k = l.indexOf(i); if (v.filter(x => x === s[i]).length > n / 2) return 'мөр, баганад нь тоо хэтэрнэ'; for (let a = Math.max(0, k - 2); a <= Math.min(k, n - 3); a++) if (v[a] && v[a] === v[a + 1] && v[a] === v[a + 2]) return 'гурван ижил дүрс зэрэгцэнэ'; return ''; }).find(Boolean);
    return {
      html: () => `<div class="q-grid sun" style="--n:${n}">${t.s.map((x, i) => `<button data-i="${i}" class="v${x}${fix[i] ? ' fix' : ''}${x && clash(t.s, i) ? ' dup' : ''}${cls(t, i)}" aria-label="${line(n, i).r + 1}-р мөр, ${line(n, i).c + 1}-р багана${['', ', нар', ', сар'][x]}">${I[x]}</button>`).join('')}</div><p class="q-note">Нүд дээр дарах бүрд: ☀️ → 🌙 → хоосон</p>`,
      act(b) { const i = +b.dataset.i; if (fix[i]) return; const s = t.s.slice(); s[i] = (s[i] + 1) % 3; t.put(s); },
      wrong: () => seq(n * n).filter(i => t.s[i] && t.s[i] !== +pr.s[i]), won: () => t.s.join('') === pr.s, full: () => !t.s.includes(0),
      hint() {
        for (const i of seq(n * n)) if (!t.s[i]) for (const x of [1, 2]) { const s = t.s.slice(); s[i] = x; const why = clash(s, i); if (why) return { cells: [i], msg: `Энд ${I[3 - x]} байна. ${I[x]} тавибал ${why}.` }; }
        const i = t.s.indexOf(0); return { cells: [i], msg: `Энд ${I[pr.s[i]]} байна. Эндээс цааш бод.` };
      },
      sol: () => mini(n, [...pr.s], x => I[x])
    };
  },
  /* ---------- Титэм ---------- */
  crown(t) {
    const { pr } = t, n = pr.n, N = seq(n * n), reg = i => pr.reg[i], sol = [...pr.s].map((c, r) => r * n + +c); t.s ||= N.map(() => 0); // 1 ✕, 2 титэм
    const hits = (i, j) => { if (i === j) return false; const a = line(n, i), b = line(n, j); return a.r === b.r || a.c === b.c || reg(i) === reg(j) || (Math.abs(a.r - b.r) < 2 && Math.abs(a.c - b.c) < 2); };
    const on = () => N.filter(i => t.s[i] === 2);
    return {
      html: () => `<div class="q-grid crown" style="--n:${n}">${N.map(i => `<button data-i="${i}" class="r${reg(i)}${edges(n, i, (a, b) => reg(a) === reg(b))}${t.s[i] === 2 && on().some(j => hits(i, j)) ? ' dup' : ''}${cls(t, i)}" aria-label="${line(n, i).r + 1}-р мөр, ${line(n, i).c + 1}-р багана, ${+reg(i) + 1}-р өнгө${['', ', хоосон гэж тэмдэглэсэн', ', титэм'][t.s[i]]}">${['', '<u>✕</u>', '👑'][t.s[i]]}</button>`).join('')}</div><p class="q-note">Нүд дээр дарах бүрд: ✕ → 👑 → хоосон</p>`,
      act(b) { const i = +b.dataset.i, s = t.s.slice(); s[i] = (s[i] + 1) % 3; t.put(s); },
      wrong: () => N.filter(i => (t.s[i] === 2 && !sol.includes(i)) || (t.s[i] === 1 && sol.includes(i))), won: () => on().length === n && on().every(i => sol.includes(i)), full: () => on().length === n,
      hint() {
        const free = N.filter(i => !t.s[i] && !on().some(j => hits(i, j)));
        for (const [w, f] of [['Энэ өнгөнд', i => reg(i)], ['Энэ мөрөнд', i => line(n, i).r], ['Энэ баганад', i => line(n, i).c]]) for (const k of seq(n)) { const u = N.filter(i => +f(i) === k); if (u.some(i => t.s[i] === 2)) continue; const o = u.filter(i => free.includes(i)); if (o.length === 1) return { cells: o, msg: `${w} ганц боломжит нүд үлджээ. Энд 👑 тавь.` }; }
        for (const i of free) { if (sol.includes(i)) continue; const k = seq(n).find(k => !on().some(j => +reg(j) === k) && +reg(i) !== k && N.filter(j => +reg(j) === k && free.includes(j)).every(j => hits(i, j))); if (k != null) return { cells: [i, ...N.filter(j => +reg(j) === k && free.includes(j))], msg: `${line(n, i).r + 1}-р мөр, ${line(n, i).c + 1}-р баганад титэм тавибал нөгөө тодорсон өнгөнд газар үлдэхгүй. Тэнд ✕ тавь.` }; }
        const i = sol.find(x => t.s[x] !== 2); return { cells: [i], msg: 'Энд 👑 байна. Эндээс цааш бод.' };
      },
      sol: () => mini(n, N, i => sol.includes(i) ? '👑' : '')
    };
  },
  /* ---------- Усны сав ---------- */
  jug(t) {
    const { pr } = t, C = pr.caps, max = Math.max(...C); t.s ||= { a: pr.start.slice(), m: 0 };
    const done = a => { const r = a.slice(); return pr.goal.every(g => { const k = r.indexOf(g); if (k >= 0) r.splice(k, 1); return k >= 0; }); };
    const pour = (a, i, j) => { const b = a.slice(), d = Math.min(a[i], C[j] - a[j]); b[i] -= d; b[j] += d; return b; }, set = (a, i, x) => { const b = a.slice(); b[i] = x; return b; };
    const nexts = a => [...C.flatMap((_, i) => C.map((_, j) => i !== j && [pour(a, i, j), `${C[i]} литрийн савнаас ${C[j]} литрийн сав руу юүл`, i, j]).filter(Boolean)), ...(pr.tap ? C.flatMap((c, i) => [[set(a, i, c), `${c} литрийн савыг дүүргэ`, i], [set(a, i, 0), `${c} литрийн савыг хоосол`, i]]) : [])];
    const route = from => { const seen = { [from]: null }, q = [from]; for (const a of q) { if (done(a)) { const o = []; let k = String(a); while (seen[k]) { o.unshift(seen[k]); k = seen[k].from; } return o; } for (const [b, msg, i, j] of nexts(a)) if (!(String(b) in seen)) { seen[b] = { from: String(a), msg, a: b, i, j }; q.push(b); } } return []; };
    const go = a => { if (String(a) === String(t.s.a)) return t.say('Энэ нүүдлээр ус хөдөлсөнгүй.'); t.sel = null; t.put({ a, m: t.s.m + 1 }); };
    return {
      html: () => `<p class="q-goal">Зорилт: <b>${pr.goal.map(g => g + ' л').join(' ба ')}</b></p><div class="q-jugs">${C.map((c, i) => `<div><button class="jug${cls(t, i)}" data-i="${i}" style="--h:${c / max};--f:${t.s.a[i] / c}" aria-label="${c} литрийн сав, ${t.s.a[i]} литр устай"><i></i><b>${t.s.a[i]}</b></button><span>${c} л</span>${pr.tap ? `<button class="sm" data-f="${i}">🚰 Дүүргэ</button><button class="sm" data-e="${i}">Хоосол</button>` : ''}</div>`).join('')}</div><p class="q-note">Өгөх савыг, дараа нь авах савыг дар. Нүүдэл: <b>${t.s.m}</b> · хамгийн цөөндөө ${pr.min}</p>`,
      act(b) { const d = b.dataset; if (d.f) return go(set(t.s.a, +d.f, C[+d.f])); if (d.e) return go(set(t.s.a, +d.e, 0)); const i = +d.i; if (t.sel == null) { if (!t.s.a[i]) return t.say('Энэ сав хоосон байна.'); t.sel = i; return t.draw(); } if (t.sel === i) { t.sel = null; return t.draw(); } go(pour(t.s.a, t.sel, i)); },
      won: () => done(t.s.a), full: () => false,
      hint() { const x = route(t.s.a)[0]; return { cells: [x.i, x.j].filter(k => k != null), msg: x.msg + '.' }; },
      sol: () => `<ol>${route(pr.start).map(x => `<li>${x.msg}: ${x.a.join(', ')}</li>`).join('')}</ol>`
    };
  },
  /* ---------- Мөрдөгч ---------- */
  det(t) {
    const { pr } = t; t.s ||= pr.cats.map(() => pr.rows.map(() => null)); t.used ||= [];
    const bad = () => pr.cats.flatMap((_, k) => pr.rows.map((_, r) => t.s[k][r] != null && t.s[k][r] !== pr.s[k][r] ? k * 10 + r : -1)).filter(x => x >= 0);
    return {
      ask: 'Хариулах',
      html: () => `<ol class="q-clues">${pr.clues.map((c, i) => `<li><button data-u="${i}" class="${t.used.includes(i) ? 'used' : ''}" aria-pressed="${t.used.includes(i)}">${esc(c)}</button></li>`).join('')}</ol><div class="q-det">${pr.rows.map((r, j) => `<div class="${pr.cats.some((_, k) => t.glow.includes(k * 10 + j)) ? 'glow' : ''}"><b>${esc(r)}</b>${pr.cats.map((c, k) => `<span role="group" aria-label="${esc(r + ': ' + c.n)}">${c.o.map((o, i) => `<button data-k="${k}" data-r="${j}" data-o="${i}" aria-pressed="${t.s[k][j] === i}" class="${t.s[k][j] === i ? 'on' : pr.perm && t.s[k].includes(i) ? 'off' : ''}">${esc(o)}</button>`).join('')}</span>`).join('')}</div>`).join('')}</div>`,
      act(b) { const d = b.dataset; if (d.u) { const i = +d.u; t.used = t.used.includes(i) ? t.used.filter(x => x !== i) : [...t.used, i]; return t.draw(); } const s = clone(t.s), a = s[+d.k], o = +d.o, r = +d.r; if (a[r] === o) a[r] = null; else { if (pr.perm) a.forEach((x, j) => { if (x === o) a[j] = null; }); a[r] = o; } t.put(s); },
      wrong: bad, won: () => t.asked && !bad().length && t.s.flat().every(x => x != null), full: () => t.s.flat().every(x => x != null), fullMsg: () => 'Бэлэн бол «Хариулах» дар.',
      hint() { for (const k of seq(pr.cats.length)) for (const r of seq(pr.rows.length)) if (t.s[k][r] !== pr.s[k][r]) return { cells: [k * 10 + r], msg: `${pr.rows[r]}: ${pr.cats[k].o[pr.s[k][r]]}.` }; return { cells: [], msg: 'Бүгд зөв. «Хариулах» дар.' }; },
      sol: () => `<p>${esc(pr.why)}</p>`
    };
  },
  /* ---------- Гэрэл унтраа ---------- */
  lamp(t) {
    const { pr } = t, n = pr.n, flip = (a, i) => { const b = a.slice(); [i, ...around(n, i)].forEach(j => { b[j] ^= 1; }); return b; }; t.s ||= { a: [...pr.on].map(Number), m: 0 };
    const best = from => { let B = null; for (let f = 0; f < 1 << n; f++) { let a = from.slice(); const p = []; seq(n * n).forEach(i => { if (i < n ? f >> i & 1 : a[i - n]) { a = flip(a, i); p.push(i); } }); if (!a.includes(1) && (!B || p.length < B.length)) B = p; } return B; };
    return {
      html: () => `<div class="q-grid lamp" style="--n:${n}">${t.s.a.map((x, i) => `<button data-i="${i}" class="v${x}${cls(t, i)}" aria-label="${line(n, i).r + 1}-р мөр, ${line(n, i).c + 1}-р багана, ${x ? 'асаалттай' : 'унтраалттай'}">💡</button>`).join('')}</div><p class="q-note">Дарсан: <b>${t.s.m}</b> · хамгийн цөөндөө ${pr.min}</p>`,
      act(b) { t.put({ a: flip(t.s.a, +b.dataset.i), m: t.s.m + 1 }); },
      won: () => !t.s.a.includes(1), full: () => false,
      hint() { const p = best(t.s.a); return { cells: [p[0]], msg: `Тодорсон чийдэнг дар. Дараа нь ${p.length - 1} удаа дарахад дуусна.` }; },
      sol: () => { const p = best([...pr.on].map(Number)); return `<p>Эхнээс нь эдгээр ${p.length} чийдэнг нэг нэг удаа дар. Дараалал хамаагүй.</p>${mini(n, seq(n * n), i => p.includes(i) ? '👆' : '')}`; }
    };
  }
};

/* ================= Цамхаг: тоглоомуудын жагсаалт ================= */
const P = it => st.get(it.id) || {};
const earned = it => (P(it).ok ? P(it).e || 0 : 0);
const sum = (L, f) => L.reduce((a, x) => a + f(x), 0);
const maxOf = L => sum(L, it => it.pr.stars);
const isOpen = (d, k) => P(d.items[k]).ok || d.items.slice(0, k).filter(it => !P(it).ok).length <= 1; // нэг даалгавар алгасаж болно
const nextOf = d => d.items.findIndex((it, k) => !P(it).ok && isOpen(d, k));
const link = (d, k) => `#/${st.base}/${d.id}${k == null ? '' : '/' + (k + 1)}`;
const top = (back, label, mid) => `<div class="q-top"><a href="${back}" aria-label="${label}">‹</a>${mid}</div>`;

function map() {
  T = null; const all = book.days.flatMap(d => d.items), got = sum(all, earned), max = maxOf(all);
  const last = book.days.find(d => d.id === st.keep('last')), go = [last, ...book.days].find(d => d && nextOf(d) >= 0);
  app.innerHTML = `<div class="qt q-${st.base}"><header class="q-hero">${top(st.home, 'Нүүр', '<span></span>')}<h1>${esc(book.title)}</h1><p>${st.name ? `Сайн уу, ${esc(st.name)}! ` : ''}${all.filter(it => P(it).ok).length} / ${all.length} даалгавар тайлсан</p>
    <div class="q-total"><b>${fmtT(got)}</b><span>/ ${max} ★</span></div><div class="q-bar" role="img" aria-label="${max} одноос ${fmtT(got)}"><i style="width:${got / max * 100}%"></i></div>
    ${go ? `<a class="q-go" href="${link(go, nextOf(go))}">▶ ${esc(go.title)}, ${nextOf(go) + 1}-р даалгавар</a>` : `<p class="q-go">🏆 ${esc(book.end || 'Чи цамхгийг бүтнээр нь авирлаа!')}</p>`}</header>
    <main>${(book.worlds || WORLDS).map(([w, ic, nm, sub]) => { const D = book.days.filter(d => d.w === w), I = D.flatMap(d => d.items); return `<section class="q-w ${w}"><h2><span aria-hidden="true">${ic}</span>${nm}<small>${sub}</small><b>${fmtT(sum(I, earned))} / ${maxOf(I)} ★</b></h2><div class="q-tiles">${D.map(d => { const k = d.items.filter(it => P(it).ok).length; return `<a href="${link(d, Math.max(0, nextOf(d)))}" class="${k === d.items.length ? 'done' : ''}"><span class="ic" aria-hidden="true">${d.icon}</span><b>${esc(d.title)}</b><span class="pips" role="img" aria-label="${d.items.length}-аас ${k} тайлсан">${d.items.map(it => `<i class="${P(it).ok ? 'on' : ''}"></i>`).join('')}</span><small>${fmtT(sum(d.items, earned))} / ${maxOf(d.items)} ★</small></a>`; }).join('')}</div></section>`; }).join('')}
    <details class="q-how"><summary>Од яаж авах вэ?</summary><ul><li>Өөрөө тайлбал бүтэн од.</li><li>«${book.checkName || 'Шалгах'}» дарахад алдаа гарвал 1 од хасагдана, гэхдээ дор хаяж 1 од үлдэнэ.</li><li>${esc(book.hintNote || `Сэжүүр авбал 25% хасагдана. Нэг даалгаварт ${MAXH} хүртэл сэжүүр авч болно, хоёр дахь нь нэмж хасахгүй.`)}</li><li>Бодолтыг харвал од тал болно.</li><li>Алдсан даалгавраа 10 минутын дараа алдаагүй дахин тайлбал алдсан одныхоо талыг буцааж авна.</li></ul></details></main></div>`;
  scrollTo(0, 0);
}

/* ================= Нэг даалгавар ================= */
function play(d, k) {
  if (st.may && !st.may(d.items[k].id)) { T = null; app.innerHTML = `<div class="qt q-play">${top('#/' + st.base, 'Буцах', '<span></span>')}${st.full('#/' + st.base)}</div>`; scrollTo(0, 0); return; }
  const it = d.items[k], pr = it.pr, hist = [], p0 = P(it);
  const t = T = { d, k, it, pr, sel: null, bad: [], glow: [], over: false, s: p0.ok ? null : clone(st.keep(it.id) ?? null) };
  st.keep('last', d.id);
  let g, first;
  const make = () => { try { g = K[pr.kind](t); g.html(); } catch (e) { t.s = null; g = K[pr.kind](t); } }; // эвдэрсэн хадгалалтыг хаяна
  make(); { const s = t.s; t.s = null; K[pr.kind](t); first = JSON.stringify(t.s); t.s = s; make(); }
  const pot = p => st.calc(pr.stars, p), body = () => app.querySelector('#qb');
  const save = f => { const p = { ...P(it) }; if (!p.f) p.f = Date.now(); f(p); st.set(it.id, p); };
  const slip = () => { if (P(it).ok && st.mend) st.mend(it.id, pr.stars, false); }; // тайлсан даалгаврыг дахин тоглохдоо алдсан, тусламж авсан
  t.say = (m, c = '') => { const el = app.querySelector('#qm'); if (el) { el.className = 'q-msg ' + c; el.textContent = m; } };
  t.draw = () => {
    const el = body(), a = document.activeElement, key = el.contains(a) ? Object.entries(a.dataset).map(([x, y]) => `[data-${x}="${y}"]`).join('') : '';
    el.innerHTML = g.html(); g.bind?.(el); if (key) el.querySelector(key)?.focus({ preventScroll: true });
    const u = app.querySelector('#qu'); if (u) u.disabled = !hist.length;
  };
  t.put = s => {
    if (t.over) return; hist.push(JSON.stringify(t.s)); if (hist.length > 300) hist.shift();
    t.s = s; t.bad = []; t.glow = []; t.asked = false; if (!P(it).ok || st.keep(it.id)) st.keep(it.id, s); t.say(''); t.draw(); check();
  };
  const check = () => { if (g.won()) return win(); if (g.full()) t.say(g.fullMsg ? g.fullMsg() : 'Бүгд бөглөгдлөө, гэхдээ алдаа байна. Өөрөө хайж үз, эсвэл «Шалгах» дар.', 'n'); };
  const back = s => { t.s = s; t.bad = []; t.glow = []; t.sel = null; t.asked = false; g.reset?.(); st.keep(it.id, s); t.say(''); t.draw(); };
  const tools = () => {
    const p = P(it), left = (g.hints || MAXH) - (p.hn || 0), hc = !p.ok && !p.h ? `<small>−${fmt(pot(p) - pot({ ...p, h: 1 }))} ★</small>` : `<small>${p.ok ? '' : left + ' үлдсэн'}</small>`;
    app.querySelector('#qt').innerHTML = `<button id="qu" data-t="undo"${hist.length ? '' : ' disabled'}>↶<span>Буцаах</span></button><button data-t="new">↺<span>Эхнээс</span></button>${g.wrong ? `<button data-t="check" class="main">✓<span>${g.ask || 'Шалгах'}</span></button>` : ''}<button data-t="hint"${!p.ok && left <= 0 ? ' disabled' : ''}>💡<span>Сэжүүр</span>${hc}</button><button data-t="sol">📖<span>Бодолт</span>${p.ok || p.v ? '' : `<small>−${fmt(pot(p) - pot({ ...p, v: 1 }))} ★</small>`}</button>`;
    app.querySelector('#qs').textContent = p.ok ? `✓ ${fmt(p.e || 0)} ★` : `${fmt(pot(p))} ★`;
  };
  const ask = (msg, yes, fn) => { const el = app.querySelector('#qa'); el.innerHTML = `<div class="warn">${msg}<div class="btns"><button class="btn" data-n>Үгүй, өөрөө бодъё</button><button class="btn pri" data-y>${yes}</button></div></div>`; el.querySelector('[data-n]').onclick = () => { el.innerHTML = ''; }; el.querySelector('[data-y]').onclick = () => { el.innerHTML = ''; fn(); }; el.querySelector('[data-n]').focus(); };
  const hint = () => {
    const w = g.wrong && !g.ask ? g.wrong() : [], h = w.length ? { cells: [w[0]], sel: w[0], msg: 'Эхлээд тодорсон нүдийг зас: энд алдаа байна.' } : g.hint();
    if (!P(it).ok) save(p => { if (!p.h) p.h = Date.now(); p.hn = (p.hn || 0) + 1; }); else slip();
    t.glow = h.cells; if (h.sel != null) { t.sel = h.sel; t.fresh = null; } t.draw(); t.say(h.msg ? '💡 ' + h.msg : '', h.msg ? 'h' : ''); tools();
  };
  const showSol = () => { slip(); app.querySelector('#qa').innerHTML = `<div class="q-sol"><b>Бодолт</b>${g.sol()}</div>`; };
  const T_ = {
    undo() { if (hist.length && !t.over) back(JSON.parse(hist.pop())); },
    new() { if (t.over) { t.over = false; app.querySelector('#qa').innerHTML = ''; } else if (JSON.stringify(t.s) !== first) hist.push(JSON.stringify(t.s)); back(JSON.parse(first)); tools(); app.querySelector('.q-play').classList.remove('won'); },
    check() {
      if (t.over) return; if (g.ask && !g.full()) return t.say(g.emptyMsg || 'Эхлээд бүгдийг нь сонго.', 'n'); if (g.again?.()) return t.say(g.wrongMsg(), 'n');
      t.bad = g.wrong(); t.glow = []; t.asked = true;
      if (g.ask && !t.bad.length) return win();
      if (t.bad.length) { if (!P(it).ok) save(p => { p.w = (p.w || 0) + 1; }); else slip(); t.say(g.wrongMsg ? g.wrongMsg() : g.ask ? 'Энэ хариу сэжүүртэй таарахгүй байна. Дахин бодоод үз!' : `${t.bad.length} алдаа улаанаар тэмдэглэгдлээ. Засаад үргэлжлүүл!`, 'n'); if (g.ask) t.bad = []; } else t.say('Одоохондоо бүгд зөв. Үргэлжлүүл!', 'y');
      t.draw(); tools();
    },
    hint() { if (t.over) return; const p = P(it); p.ok || p.h ? hint() : ask(`Сэжүүр авбал ${fmt(pot({ ...p, h: 1 }))} од авах боломж үлдэнэ. Авах уу?`, 'Тийм, сэжүүр авъя', hint); },
    sol() { const p = P(it); p.ok || p.v ? showSol() : ask(`Бодолтыг харвал ${fmt(pot({ ...p, v: 1 }))} од авах боломж үлдэнэ. Дахин оролдох уу?`, 'Бодолтыг харъя', () => { save(q => { q.v = Date.now(); }); tools(); showSol(); }); }
  };
  function win() {
    t.over = true; t.sel = null; t.bad = []; t.glow = []; t.draw(); st.keep(it.id, null);
    const old = P(it).ok, p = { ...P(it) }; if (!old) save(q => { q.ok = Date.now(); q.e = pot(q); st.gift?.(q, pr.stars); });
    const fix = old && st.mend ? st.mend(it.id, pr.stars, true) : 0;
    const now = P(it), nx = d.items.findIndex((x, j) => !P(x).ok && isOpen(d, j)), all = d.items.every(x => P(x).ok);
    app.querySelector('.q-play').classList.add('won'); tools(); dots(); t.say('');
    app.querySelector('#qa').innerHTML = `<div class="q-win" role="status"><b>${g.wonMsg ? esc(g.wonMsg()) : 'Тайллаа!'}</b><span>${fix ? `Алдаагаа заслаа! +${fmt(fix)} ★` : old ? 'Энэ даалгаврын одыг өмнө нь авсан.' : `+${fmt(now.e)} ★${now.v ? ' (бодолт харсан тул хагас)' : now.h ? ' (сэжүүр авсан)' : p.w ? ' (алдааны дараа)' : ' бүтэн од!'}${now.gb ? ' ' + st.giftTxt : ''}`}</span>${all ? `<span>🏅 «${esc(d.title)}» бүрэн дууслаа!</span>` : ''}${pr.why ? `<p>${esc(pr.why)}</p>` : ''}<div class="btns">${nx >= 0 ? `<a class="btn pri" href="${link(d, nx)}">Дараагийнх ›</a>` : ''}<a class="btn${nx >= 0 ? '' : ' pri'}" href="#/${st.base}">${esc(book.back || 'Цамхаг')} руу</a></div></div>`;
    app.querySelector('.q-win .btn').focus({ preventScroll: true }); app.querySelector('.q-win').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    window.Little?.cheer(app.querySelector('.q-play')); if (old) return;
    if (all) window.Praise?.done(); else window.Praise?.ok({ hard: pr.stars >= 3, w: p.w });
    setTimeout(() => { if (T === t) st.party(); }, 1600);
  }
  const dots = () => { app.querySelector('#qd').innerHTML = d.items.map((x, j) => isOpen(d, j) ? `<a href="${link(d, j)}" class="${j === k ? 'cur' : ''}${P(x).ok ? ' on' : ''}" aria-label="${j + 1}-р даалгавар, ${x.pr.stars} од${P(x).ok ? ', тайлсан' : ''}"${j === k ? ' aria-current="step"' : ''}>${P(x).ok ? '✓' : j + 1}<small>${'★'.repeat(x.pr.stars)}</small></a>` : `<span aria-label="${j + 1}-р даалгавар түгжээтэй">🔒<small>${'★'.repeat(x.pr.stars)}</small></span>`).join(''); };
  const seen = st.keep('r-' + d.id);
  app.innerHTML = `<div class="qt q-play ${d.w}">${top('#/' + st.base, `${book.back || 'Цамхаг'} руу буцах`, `<h1><span aria-hidden="true">${d.icon}</span> ${esc(d.title)}</h1><b id="qs"></b>`)}<nav class="q-dots" id="qd" aria-label="Даалгаврууд"></nav>
    <main><details class="q-rule"${seen ? '' : ' open'}><summary>Дүрэм</summary><p>${esc(d.rule)}</p><p>💡 ${esc(d.tip)}</p></details>${pr.kind === 'det' ? `<p class="q-text">${esc(pr.text)}</p>` : ''}<div id="qb" class="q-board"></div><p id="qm" class="q-msg" role="status" aria-live="polite"></p><div id="qt" class="q-tools"></div><div id="qg"></div><div id="qa"></div></main></div>`;
  st.keep('r-' + d.id, 1); t.hn = () => P(it).hn || 0; t.check = T_.check;
  dots(); tools(); t.draw(); scrollTo(0, 0);
  st.help?.(app.querySelector('#qg'), it, () => body().scrollIntoView({ block: 'center', behavior: 'smooth' }));
  body().onclick = e => { const b = e.target.closest('button'); if (b && !t.over) g.act(b, e); };
  app.querySelector('#qt').onclick = e => { const b = e.target.closest('button'); if (b) T_[b.dataset.t](); };
  t.key = e => { if (t.over || e.ctrlKey || e.metaKey || e.altKey) { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !t.over) { e.preventDefault(); T_.undo(); } return; } if (g.key?.(e)) e.preventDefault(); };
}
document.addEventListener('keydown', e => { if (T && T.key && app?.querySelector('.q-play') && !document.querySelector('.rkup')) T.key(e); });

window.Quest = {
  K,
  stop() { T = null; },
  async view(root, parts, store) {
    app = root; st = store; book = await st.load();
    const d = book.days.find(x => x.id === parts[0]); if (!d) return map();
    const k = (+parts[1] || 1) - 1; if (!d.items[k] || !isOpen(d, k)) { location.replace(link(d, Math.max(0, nextOf(d)))); return; }
    play(d, k);
  }
};
})();
