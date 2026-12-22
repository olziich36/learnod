/* Зугааны булан: өдрийнхөө бодлогыг бодож дууссан хүүхдэд нээгдэнэ (#/fun). Нээх үед л ачаалагдана.
   Од өгөхгүй, уралдаан, өдрийн хязгаарт нөлөөлөхгүй. Рекорд, зураг зөвхөн энэ төхөөрөмж дээр хадгалагдана.
   Шатрын дүрэм, хөлөг, дууг js/chess.js-ээс (window.ChessUI) авна.
   window.Fun.view(app, parts, st) — st: { open, used, need, id, home, fix, leo } */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s), rnd = n => Math.floor(Math.random() * n), pick = L => L[rnd(L.length)];
const C = () => window.ChessUI;
let gen = 0, off = null, ST = null; // off: нээлттэй тоглоомын цэвэрлэгээ

const store = {
  key: k => 'mt_fun_' + ST.id + '_' + k,
  get(k, d) { try { const v = localStorage.getItem(this.key(k)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem(this.key(k)) : localStorage.setItem(this.key(k), JSON.stringify(v)); } catch (e) {} }
};
const GAMES = [
  ['chess', '♞', 'Шатар', 'Компьютертэй эсвэл хоёулаа', '#3d5a96', '#7d9fd6'],
  ['four', '🔴', 'Дөрөв дараалуул', 'Дөрвөн бөмбөг нэг эгнээнд', '#0f766e', '#22b8a6'],
  ['draw', '🎨', 'Зураг зурах', 'Толин зураг, цасан ширхэг', '#a21caf', '#e879c6'],
  ['jump', '🛷', 'Лео үсэрнэ', 'Дарж үсэр, чихэр цуглуул', '#c2410c', '#f59e42']
];
const muteBtn = () => `<button class="ch-ic" id="fnm" aria-label="Дуу асаах, унтраах">${C().mute.on ? '🔇' : '🔊'}</button>`;
const bindMute = () => { const b = $('#fnm'); b.onclick = () => { C().mute.on = !C().mute.on; b.textContent = C().mute.on ? '🔇' : '🔊'; C().snd.move(); }; };
const shell = (app, title, body, back = '#/fun', cls = '') => {
  app.innerHTML = `<div class="ch fn ${cls}"><div class="ch-top"><a class="ch-ic" id="fnb" href="${esc(back)}" aria-label="Буцах">✕</a><h1>${title}</h1>${muteBtn()}</div>${body}</div>`;
  bindMute(); scrollTo(0, 0);
};
const seg = (id, L, cur) => `<div class="fn-seg" id="${id}">${L.map(([v, icon, t]) => `<button data-v="${v}" aria-pressed="${v === cur}"><span aria-hidden="true">${icon}</span><small>${t}</small></button>`).join('')}</div>`;
const bindSeg = (id, f) => { const box = $('#' + id); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.v); }; };

/* ================= Нүүр ================= */
function home(app) {
  const n = Math.min(ST.used, ST.need), sub = { chess: () => store.get('cw', 0) && `🏆 ${store.get('cw', 0)}`, four: () => store.get('fw', 0) && `🏆 ${store.get('fw', 0)}`, jump: () => store.get('jb', 0) && `🏅 ${store.get('jb', 0)}` };
  shell(app, 'Зугааны булан', `<main class="fn-home">
    <section class="ch-hero"><span class="fn-leo">${ST.leo}</span><div>${ST.open
      ? `<b class="fn-hi">🎉 Мундаг! Одоо тоглоорой.</b><small>Од өгөхгүй, зүгээр л зугаа.</small>`
      : `<b class="fn-hi">🔒 ${n} / ${ST.need}</b><div class="ch-bar"><i style="width:${n / ST.need * 100}%"></i></div><small>Өнөөдөр ${ST.need} бодлого бодоход нээгдэнэ. ${ST.need - n} үлдлээ.</small>`}</div></section>
    <div class="fn-grid">${GAMES.map(([id, icon, t, s, a, b]) => { const c = `class="fn-tile" style="--a:${a};--b:${b}"`, x = `<span class="ic" aria-hidden="true">${id === 'chess' ? C().piece('N') : icon}</span><b>${t}</b><small>${(sub[id] && sub[id]()) || s}</small>`; return ST.open ? `<a ${c} href="#/fun/${id}">${x}</a>` : `<div ${c} aria-disabled="true">${x}<em aria-hidden="true">🔒</em></div>`; }).join('')}</div>
    <a class="ch-b2 fn-fix" href="${esc(ST.fix)}">✏️ Алдаагаа засаж од нэмэх</a></main>`, ST.home);
}

/* ================= Шатар: компьютер ================= */
const VAL = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 20000 };
// Цагааны талаас үнэлнэ: дүрсийн үнэ, төвд ойр байх, хүү урагшлах, ноён буландаа байх
function score(p) {
  let s = 0, heavy = 0;
  for (const c of p.b) if (c && !'pkPK'.includes(c)) heavy += VAL[c.toLowerCase()];
  for (let i = 0; i < 64; i++) {
    const c = p.b[i]; if (!c) continue;
    const w = c < 'a', k = c.toLowerCase(), x = i % 8, y = w ? i >> 3 : 7 - (i >> 3), mid = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs((i >> 3) - 3.5)); let v = VAL[k];
    if (k === 'p') v += y * y * 1.5 + (x > 1 && x < 6 ? y * 5 : 0);
    else if (k === 'n') v += mid * 14 - (y ? 0 : 12); else if (k === 'b') v += mid * 7 - (y ? 0 : 12);
    else if (k === 'r') v += y === 6 ? 20 : 0; else if (k === 'q') v += mid * 2;
    else v += heavy > 2600 ? (y ? -30 * y : x === 6 || x === 2 ? 35 : 0) : mid * 12;
    s += w ? v : -v;
  }
  return s;
}
const worth = (p, m) => (p.b[m[1]] ? VAL[p.b[m[1]].toLowerCase()] * 10 - VAL[p.b[m[0]].toLowerCase()] : 0) + (m[2] ? VAL[m[2]] : 0);
const TIMEUP = {};
function search(p, depth, a, b, ply, till) {
  if (Date.now() > till) throw TIMEUP;
  const R = C().rules, quiet = depth <= 0;
  if (quiet) { const s = p.t === 'w' ? score(p) : -score(p); if (s >= b || ply > 9) return s; if (s > a) a = s; }
  let L = R.pseudo(p); if (quiet) L = L.filter(m => p.b[m[1]] || m[2] === 'q');
  L.sort((x, y) => worth(p, y) - worth(p, x));
  let best = -1e9;
  for (const m of L) {
    const hit = p.b[m[1]]; if (hit === 'k' || hit === 'K') return 1e6 - ply;
    const v = -search(R.make(p, m), depth - 1, -b, -a, ply + 1, till);
    if (v > best) best = v; if (v > a) a = v; if (a >= b) break;
  }
  if (quiet) return a;
  if (best < -9e5 && !R.inCheck(p)) return 0; // нүүх газаргүй: пат
  return best;
}
// depth: хэдэн нүүдэл урагш харах, slip: бодолгүй нүүх магадлал, noise: үнэлгээний санамсаргүй алдаа
const LEVEL = { 1: { d: 0, slip: .55, noise: 160 }, 2: { d: 1, slip: .15, noise: 90 }, 3: { d: 2, slip: 0, noise: 30 }, 4: { d: 4, slip: 0, noise: 6 } };
// Үндсэн нүүдлүүдийг хэсэгчлэн бодно: дэлгэц царцахгүй
async function think(p, lv, alive, avoid) {
  const R = C().rules, o = LEVEL[lv], L = R.legal(p); if (L.length < 2) return L[0];
  if (Math.random() < o.slip) return pick(L);
  const till = Date.now() + 2200, S = L.map(m => { const n = R.make(p, m), e = o.d && R.over(n); return { m, n, j: (Math.random() - .5) * o.noise, v: worth(p, m), sure: e === 'mate' ? 1e6 : e || avoid(n) ? 0 : null }; }); let last = Date.now();
  for (let d = Math.min(1, o.d); d <= o.d; d++) {
    S.sort((x, y) => y.v - x.v); let a = -1e9; const V = [];
    try {
      for (const x of S) {
        const v = (x.sure ?? -search(x.n, d - 1, -1e9, -(a - o.noise - 1), 1, till)) + x.j; V.push(v); if (v > a) a = v;
        if (Date.now() - last > 40) { await new Promise(r => setTimeout(r)); if (!alive()) return null; last = Date.now(); }
      }
    } catch (e) { if (e !== TIMEUP) throw e; break; }
    S.forEach((x, i) => x.v = V[i]);
  }
  return S.reduce((x, y) => y.v > x.v ? y : x).m;
}
const posKey = p => p.b.map(c => c || '.').join('') + p.t + p.c + p.e;
function verdict(G) {
  const R = C().rules, p = G.at(-1), o = R.over(p); if (o) return o;
  const L = p.b.filter(c => c && !'kK'.includes(c)); if (!L.length || (L.length === 1 && 'nbNB'.includes(L[0]))) return 'few';
  const k = posKey(p); if (G.filter(q => posKey(q) === k).length >= 3) return 'rep';
  const men = q => q.b.filter(Boolean).length, pawns = q => q.b.map(c => c === 'p' || c === 'P' ? c : '.').join(''); const old = G.at(-101);
  return old && men(old) === men(p) && pawns(old) === pawns(p) ? 'fifty' : '';
}
const LV = [['1', '🐣', 'Амархан'], ['2', '🐱', 'Дунд'], ['3', '🦊', 'Хүнд'], ['4', '🐆', 'Лео'], ['0', '👥', 'Хоёулаа']];
function chess(app) {
  const my = ++gen, R = C().rules, snd = C().snd, START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
  let lv = store.get('clv', '1'), me = store.get('cme', 'w'), G, M, turn = 0, B; // G: байрлалууд, M: нүүдлүүд
  shell(app, 'Шатар', `<main class="fn-main">${seg('fnl', LV, lv)}<div class="ch-say fn-say"><div class="bub"><p id="fnt" aria-live="polite"></p></div></div><div class="ch-board" id="fnc"></div><div class="ch-btns fn-btns"><button class="ch-b2" id="fnu" aria-label="Нүүдлээ буцаах">↶ Буцаах</button><button class="ch-b2" id="fns"></button><button class="ch-go" id="fnn">Шинэ</button></div></main>`);
  const alive = t => my === gen && t === turn, two = () => lv === '0', p = () => G.at(-1), hum = t => two() || t === me;
  const say = t => { $('#fnt').textContent = t; };
  const keep = () => store.set('cg', { lv, me, m: M.map(R.uci) });
  const board = () => { B = C().Board($('#fnc'), { flip: !two() && me === 'b', own: s => hum(p().t) && R.col(p().b[s]) === p().t, can: s => hum(p().t) ? R.legal(p()).filter(m => m[0] === s) : [], go: move, bad(f, t) { if (R.pseudo(p()).some(m => m[0] === f && m[1] === t)) { snd.no(); say(R.inCheck(p()) ? 'Ноён чинь цодтой байна! Эхлээд ноёноо авар.' : 'Ингэж нүүвэл ноён чинь цодонд орно.'); } } }); };
  const side = () => { const b = $('#fns'); b.hidden = two(); b.textContent = me === 'w' ? '⚪ Цагаан' : '⚫ Хар'; b.setAttribute('aria-label', 'Өнгөө солих, шинэ тоглоом'); $('#fnu').disabled = !M.some((_, i) => hum(G[i].t)); };
  function show() { const m = M.at(-1); B.sync(p()); m ? B.last(m[0], m[1]) : B.last(); }
  function move(m) {
    const q = p(); G.push(R.make(q, m)); M.push(m); show(); (R.inCheck(p()) ? snd.check : q.b[m[1]] ? snd.take : snd.move)(); next();
  }
  function next() {
    const t = ++turn, v = verdict(G); side();
    if (v) { B.live = false; store.set('cg', null); return end(v); }
    keep(); B.live = hum(p().t);
    if (two()) return say(p().t === 'w' ? '⚪ Цагаан нүүнэ' : '⚫ Хар нүүнэ');
    if (hum(p().t)) return say(R.inCheck(p()) ? 'Цод! Ноёноо авар.' : 'Чиний ээлж');
    say('Бодож байна…');
    const from = Date.now(), seen = n => { const k = posKey(n); return G.filter(q => posKey(q) === k).length >= 2; };
    setTimeout(async () => { if (!alive(t)) return; const m = await think(p(), lv, () => alive(t), seen); if (!m) return; setTimeout(() => { if (alive(t)) move(m); }, Math.max(0, 500 - (Date.now() - from))); }, 30);
  }
  function end(v) {
    if (v !== 'mate') { snd.good(); return say({ stale: 'Пат! Нүүх газаргүй тул тэнцлээ.', few: 'Мад тавих дүрс үлдсэнгүй. Тэнцлээ.', rep: 'Байрлал гурав давтагдлаа. Тэнцлээ.', fifty: '50 нүүдэлд юу ч идэгдсэнгүй. Тэнцлээ.' }[v]); }
    const w = R.other(p().t); B.badge(R.king(p().b, p().t), 'ok', '#');
    if (two()) { say(w === 'w' ? '🏆 Мад! Цагаан хожлоо.' : '🏆 Мад! Хар хожлоо.'); snd.win(); return C().confetti(app.firstElementChild); }
    if (w === me) { store.set('cw', store.get('cw', 0) + 1); say('🏆 Мад! Чи хожлоо!'); snd.win(); C().confetti(app.firstElementChild); } else { snd.no(); say('Мад. Энэ удаа би хожлоо. Дахиад тоглох уу?'); }
  }
  function start(saved) {
    turn++; G = [R.parse(START)]; M = [];
    if (saved) for (const u of saved) { const m = R.legal(p()).find(x => R.uci(x) === u); if (!m) break; G.push(R.make(p(), m)); M.push(m); }
    board(); B.sync(p(), true); show(); next();
  }
  bindSeg('fnl', v => { lv = v; store.set('clv', v); start(); });
  $('#fnn').onclick = () => start();
  $('#fns').onclick = () => { me = R.other(me); store.set('cme', me); start(); };
  // Компьютертэй тоглож байвал өөрийн сүүлийн нүүдэл хүртэл буцаана
  $('#fnu').onclick = () => { if (!M.some((_, i) => hum(G[i].t))) return; do { G.pop(); M.pop(); } while (!hum(p().t)); B.badge(0); show(); next(); };
  const s = store.get('cg'); if (s && s.lv === lv && s.me === me && s.m.length) start(s.m); else start();
}

/* ================= Дөрөв дараалуул ================= */
const W7 = 7, H6 = 6;
const LINES = (() => { const L = []; for (let y = 0; y < H6; y++) for (let x = 0; x < W7; x++) for (const [i, j] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const X = x + 3 * i, Y = y + 3 * j; if (X < W7 && Y < H6 && Y >= 0) L.push([0, 1, 2, 3].map(n => (y + j * n) * W7 + x + i * n)); } return L; })();
const drop4 = (b, x) => { for (let y = 0; y < H6; y++) if (!b[y * W7 + x]) return y * W7 + x; return -1; }; // y = 0 доод мөр
const line4 = b => LINES.find(l => b[l[0]] && l.every(i => b[i] === b[l[0]]));
function value4(b, me) { let s = 0; for (const l of LINES) { let a = 0, o = 0; for (const i of l) if (b[i]) b[i] === me ? a++ : o++; if (a && !o) s += [0, 1, 6, 30][a] || 0; else if (o && !a) s -= [0, 1, 6, 30][o] || 0; } for (let y = 0; y < H6; y++) if (b[y * W7 + 3]) s += b[y * W7 + 3] === me ? 3 : -3; return s; }
function deep4(b, me, d, a, z) {
  if (line4(b)) return -10000 - d; if (!d) return value4(b, me);
  let any = false; for (const x of [3, 2, 4, 1, 5, 0, 6]) { const i = drop4(b, x); if (i < 0) continue; any = true; b[i] = me; const v = -deep4(b, 3 - me, d - 1, -z, -a); b[i] = 0; if (v > a) a = v; if (a >= z) break; }
  return any ? a : 0;
}
function bot4(b, lv) {
  const o = { 1: [1, 40, .3], 2: [3, 8, .08], 3: [6, 1, 0] }[lv], L = [3, 2, 4, 1, 5, 0, 6].filter(x => drop4(b, x) >= 0); if (Math.random() < o[2]) return pick(L);
  let best = L[0], bv = -1e9; for (const x of L) { const i = drop4(b, x); b[i] = 2; const v = -deep4(b, 1, o[0] - 1, -1e9, 1e9) + Math.random() * o[1]; b[i] = 0; if (v > bv) { bv = v; best = x; } } return best;
}
function four(app) {
  const my = ++gen, snd = C().snd; let lv = store.get('flv', '1'), b, t, first = 1, live, turn = 0, hist;
  shell(app, 'Дөрөв дараалуул', `<main class="fn-main">${seg('fnl', [['1', '🐣', 'Амархан'], ['2', '🐱', 'Дунд'], ['3', '🐆', 'Хүнд'], ['0', '👥', 'Хоёулаа']], lv)}<div class="ch-say fn-say"><div class="bub"><p id="fnt" aria-live="polite"></p></div></div><div class="f4" id="f4"><div class="f4-men"></div><div class="f4-face" aria-hidden="true"></div>${Array.from({ length: W7 }, (_, x) => `<button data-x="${x}" style="left:${x / W7 * 100}%" aria-label="${x + 1}-р багана"></button>`).join('')}</div><div class="ch-btns fn-btns"><button class="ch-b2" id="fnu" aria-label="Буцаах">↶ Буцаах</button><button class="ch-go" id="fnn">Шинэ</button></div></main>`);
  const box = $('.f4-men'), two = () => lv === '0', say = s => { $('#fnt').textContent = s; };
  const ask = () => { live = two() || t === 1; $('#fnu').disabled = !hist.length || !live && !two(); say(two() ? (t === 1 ? '🔴 Улаан тоглоно' : '🟡 Шар тоглоно') : t === 1 ? '🔴 Чиний ээлж' : 'Бодож байна…'); if (!live) { const k = turn; setTimeout(() => { if (my === gen && k === turn) put(bot4(b, lv)); }, 550); } };
  function put(x) {
    const i = drop4(b, x); if (i < 0) return snd.no();
    b[i] = t; const el = document.createElement('i'), y = Math.floor(i / W7); el.className = 'c' + t; el.style.cssText = `left:${x / W7 * 100}%;top:${(5 - y) / H6 * 100}%;--n:${6 - y}`; box.append(el); hist.push([i, el]); snd.move(); turn++; t = 3 - t;
    const l = line4(b); live = false;
    if (l) {
      l.forEach(i => hist.find(h => h[0] === i)[1].classList.add('win')); const w = b[l[0]]; $('#fnu').disabled = true;
      if (!two() && w === 2) { snd.no(); return say('Энэ удаа би хожлоо. Дахиад тоглох уу?'); }
      if (!two()) store.set('fw', store.get('fw', 0) + 1);
      snd.win(); C().confetti(app.firstElementChild); return say(two() ? (w === 1 ? '🏆 Улаан хожлоо!' : '🏆 Шар хожлоо!') : '🏆 Чи хожлоо!');
    }
    if (b.every(Boolean)) { $('#fnu').disabled = true; snd.good(); return say('Тэнцлээ!'); }
    ask();
  }
  function start() { turn++; b = Array(W7 * H6).fill(0); hist = []; box.innerHTML = ''; t = first; first = 3 - first; ask(); } // тоглоом бүрд эхлэгч ээлжилнэ
  $('#f4').onclick = e => { const c = e.target.closest('button'); if (c && live) put(+c.dataset.x); };
  bindSeg('fnl', v => { lv = v; store.set('flv', v); first = 1; start(); });
  $('#fnn').onclick = start;
  $('#fnu').onclick = () => { if (!live || !hist.length) return; const n = two() ? 1 : hist.length > 1 ? 2 : 0; for (let k = 0; k < n; k++) { const [i, el] = hist.pop(); b[i] = 0; el.remove(); t = 3 - t; } turn++; ask(); };
  start();
}

/* ================= Зургийн самбар ================= */
// Зургууд том тул явц хадгалдаг localStorage-д биш, тусдаа IndexedDB-д хадгална.
const Pix = {
  db: null,
  open() { return this.db ||= new Promise((ok, no) => { const r = indexedDB.open('mt_fun', 1); r.onupgradeneeded = () => r.result.createObjectStore('pic'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(e => { this.db = null; throw e; }); },
  async run(mode, f) { const s = (await this.open()).transaction('pic', mode).objectStore('pic'); return new Promise((ok, no) => { const r = f(s); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  get: k => Pix.run('readonly', s => s.get(k)), put: (k, v) => Pix.run('readwrite', s => s.put(v, k)), del: k => Pix.run('readwrite', s => s.delete(k)),
  keys: id => Pix.run('readonly', s => s.getAllKeys(IDBKeyRange.bound(id + '|g', id + '|g\uffff')))
};
const COLORS = [['#17203d', 'хар'], ['#e2412f', 'улаан'], ['#f58220', 'улбар шар'], ['#ffc21a', 'шар'], ['#2fae66', 'ногоон'], ['#22b8d6', 'цэнхэр'], ['#2563d9', 'хөх'], ['#8a4fe0', 'ягаан'], ['#ec5fa5', 'час ягаан'], ['#8b5a33', 'хүрэн'], ['#ffffff', 'цагаан'], ['rainbow', 'солонго']];
const STAMPS = ['⭐', '❤️', '🌸', '⛄', '🐆', '🐎', '🚀', '🦋'], MAXPIC = 24, SIDE = 900;
function draw(app) {
  const my = ++gen, id = ST.id, snd = C().snd;
  shell(app, 'Зураг', `<main class="fn-main fn-draw"><canvas id="cv" width="${SIDE}" height="${SIDE}" aria-label="Зургийн самбар"></canvas>
    <div class="dr-col" role="group" aria-label="Өнгө">${COLORS.map(([c, t]) => `<button data-c="${c}" aria-label="${t}" style="--c:${c === 'rainbow' ? 'conic-gradient(red,orange,gold,lime,cyan,blue,magenta,red)' : c}"></button>`).join('')}</div>
    <div class="dr-row" id="drt" role="group" aria-label="Багаж">${[['pen', '🖍️', 'Харандаа'], ['fill', '🪣', 'Будаж дүүргэх'], ['wipe', '🧽', 'Баллуур'], ...STAMPS.map(s => [s, s, 'Наалт ' + s])].map(([v, i, t]) => `<button data-t="${v}" aria-label="${t}">${i}</button>`).join('')}</div>
    <div class="dr-row"><span id="drs" role="group" aria-label="Зузаан">${[[8, 10], [20, 18], [48, 30]].map(([w, d], i) => `<button data-w="${w}" aria-label="${['Нарийн', 'Дунд', 'Бүдүүн'][i]}"><i style="width:${d}px;height:${d}px"></i></button>`).join('')}</span><span id="drm" role="group" aria-label="Толин зураг">${[[1, '✏️', 'Энгийн'], [2, '🦋', 'Хоёр тал ижил'], [6, '❄️', 'Цасан ширхэг'], [8, '🌼', 'Хээ']].map(([m, i, t]) => `<button data-m="${m}" aria-label="${t}">${i}</button>`).join('')}</span></div>
    <div class="ch-btns fn-btns"><button class="ch-b2" id="dru" aria-label="Буцаах">↶</button><button class="ch-b2" id="drc" aria-label="Шинэ хуудас">📄 Шинэ</button><button class="ch-go" id="drk">💾 Хадгалах</button></div>
    <p class="fn-note" id="drn" role="status"></p><div class="dr-gal" id="drg"></div></main>`);
  const cv = $('#cv'), x = cv.getContext('2d', { willReadFrequently: true }), S = { c: '#2563d9', t: 'pen', w: 20, m: 1, ...store.get('dr', {}) }, undo = [], P = new Map(); let hue = 0, dirty = false, saveT = 0;
  const blank = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, SIDE, SIDE); }; blank(); x.lineCap = x.lineJoin = 'round';
  const note = t => { const n = $('#drn'); if (n) n.textContent = t; };
  const mark = () => { for (const [k, a] of [['c', 'c'], ['t', 't'], ['w', 'w'], ['m', 'm']]) app.querySelectorAll(`[data-${a}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[a] === String(S[k]))); $('#dru').disabled = !undo.length; };
  app.querySelector('.fn-draw').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.c) { S.c = d.c; if (S.t === 'wipe') S.t = 'pen'; } else if (d.t) S.t = d.t; else if (d.w) S.w = +d.w; else if (d.m) S.m = +d.m; else return; store.set('dr', S); mark(); };
  // Дуусаагүй зураг өөрөө хадгалагдаж, дараа ороход үргэлжилнэ
  const keep = () => { clearTimeout(saveT); saveT = 0; if (dirty) { dirty = false; Pix.put(id + '|cur', cv.toDataURL('image/png')).catch(() => {}); } };
  const touch = () => { dirty = true; clearTimeout(saveT); saveT = setTimeout(keep, 1500); };
  const snap = () => { undo.push(x.getImageData(0, 0, SIDE, SIDE)); if (undo.length > 12) undo.shift(); mark(); };
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SIDE, (e.clientY - r.top) / r.height * SIDE]; };
  // Нэг цэгийг толин тусгалуудад нь хуулна: 2 — зүүн, баруун; 6, 8 — төвөө тойрсон
  const twins = ([a, b]) => {
    if (S.m === 1) return [[a, b]]; if (S.m === 2) return [[a, b], [SIDE - a, b]];
    const h = SIDE / 2, u = a - h, v = b - h, L = []; for (let i = 0; i < S.m; i++) { const q = i * 2 * Math.PI / S.m, c = Math.cos(q), s = Math.sin(q); L.push([h + u * c - v * s, h + u * s + v * c], [h - u * c - v * s, h - u * s + v * c]); } return L;
  };
  const ink = () => S.t === 'wipe' ? '#fff' : S.c === 'rainbow' ? `hsl(${hue = (hue + 5) % 360} 90% 55%)` : S.c;
  function stroke(a, b) { const A = twins(a), Z = twins(b); x.strokeStyle = ink(); x.lineWidth = S.w * (S.t === 'wipe' ? 1.6 : 1); A.forEach((p, i) => { x.beginPath(); x.moveTo(...p); x.lineTo(Z[i][0] + .01, Z[i][1]); x.stroke(); }); }
  function fill([a, b]) {
    a |= 0; b |= 0; const im = x.getImageData(0, 0, SIDE, SIDE), d = new Uint32Array(im.data.buffer), t = im.data.slice((b * SIDE + a) * 4, (b * SIDE + a) * 4 + 4), done = new Uint8Array(SIDE * SIDE), q = [b * SIDE + a];
    const t0 = document.createElement('canvas'); t0.width = t0.height = 1; const tc = t0.getContext('2d'); tc.fillStyle = ink(); tc.fillRect(0, 0, 1, 1); const col = new Uint32Array(tc.getImageData(0, 0, 1, 1).data.buffer)[0];
    const near = i => !done[i] && Math.abs(im.data[i * 4] - t[0]) + Math.abs(im.data[i * 4 + 1] - t[1]) + Math.abs(im.data[i * 4 + 2] - t[2]) < 90;
    // near нь анхны өнгийг харьцуулах тул будсан нүдийг done-оор тэмдэглэнэ
    while (q.length) { let i = q.pop(); if (!near(i)) continue; const row = i - i % SIDE; let l = i, r = i; while (l > row && near(l - 1)) l--; while (r < row + SIDE - 1 && near(r + 1)) r++; for (let k = l; k <= r; k++) { done[k] = 1; d[k] = col; } for (const o of [-SIDE, SIDE]) { let on = false; for (let k = l + o; k <= r + o; k++) { if (k < 0 || k >= SIDE * SIDE) break; const n = near(k); if (n && !on) q.push(k); on = n; } } }
    x.putImageData(im, 0, 0);
  }
  cv.onpointerdown = e => {
    if (e.button || (P.size && (S.t === 'fill' || STAMPS.includes(S.t)))) return; e.preventDefault(); if (!P.size) snap(); try { cv.setPointerCapture(e.pointerId); } catch (z) {}
    const p = pt(e); touch();
    if (S.t === 'fill') { twins(p).filter(([a, b]) => a >= 0 && b >= 0 && a < SIDE && b < SIDE).forEach(fill); return; }
    if (STAMPS.includes(S.t)) { x.font = `${S.w * 2 + 50}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; twins(p).forEach(q => x.fillText(S.t, ...q)); snd.star(); return; }
    P.set(e.pointerId, p); stroke(p, p);
  };
  cv.onpointermove = e => { const p = P.get(e.pointerId); if (!p) return; let a = p; for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const b = pt(c); stroke(a, b); a = b; } P.set(e.pointerId, a); touch(); };
  cv.onpointerup = cv.onpointercancel = e => P.delete(e.pointerId); cv.oncontextmenu = e => e.preventDefault();
  $('#dru').onclick = () => { const s = undo.pop(); if (s) { x.putImageData(s, 0, 0); touch(); mark(); } };
  $('#drc').onclick = () => { snap(); blank(); touch(); };
  const load = u => { const im = new Image(); im.onload = () => { if (my !== gen) return; snap(); x.drawImage(im, 0, 0, SIDE, SIDE); touch(); }; im.src = u; };
  async function gallery() {
    let K = []; try { K = (await Pix.keys(id)).reverse(); } catch (e) {} const V = await Promise.all(K.map(k => Pix.get(k))); if (my !== gen) return;
    const g = $('#drg'); g.innerHTML = K.length ? `<h2>🖼️ Миний зургууд</h2><div>${K.map((k, i) => `<figure><button data-i="${i}" aria-label="${i + 1}-р зургийг нээх"><img src="${V[i]}" alt=""></button><figcaption><a href="${V[i]}" download="zurag-${i + 1}.png" aria-label="Татаж авах">⬇️</a><button data-x="${i}" aria-label="Устгах">🗑️</button></figcaption></figure>`).join('')}</div>` : '';
    g.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.i) { load(V[b.dataset.i]); return cv.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = 'Устгах?'; return; } await Pix.del(K[b.dataset.x]); gallery();
    };
  }
  $('#drk').onclick = async () => {
    try { if ((await Pix.keys(id)).length >= MAXPIC) return note(`${MAXPIC} зураг хадгалсан байна. Нэгийг нь устгаад дахин дараарай.`); await Pix.put(id + '|g' + Date.now(), cv.toDataURL('image/png')); snd.good(); note('Хадгаллаа!'); gallery(); }
    catch (e) { note('Хадгалж чадсангүй. Төхөөрөмжийн зай дүүрсэн байж магадгүй.'); }
  };
  addEventListener('pagehide', keep); off = () => { keep(); removeEventListener('pagehide', keep); };
  mark(); gallery(); Pix.get(id + '|cur').then(u => { if (!u || my !== gen || undo.length) return; const im = new Image(); im.onload = () => { if (my === gen && !undo.length) x.drawImage(im, 0, 0, SIDE, SIDE); }; im.src = u; }).catch(() => {});
}

/* ================= Лео үсэрнэ ================= */
function jump(app) {
  const my = ++gen, snd = C().snd, H = 360, GY = 292; // логик өндөр, газрын түвшин
  shell(app, 'Лео үсэрнэ', `<main class="fn-main fn-jump"><div class="jp"><canvas id="jc" tabindex="0" aria-label="Дарж үсэр. Агаарт дахин дарвал хоёр дахь удаагаа үсэрнэ."></canvas><div class="jp-over" id="jo"></div></div><p class="fn-note">Дэлгэц дээр дар эсвэл зай товч дар: үсэрнэ. Агаарт дахин дарвал бүр өндөр үсэрнэ.</p></main>`);
  const cv = $('#jc'), x = cv.getContext('2d'), over = $('#jo'), leo = new Image(); leo.src = 'data:image/svg+xml,' + encodeURIComponent(ST.leo.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"'));
  let W = 640, k = 1, on = false, last = 0, raf = 0, g = null, best = store.get('jb', 0);
  const fresh = () => ({ y: 0, v: 0, n: 0, hp: 3, safe: 0, t: 0, dist: 0, got: 0, things: [], gap: 260, snow: Array.from({ length: 26 }, () => [Math.random(), Math.random(), .4 + Math.random()]) });
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.height) return; cv.width = r.width * d; cv.height = r.height * d; k = cv.height / H; W = cv.width / k; paint(); }
  const speed = () => Math.min(470, 215 + g.t * 3.2) * Math.min(1, Math.max(.72, W / 620));
  const pts = () => Math.floor(g.dist / 40) + g.got * 5;
  function hop() { if (!on || g.n >= 2) return; g.v = g.n ? 560 : 640; g.n++; snd.move(); }
  function step(dt) {
    const v = speed(); g.t += dt; g.dist += v * dt; g.safe = Math.max(0, g.safe - dt);
    if (g.n || g.y > 0) { g.v -= 1650 * dt; g.y += g.v * dt; if (g.y <= 0) { g.y = 0; g.v = 0; g.n = 0; } }
    g.gap -= v * dt;
    if (g.gap <= 0) {
      const sweet = Math.random() < .5, big = g.t > 25 && Math.random() < .35;
      g.things.push({ x: W + 40, y: 0, s: big ? 62 : 46, e: big ? '🎄' : pick(['⛄', '🪨', '🎁']), bad: true });
      if (sweet) for (let i = -1; i < 2; i++) g.things.push({ x: W + 40 + i * 44, y: (big ? 150 : 122) - Math.abs(i) * 24, s: 30, e: '🍬' }); else if (Math.random() < .5) g.things.push({ x: W + 200, y: 12, s: 30, e: '🍬' });
      g.gap = v * (1.25 + Math.random() * .95);
    }
    for (const o of g.things) {
      o.x -= v * dt; const dx = Math.abs(o.x - 92), top = o.y + o.s; if (o.off) continue;
      if (o.bad ? dx < o.s * .3 + 20 && g.y < o.s * .72 : dx < 42 && g.y < top && g.y + 74 > o.y) {
        if (!o.bad) { o.off = true; g.got++; snd.star(); } else if (!g.safe) { g.hp--; g.safe = 1.6; o.off = true; snd.no(); if (!g.hp) return lose(); }
      }
    }
    g.things = g.things.filter(o => o.x > -60 && !(o.off && !o.bad));
  }
  function paint() {
    x.setTransform(k, 0, 0, k, 0, 0); const sky = x.createLinearGradient(0, 0, 0, GY); sky.addColorStop(0, '#9cc8ff'); sky.addColorStop(1, '#eaf4ff'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    const D = g ? g.dist : 0; x.fillStyle = '#c4dbf5'; for (let i = -1; i < W / 260 + 1; i++) { const a = i * 260 - D * .2 % 260; x.beginPath(); x.moveTo(a, GY); x.lineTo(a + 130, 120 + (i & 1) * 0); x.lineTo(a + 260, GY); x.fill(); }
    x.fillStyle = '#fff'; x.fillRect(0, GY - 2, W, H); x.fillStyle = '#d7e6f8'; for (let i = -1; i < W / 90 + 1; i++) x.fillRect(i * 90 - D % 90, GY + 24, 40, 5);
    if (!g) return;
    x.fillStyle = '#fff'; for (const [a, b, r] of g.snow) { const X = (((a * W - D * .35 * r) % W) + W) % W; x.beginPath(); x.arc(X, (b * GY + g.t * 40 * r) % GY, 2.4 * r + 1, 0, 7); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#000'; for (const o of g.things) { x.globalAlpha = o.off ? .35 : 1; x.font = `${o.s}px sans-serif`; x.fillText(o.e, o.x, GY - o.y + (o.bad ? 4 : 0)); } x.globalAlpha = 1;
    if (!(g.safe && Math.floor(g.safe * 9) % 2)) {
      x.save(); x.translate(92, GY - g.y); x.rotate(g.y > 0 ? -Math.max(-.25, Math.min(.25, g.v / 2600)) : 0);
      x.strokeStyle = '#8b4a1f'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(-36, -3); x.lineTo(30, -3); x.quadraticCurveTo(44, -4, 40, -18); x.moveTo(-22, -4); x.lineTo(-22, -13); x.moveTo(18, -4); x.lineTo(18, -13); x.stroke(); x.fillStyle = '#e2412f'; x.fillRect(-36, -19, 68, 8);
      if (leo.complete && leo.naturalWidth) x.drawImage(leo, -31, -78, 62, 62); x.restore();
    }
    x.fillStyle = '#17203d'; x.font = '900 22px Nunito,sans-serif'; x.textAlign = 'left'; x.fillText('❤️'.repeat(g.hp), 12, 32); x.textAlign = 'right'; x.fillText(`🏅 ${best}   ${pts()}`, W - 14, 32);
  }
  function loop(t) { if (my !== gen) return; if (!on) return; const dt = Math.min(.034, (t - last) / 1000 || 0); last = t; step(dt); paint(); if (on) raf = requestAnimationFrame(loop); }
  function run() { over.hidden = true; on = true; last = performance.now(); cv.focus({ preventScroll: true }); raf = requestAnimationFrame(loop); }
  const panel = (h, b) => { over.hidden = false; over.innerHTML = `<div>${h}<button class="ch-go">${b}</button></div>`; const el = over.querySelector('button'); el.focus({ preventScroll: true }); return el; };
  const begin = () => { g = fresh(); run(); };
  function lose() { on = false; paint(); const n = pts(), rec = n > best; if (rec) { best = n; store.set('jb', n); } setTimeout(() => { if (my !== gen) return; if (rec) { snd.win(); C().confetti(app.firstElementChild); } panel(`<b>${rec ? '🏅 Шинэ рекорд!' : 'Дууслаа!'}</b><p>${n} оноо · 🍬 ${g.got}</p>`, '▶ Дахиад').onclick = begin; }, 500); } // санамсаргүй дараад шууд эхлэхээс сэргийлнэ
  function pause() { if (!on || !document.hidden) return; on = false; cancelAnimationFrame(raf); panel('<b>Түр зогслоо</b>', '▶ Үргэлжлүүлэх').onclick = run; }
  cv.onpointerdown = e => { e.preventDefault(); hop(); };
  const key = e => { if (e.repeat || !on || ![' ', 'ArrowUp'].includes(e.key)) return; e.preventDefault(); hop(); };
  addEventListener('keydown', key); addEventListener('resize', size); document.addEventListener('visibilitychange', pause);
  off = () => { on = false; cancelAnimationFrame(raf); removeEventListener('keydown', key); removeEventListener('resize', size); document.removeEventListener('visibilitychange', pause); };
  g = fresh(); leo.onload = () => { if (my === gen && !on) paint(); }; size(); panel('<b>🛷</b>', '▶ Эхлэх').onclick = begin;
}

window.Fun = {
  search, think, score, bot4, line4,
  stop() { gen++; const f = off; off = null; if (f) f(); document.documentElement.classList.remove('ch-on'); },
  view(app, parts, st) {
    this.stop(); ST = st; document.documentElement.classList.add('ch-on');
    const g = { chess, four, draw, jump }[parts[0]];
    if (g && st.open) g(app); else home(app);
  }
};
})();
