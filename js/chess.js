/* Шатрын хичээл: 40 хичээл, 200 даалгавар, 500 од (data/chess.json). Нээх үед л ачаалагдана.
   Даалгаврын төрөл (pr.kind):
     stars — дүрсээрээ од цуглуулах, дүрс идэх (өрсөлдөгч нүүхгүй)
     line  — зөв нүүдлийн мод: { нүүдэл: null | [өрсөлдөгчийн хариу, дараагийн мод] }. Мад бүрийг хүлээн авна
     open  — гарааны нүүдлүүдийг дарааллаар нь тоглоно (mv, say)
     play  — ганц ноёнтой компьютерийн эсрэг мад тавитал тоглоно
   window.ChessUI.view(app, parts, store) — store: { get(id), set(id, data), calc(stars, p), name, home, party(then) } */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (Math.round(n * 100) / 100).toString().replace('.', ',');
const fmtT = n => String(Math.floor(n + 1e-6)); // цуглуулсан од: бүхлээр, доош нь

/* ================= Дүрэм ================= */
// Байрлал: { b: 64 нүд (a1 = 0, h8 = 63), t: 'w' | 'b', c: цайзлах эрх, e: явуут идэх нүд эсвэл -1 }. Цагаан дүрс том, хар дүрс жижиг үсэг.
const R = (() => {
  const sq = s => s.charCodeAt(0) - 97 + (s.charCodeAt(1) - 49) * 8, nm = i => String.fromCharCode(97 + i % 8, 49 + (i >> 3));
  const col = p => p ? (p < 'a' ? 'w' : 'b') : '', other = t => t === 'w' ? 'b' : 'w';
  const D = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] };
  D.q = D.k = D.r.concat(D.b);
  function parse(fen) {
    const [a, t = 'w', c = '-', e = '-'] = fen.split(' '), b = Array(64).fill('');
    a.split('/').forEach((row, r) => { let x = 0; for (const ch of row) if (ch > '0' && ch < '9') x += +ch; else b[(7 - r) * 8 + x++] = ch; });
    return { b, t, c, e: e === '-' ? -1 : sq(e) };
  }
  function attacked(b, s, by) {
    const x = s % 8, y = s >> 3, at = (i, j) => i < 0 || j < 0 || i > 7 || j > 7 ? null : b[j * 8 + i], is = (p, k) => p && col(p) === by && p.toLowerCase() === k;
    for (const [i, j] of D.n) if (is(at(x + i, y + j), 'n')) return (y + j) * 8 + x + i;
    for (const [i, j] of D.k) if (is(at(x + i, y + j), 'k')) return (y + j) * 8 + x + i;
    const d = by === 'w' ? -1 : 1;
    for (const i of [-1, 1]) if (is(at(x + i, y + d), 'p')) return (y + d) * 8 + x + i;
    for (const k of ['r', 'b']) for (const [i, j] of D[k]) for (let n = 1; ; n++) { const p = at(x + i * n, y + j * n); if (p === null) break; if (p) { if (is(p, k) || is(p, 'q')) return (y + j * n) * 8 + x + i * n; break; } }
    return -1;
  }
  const king = (b, t) => b.indexOf(t === 'w' ? 'K' : 'k');
  const inCheck = (p, t = p.t) => { const k = king(p.b, t); return k >= 0 && attacked(p.b, k, other(t)) >= 0; };
  function pseudo(p) {
    const out = [], { b, t } = p, add = (f, to) => { if (b[f].toLowerCase() === 'p' && (to > 55 || to < 8)) for (const q of 'qrbn') out.push([f, to, q]); else out.push([f, to, '']); };
    for (let f = 0; f < 64; f++) {
      if (col(b[f]) !== t) continue; const k = b[f].toLowerCase(), x = f % 8, y = f >> 3;
      if (k === 'p') {
        const d = t === 'w' ? 1 : -1, o = f + 8 * d;
        if (o >= 0 && o < 64 && !b[o]) { add(f, o); if (y === (t === 'w' ? 1 : 6) && !b[o + 8 * d]) add(f, o + 8 * d); }
        for (const i of [-1, 1]) if (x + i >= 0 && x + i < 8) { const to = o + i; if (to >= 0 && to < 64 && (col(b[to]) === other(t) || (to === p.e && (to >> 3) === (t === 'w' ? 5 : 2)))) add(f, to); }
        continue;
      }
      for (const [i, j] of D[k]) for (let n = 1; n < (k === 'n' || k === 'k' ? 2 : 8); n++) { const X = x + i * n, Y = y + j * n; if (X < 0 || Y < 0 || X > 7 || Y > 7) break; const to = Y * 8 + X; if (col(b[to]) === t) break; out.push([f, to, '']); if (b[to]) break; }
      if (k === 'k' && f === (t === 'w' ? 4 : 60) && attacked(b, f, other(t)) < 0) {
        const [K, Q, r] = t === 'w' ? ['K', 'Q', 'R'] : ['k', 'q', 'r'];
        if (p.c.includes(K) && b[f + 3] === r && !b[f + 1] && !b[f + 2] && attacked(b, f + 1, other(t)) < 0) out.push([f, f + 2, '']);
        if (p.c.includes(Q) && b[f - 4] === r && !b[f - 1] && !b[f - 2] && !b[f - 3] && attacked(b, f - 1, other(t)) < 0) out.push([f, f - 2, '']);
      }
    }
    return out;
  }
  function make(p, [f, to, q]) {
    const b = p.b.slice(), m = b[f], k = m.toLowerCase(); let c = p.c, e = -1;
    if (k === 'p' && to === p.e && !b[to] && f % 8 !== to % 8) b[to + (p.t === 'w' ? -8 : 8)] = '';
    if (k === 'p' && Math.abs(to - f) === 16) e = (to + f) / 2;
    if (k === 'k' && Math.abs(to - f) === 2) { const r = to > f ? [f + 3, f + 1] : [f - 4, f - 1]; b[r[1]] = b[r[0]]; b[r[0]] = ''; }
    b[to] = q ? (p.t === 'w' ? q.toUpperCase() : q) : m; b[f] = '';
    for (const [s, r] of [[0, 'Q'], [7, 'K'], [56, 'q'], [63, 'k']]) if (f === s || to === s) c = c.replace(r, '');
    if (k === 'k') c = c.replace(p.t === 'w' ? /[KQ]/g : /[kq]/g, '');
    return { b, t: other(p.t), c, e };
  }
  const legal = p => pseudo(p).filter(m => !inCheck(make(p, m), p.t));
  const uci = m => nm(m[0]) + nm(m[1]) + m[2], un = u => [sq(u.slice(0, 2)), sq(u.slice(2, 4)), u[4] || ''];
  const over = p => legal(p).length ? '' : inCheck(p) ? 'mate' : 'stale';
  return { sq, nm, col, other, parse, attacked, king, inCheck, pseudo, make, legal, uci, un, over };
})();

// Од цуглуулах даалгаврын хамгийн богино зам. Сэжүүр өгөх, мухардсаныг мэдэхэд хэрэглэнэ.
function solveStars(p, left, cap) {
  const me = p.t, key = (q, l) => q.b.map(x => x || '.').join('') + l.join(), done = (q, l) => !l.length && !(cap && q.b.some(x => R.col(x) === R.other(me)));
  if (done(p, left)) return []; let Q = [[p, left, null]]; const seen = new Set([key(p, left)]);
  for (let n = 0; n < 12 && Q.length && seen.size < 30000; n++) {
    const N = [];
    for (const [q, l, path] of Q) for (const m of R.pseudo(q)) {
      if (m[2] && m[2] !== 'q') continue; const r = R.make(q, m); r.t = me; r.e = -1; if (R.attacked(r.b, m[1], R.other(me)) >= 0) continue;
      const l2 = l.filter(s => s !== m[1]), k = key(r, l2); if (seen.has(k)) continue; seen.add(k); const P = { m, up: path };
      if (done(r, l2)) { const out = []; for (let x = P; x; x = x.up) out.unshift(x.m); return out; } N.push([r, l2, P]);
    }
    Q = N;
  }
  return null;
}
// Ганц ноёнтой компьютер: дүрс идэж болвол иднэ, үгүй бол төв рүү зугтаж, нэг нүүдлийн мадаас зайлна.
function botMove(p) {
  let best = null, bs = -1e9;
  for (const m of R.legal(p)) {
    const n = R.make(p, m), x = m[1] % 8, y = m[1] >> 3; let s = -(Math.abs(x - 3.5) + Math.abs(y - 3.5)) * 3 + R.legal({ ...n, t: p.t, e: -1 }).length + Math.random();
    if (p.b[m[1]]) s += 1000;
    const L = R.legal(n); if (L.some(k => R.over(R.make(n, k)) === 'mate')) s -= 100;
    if (s > bs) { bs = s; best = m; }
  }
  return best;
}

/* ================= Зураг, дуу ================= */
const PIC = p => `img/chess/${R.col(p)}${p.toUpperCase()}.svg?2`;
const piece = p => `<img class="cp" src="${PIC(p)}" alt="" draggable="false">`;
const warm = [...'KQRBNPkqrbnp'].map(p => { const im = new Image(); im.src = PIC(p); return im; }); // хөлөг дээр анивчихгүйн тулд урьдчилж татна
const PN = { p: 'хүү', r: 'тэрэг', n: 'морь', b: 'тэмээ', q: 'бэрс', k: 'ноён' };
const LV = [['🌱', 'Дүрсүүдтэй танилцъя', '#22a565'], ['⭐', 'Дүрэм ба мад', '#2f74e0'], ['⚔️', 'Тактик ба гараа', '#8a4fe0'], ['👑', 'Мастерын зам', '#d9731a']];

const mute = { get on() { try { return localStorage.getItem('mt_mute') === '1'; } catch (e) { return false; } }, set on(v) { try { localStorage.setItem('mt_mute', v ? '1' : '0'); } catch (e) {} } };
let AC = null;
function tone(notes, type = 'triangle', vol = .16) {
  if (mute.on) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    notes.forEach(([f, at, len]) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (len < .08) o.frequency.exponentialRampToValueAtTime(f / 2, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + .02); });
  } catch (e) {}
}
const snd = { move: () => tone([[330, 0, .07]], 'triangle', .3), take: () => tone([[240, 0, .07], [420, .05, .06]], 'square', .12), star: () => tone([[880, 0, .12], [1175, .07, .2]]), check: () => tone([[620, 0, .1], [620, .12, .14]]), no: () => tone([[230, 0, .16], [180, .12, .24]], 'sine', .22), good: () => tone([[523, 0, .18], [659, .1, .18], [784, .2, .32]]), win: () => tone([[523, 0, .2], [659, .14, .2], [784, .28, .2], [1047, .42, .55]]) };

/* ================= Хөлөг ================= */
// opt: { flip, can(sq) энэ нүднээс нүүж болох нүүдлүүд, own(sq), go(move), bad(from, to) }
function Board(host, opt) {
  const at = s => opt.flip ? [7 - s % 8, s >> 3] : [s % 8, 7 - (s >> 3)];
  host.innerHTML = `<div class="cb" role="grid" aria-label="Шатрын хөлөг">${Array.from({ length: 64 }, (_, i) => { const s = opt.flip ? (i >> 3) * 8 + 7 - i % 8 : (7 - (i >> 3)) * 8 + i % 8, x = i % 8, y = i >> 3; return `<button type="button" class="sq ${(x + y) % 2 ? 'd' : 'l'}" data-s="${s}" tabindex="${i ? -1 : 0}">${x === 0 ? `<i class="rk">${(s >> 3) + 1}</i>` : ''}${y === 7 ? `<i class="fl">${'abcdefgh'[s % 8]}</i>` : ''}</button>`; }).join('')}<div class="stars"></div><div class="men"></div><svg class="arr" viewBox="0 0 80 80" aria-hidden="true"></svg><div class="fx"></div></div>`;
  const cb = host.firstElementChild, men = cb.querySelector('.men'), arr = cb.querySelector('.arr'), fx = cb.querySelector('.fx'), st = cb.querySelector('.stars'), SQ = []; cb.querySelectorAll('.sq').forEach(b => SQ[+b.dataset.s] = b);
  let M = {}, pos = null, sel = -1, live = false, drag = null, held = null, ask = null, downAt = 0;
  const put = (el, s) => { const [x, y] = at(s); el.style.transform = `translate(${x * 100}%,${y * 100}%)`; };
  function sync(p, quick) {
    drop(); unask(); pick(-1); const old = M, now = {}, miss = []; pos = p;
    for (let s = 0; s < 64; s++) { if (!p.b[s]) continue; if (old[s] && old[s].p === p.b[s]) { now[s] = old[s]; delete old[s]; put(now[s].el, s); } else miss.push(s); }
    for (const s of miss) {
      let k = Object.keys(old).find(o => old[o].p === p.b[s]);
      // Хувирсан хүү: хүү нь очоод дүрсээ солино
      if (k == null) k = Object.keys(old).find(o => old[o].p.toLowerCase() === 'p' && R.col(old[o].p) === R.col(p.b[s]) && (s > 55 || s < 8) && Math.abs(o - s) < 10);
      let m; if (k != null) { m = old[k]; delete old[k]; if (m.p !== p.b[s]) { m.p = p.b[s]; m.el.innerHTML = piece(m.p); } }
      else { const el = document.createElement('div'); el.className = 'man'; el.innerHTML = piece(p.b[s]); men.append(el); m = { p: p.b[s], el }; el.style.transition = 'none'; put(el, s); void el.offsetWidth; el.style.transition = ''; }
      if (quick) { m.el.style.transition = 'none'; put(m.el, s); void m.el.offsetWidth; m.el.style.transition = ''; } else put(m.el, s);
      now[s] = m;
    }
    for (const o in old) old[o].el.remove();
    M = now;
    SQ.forEach((b, s) => b.setAttribute('aria-label', R.nm(s) + (p.b[s] ? `, ${R.col(p.b[s]) === 'w' ? 'цагаан' : 'хар'} ${PN[p.b[s].toLowerCase()]}` : '')));
    const t = ['w', 'b'].find(c => R.inCheck(p, c)); mark('chk', t ? [R.king(p.b, t)] : []);
  }
  const mark = (c, L) => SQ.forEach((b, s) => b.classList.toggle(c, L.includes(s)));
  function pick(s) { sel = s; mark('sel', s < 0 ? [] : [s]); const L = s < 0 ? [] : opt.can(s).map(m => m[1]); mark('to', L.filter(t => !pos.b[t])); mark('hit', L.filter(t => pos.b[t])); }
  function promo(L, done) {
    const t = L[0][1], [x] = at(t), el = document.createElement('div'); el.className = 'promo'; el.style.left = Math.min(4, x) * 12.5 + '%';
    el.innerHTML = L.map((m, i) => `<button type="button" data-i="${i}" aria-label="${PN[m[2]]}">${piece(pos.t === 'w' ? m[2].toUpperCase() : m[2])}</button>`).join(''); fx.append(el);
    let own = false; el.onpointerdown = e => { own = true; e.stopPropagation(); }; el.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); if (e.detail && !own) return; /* хүүг нүүлгэсэн даралт сонголт болохгүй */ el.remove(); done(L[+b.dataset.i]); }); el.querySelector('button').focus({ preventScroll: true });
  }
  const unask = () => { if (!ask) return; ask = null; fx.querySelector('.promo')?.remove(); };
  function tryGo(f, t) {
    const L = opt.can(f).filter(m => m[1] === t); if (!L.length) { opt.bad && opt.bad(f, t); return false; }
    pick(-1); if (L.length > 1) { live = false; ask = true; promo(L, m => { ask = null; live = true; opt.go(m); }); } else opt.go(L[0]); return true;
  }
  // near: самбарын захаас хагас нүд хүртэл гадуур тавибал захын нүдэнд тооцно
  const spot = (e, near = 0) => { const r = cb.getBoundingClientRect(), f = v => v < 0 && v >= -near ? 0 : v >= 8 && v < 8 + near ? 7 : Math.floor(v), x = f((e.clientX - r.left) / r.width * 8), y = f((e.clientY - r.top) / r.height * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : opt.flip ? y * 8 + 7 - x : (7 - y) * 8 + x; };
  const act = s => { if (!live) return; if (sel >= 0 && s !== sel && !opt.own(s)) { const f = sel; if (!tryGo(f, s)) pick(-1); return; } pick(opt.own(s) && s !== sel ? s : -1); };
  // Чирж байсан дүрсийг байранд нь буцаана
  const drop = () => { if (!drag) return; const d = drag; drag = null; mark('ov', []); d.el.classList.remove('drag'); put(d.el, d.s); };
  const grab = (s, h, was) => { pick(s); drag = { s, was, id: h.id, x: h.x, y: h.y, el: M[s].el, on: false }; };
  cb.onpointerdown = e => {
    if (e.button) return; downAt = Date.now(); if (drag || (held && !held.up)) return; // хоёр дахь хуруу, алганы хүрэлтийг тооцохгүй
    if (ask) { unask(); live = true; sync(pos); return; } // хувирах дүрс сонгохгүй гадуур дарвал нүүдлийг болино
    const s = spot(e); if (s < 0) return; const h = { id: e.pointerId, x: e.clientX, y: e.clientY, s, at: Date.now() };
    try { cb.setPointerCapture(e.pointerId); } catch (x) {}
    if (!live) { held = h; return; } // өрсөлдөгч нүүж байна: ээлж ирмэгц энэ дүрсийг барина
    held = null; if (opt.own(s)) grab(s, h, sel === s); else act(s);
  };
  cb.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return; if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.on = true; drag.el.classList.add('drag'); const r = cb.getBoundingClientRect(), w = r.width / 8, up = e.pointerType === 'touch' ? .75 : .5;
    drag.el.style.transform = `translate(${e.clientX - r.left - w / 2}px,${e.clientY - r.top - w * up}px)`; const o = spot(e, .5); mark('ov', o >= 0 && opt.can(drag.s).some(m => m[1] === o) ? [o] : []);
  };
  cb.onpointerup = e => {
    if (held && held.id === e.pointerId) held.up = true; if (!drag || e.pointerId !== drag.id) return;
    const d = drag; let t = spot(e, .5); drag = null; mark('ov', []); d.el.classList.remove('drag'); if (!d.on) { if (d.was) pick(-1); return; }
    // Ноёныг тэргэн дээрээ тавибал цайз хийнэ
    if (t >= 0 && pos.b[d.s].toLowerCase() === 'k' && opt.own(t) && pos.b[t].toLowerCase() === 'r') { const c = opt.can(d.s).find(m => Math.abs(m[1] - d.s) === 2 && (m[1] > d.s) === (t > d.s)); if (c && t >> 3 === d.s >> 3) t = c[1]; }
    const slip = Math.hypot(e.clientX - d.x, e.clientY - d.y) < cb.clientWidth / 14 && !opt.can(d.s).some(m => m[1] === t); // дарахдаа бага зэрэг гулссан
    if (t < 0 || t === d.s || slip) return put(d.el, d.s);
    d.el.style.transition = 'none'; if (!tryGo(d.s, t)) { d.el.style.transition = ''; put(d.el, d.s); } else setTimeout(() => d.el.style.transition = '', 30); // буруу нүдэнд тавибал сонголт, цэгүүд үлдэнэ
  };
  cb.onpointercancel = cb.onlostpointercapture = e => { if (held && held.id === e.pointerId) held.up = true; if (drag && drag.id === e.pointerId) drop(); };
  cb.oncontextmenu = e => e.preventDefault(); // удаан дарахад цэс гарч чирэлтийг таслахгүй
  cb.onclick = e => { if (e.detail === 0 && Date.now() - downAt > 700) { const b = e.target.closest('.sq'); if (b) act(+b.dataset.s); } }; // гараас Enter, Space
  cb.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], b = e.target.closest('.sq'); if (!d || !b) return; e.preventDefault(); const [x, y] = at(+b.dataset.s), X = x + d[0], Y = y + d[1]; if (X < 0 || Y < 0 || X > 7 || Y > 7) return; const n = SQ[opt.flip ? Y * 8 + 7 - X : (7 - Y) * 8 + X]; b.tabIndex = -1; n.tabIndex = 0; n.focus(); };
  const xy = s => { const [x, y] = at(s); return [x * 10 + 5, y * 10 + 5]; };
  return {
    el: cb, sync, pick, mark, set live(v) { unask(); live = v; cb.classList.toggle('live', v); if (!v) { drop(); return pick(-1); } const h = held; held = null; if (h && (!h.up || Date.now() - h.at < 1300) && opt.own(h.s)) { if (h.up) pick(h.s); else grab(h.s, h, false); } }, get live() { return live; },
    last: (...L) => mark('last', L),
    stars: L => { st.innerHTML = L.map(s => { const [x, y] = at(s); return `<span style="transform:translate(${x * 100}%,${y * 100}%)"><b>⭐</b></span>`; }).join(''); },
    arrows: (L, c = '') => { arr.innerHTML = L.map(u => { const [f, t] = R.un(u), [x1, y1] = xy(f), [x2, y2] = xy(t), n = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / n, uy = (y2 - y1) / n, ex = x2 - ux * 3.6, ey = y2 - uy * 3.6; return `<g class="${c}"><path d="M${x1 + ux * 3} ${y1 + uy * 3}L${ex} ${ey}"/><path class="h" d="M${x2} ${y2}L${ex - uy * 2.7} ${ey + ux * 2.7}L${ex + uy * 2.7} ${ey - ux * 2.7}z"/></g>`; }).join(''); },
    badge(s, c, t) { const [x, y] = at(s); fx.querySelectorAll('.bdg').forEach(e => e.remove()); if (c) fx.insertAdjacentHTML('beforeend', `<b class="bdg ${c}" style="left:${(x + 1) * 12.5}%;top:${y * 12.5}%">${t}</b>`); },
    hand(s, tap) { let h = fx.querySelector('.hand'); if (s == null) return void h?.remove(); if (!h) { fx.insertAdjacentHTML('beforeend', '<span class="hand">👆</span>'); h = fx.lastElementChild; } const [x, y] = at(s); h.style.left = x * 12.5 + 6 + '%'; h.style.top = y * 12.5 + 7 + '%'; h.classList.toggle('tap', !!tap); },
    shake(s) { const e = M[s]?.el.firstElementChild; if (e) { e.classList.remove('shk'); void e.getBoundingClientRect(); e.classList.add('shk'); } }
  };
}

/* ================= Дэлгэцүүд ================= */
let book = null, gen = 0, seenIntro = 0;
const P = (st, it) => st.get(it.id) || {};
const dayGot = (d, st) => d.items.reduce((s, it) => s + (P(st, it).ok ? P(st, it).e || 0 : 0), 0);
const dayOk = (d, st) => d.items.filter(it => P(st, it).ok).length;
const muteBtn = () => `<button class="ch-ic" id="chm" aria-label="Дуу асаах, унтраах">${mute.on ? '🔇' : '🔊'}</button>`;
const bindMute = () => { const b = document.getElementById('chm'); b.onclick = () => { mute.on = !mute.on; b.textContent = mute.on ? '🔇' : '🔊'; if (mute.on) window.Praise?.stop(); else snd.move(); }; };

function home(app, st) {
  const D = book.days, got = D.reduce((s, d) => s + dayGot(d, st), 0), max = D.reduce((s, d) => s + d.items.reduce((a, it) => a + it.pr.stars, 0), 0), cur = D.find(d => dayOk(d, st) < d.items.length), start = D.some(d => dayOk(d, st));
  app.innerHTML = `<div class="ch ch-home"><div class="ch-top"><a class="ch-ic" href="${esc(st.home)}" aria-label="Буцах">✕</a><h1>Шатар</h1>${muteBtn()}</div><main class="ch-map">
    <section class="ch-hero"><span class="kn">${piece('N')}</span><div><b class="tot">⭐ ${fmtT(got)} <small>/ ${max}</small></b><div class="ch-bar"><i style="width:${got / max * 100}%"></i></div>${cur ? `<a class="ch-go" href="#/chess/${cur.n}" aria-label="${start ? 'Үргэлжлүүлэх' : 'Эхлэх'}: ${esc(cur.title)}">▶ ${start ? 'Үргэлжлүүлэх' : 'Эхлэх'}</a>` : '<b>🏆 Бүгдийг дуусгалаа!</b>'}</div></section>
    ${LV.map(([ic, name, c], v) => { const L = D.filter(d => d.lv === v + 1); return `<section class="ch-lv" style="--c:${c}"><h2><span>${ic}</span>${v + 1}. ${name}<small>${L.filter(d => dayOk(d, st) === d.items.length).length}/${L.length}</small></h2><div class="ch-path">${L.map(d => { const n = dayOk(d, st), ok = n === d.items.length; return `<a href="#/chess/${d.n}" data-n="${d.n}" class="ch-node${ok ? ' ok' : ''}${d === cur ? ' cur' : ''}" aria-label="${d.n}. ${esc(d.title)}, ${n}/${d.items.length}"><span class="ring" style="--p:${n / d.items.length * 100}"><span>${d.icon.length === 1 && /[a-z]/i.test(d.icon) ? piece(d.icon) : d.icon}</span>${ok ? '<em>✓</em>' : ''}</span><b>${esc(d.title)}</b><small>${fmtT(dayGot(d, st))}/${d.items.length * d.items[0].pr.stars} ⭐</small></a>`; }).join('')}</div></section>`; }).join('')}
    <details class="ch-par"><summary>Ээж, аавд</summary><p>${D.length} хичээл, ${D.reduce((s, d) => s + d.items.length, 0)} даалгавар, ${max} од. 🌱 шатны хичээлүүд үггүй жишээгээр эхэлдэг тул уншиж чадахгүй хүүхэд ч хийж чадна. Аль ч хичээлээс шууд эхэлж болно: дүрсээ мэддэг хүүхэд ⭐ шатнаас, тоглодог хүүхэд ⚔️ шатнаас эхлэхэд тохиромжтой.</p><p>Анх удаа зөв нүүвэл бүтэн од. Буруу нүүдэл бүрд нэг од хасагдана, гэхдээ дор хаяж 1 од үлдэнэ. 💡 нүүх дүрсийг заана (−25%), дахин дарвал нүүдлийг харуулна (−50%). 🌱 шатанд 💡 үнэгүй. Алдсан даалгавраа 10 минутын дараа алдаагүй дахин бодвол алдсан одны тал нь буцаж ирнэ.</p><p><small>Дүрс: Classic Staunton, Chess Mérida (Armando Hernández Marroquín) загвараар, өнгийг өөрчилсөн.</small></p></details></main></div>`;
  bindMute();
  const f = seenIntro && app.querySelector(`.ch-node[data-n="${seenIntro}"]`); if (f) f.scrollIntoView({ block: 'center' }); else scrollTo(0, 0);
}

function shell(app, st, d, k, side) {
  app.innerHTML = `<div class="ch ch-play" style="--c:${LV[d.lv - 1][2]}"><div class="ch-top"><a class="ch-ic" href="#/chess" aria-label="Бүх хичээл рүү буцах">✕</a><div class="ch-dots">${`<button data-k="-1" class="${k < 0 ? 'cur' : ''}" aria-label="Тайлбар">📖</button>`}${d.items.map((it, i) => `<button data-k="${i}" class="${P(st, it).ok ? 'on' : ''}${i === k ? ' cur' : ''}" aria-label="${i + 1}-р даалгавар${P(st, it).ok ? ', бодсон' : ''}">${P(st, it).ok ? '✓' : i + 1}</button>`).join('')}</div>${muteBtn()}</div>
    <main class="ch-main"><div class="ch-say"><span class="kn">${piece('N')}</span><div class="bub"><small>${esc(d.title)}</small><p id="chq" aria-live="polite"></p></div></div><div class="ch-board" id="chb"></div><div class="ch-side"><div class="ch-turn" id="cht"></div><div class="ch-btns" id="chx"></div></div></main></div>`;
  bindMute(); app.querySelectorAll('.ch-dots button').forEach(b => b.onclick = () => +b.dataset.k < 0 ? intro(app, st, d, 0) : play(app, st, d, +b.dataset.k));
  scrollTo(0, 0); return { q: document.getElementById('chq'), t: document.getElementById('cht'), x: document.getElementById('chx'), b: document.getElementById('chb'), root: app.firstElementChild };
}

// Хичээлийн тайлбар: хөлөг дээр нүүдлүүд өөрөө тоглогдоно
function intro(app, st, d, i) {
  const my = ++gen, S = d.intro[i], ui = shell(app, st, d, -1), later = (f, ms) => setTimeout(() => { if (my === gen && ui.b.isConnected) f(); }, ms), first = d.items.findIndex(it => !P(st, it).ok), start = R.parse(S.fen), B = Board(ui.b, { flip: !!S.flip, can: () => [], own: () => false });
  ui.q.innerHTML = S.t; ui.t.innerHTML = d.intro.length > 1 ? d.intro.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('') : ''; ui.t.className = 'ch-pg';
  ui.x.innerHTML = `${i ? '<button class="ch-b2" data-a="p" aria-label="Өмнөх">‹</button>' : ''}<button class="ch-go" data-a="n">${i < d.intro.length - 1 ? 'Цааш ›' : '▶ Бодъё'}</button>`;
  ui.x.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a === 'p') intro(app, st, d, i - 1); else if (a === 'n') { if (i < d.intro.length - 1) intro(app, st, d, i + 1); else play(app, st, d, Math.max(0, first)); } };
  const mv = S.mv || [];
  const run = () => {
    let p = start, left = (S.s || []).map(R.sq), t = 900; B.sync(p, true); B.stars(left); B.last(); B.badge(0); B.mark('hl', (S.hl || []).map(R.sq)); B.arrows(S.arr || []);
    for (const u of mv) {
      const m = R.un(u);
      if (d.lv === 1) { later(() => B.hand(m[0], 1), t); later(() => B.hand(m[1], 1), t + 600); t += 700; }
      later(() => { B.arrows([]); B.mark('hl', []); const cap = !!p.b[m[1]]; p = R.make(p, m); if (S.free) p.t = start.t; B.sync(p); B.last(m[0], m[1]); if (left.includes(m[1])) { left = left.filter(s => s !== m[1]); B.stars(left); snd.star(); } else (cap ? snd.take : snd.move)(); if (R.over(p) === 'mate') B.badge(R.king(p.b, p.t), 'ok', '#'); }, t); t += S.free ? 900 : 1300;
    }
    if (mv.length) { later(() => B.hand(null), t); later(run, t + 1900); }
  };
  run();
}

const PRAISE = ['Гайхалтай!', 'Маш сайн!', 'Яг зөв!', 'Мундаг!', 'Шилдэг нүүдэл!'];
function play(app, st, d, k) {
  if (st.may && !st.may(d.items[k].id)) { gen++; app.innerHTML = `<div class="ch"><div class="ch-top"><a class="ch-ic" href="#/chess" aria-label="Бүх хичээл рүү буцах">✕</a><h1></h1>${muteBtn()}</div>${st.full('#/chess')}</div>`; bindMute(); scrollTo(0, 0); return; }
  const my = ++gen, it = d.items[k], pr = it.pr, ui = shell(app, st, d, k), before = R.parse(pr.fen), start = pr.pre ? R.make(before, R.un(pr.pre)) : before, me = pr.side || start.t, had = !!P(st, it).ok, easy = d.lv === 1;
  // ↺ дарвал хүлээгдэж байсан хариу нүүдэл хүчингүй болно (round)
  let round = 0; const later = (f, ms) => { const r = round; setTimeout(() => { if (my === gen && r === round && ui.b.isConnected) f(); }, ms); };
  let p = start, node = pr.tree, left = [], step = 0, miss = 0, help = 0, end = false, cnt = 0, rec = { ...P(st, it) };
  const save = () => { if (had) return; if (!rec.f) rec.f = Date.now(); st.set(it.id, { ...rec }); };
  const say = (t, c = '') => { ui.q.innerHTML = t; ui.root.dataset.m = c; };
  const own = s => R.col(p.b[s]) === me && p.t === me;
  const moves = () => pr.kind === 'stars' ? R.pseudo(p).filter(m => !m[2] || m[2] === 'q') : R.legal(p);
  const B = Board(ui.b, {
    flip: me === 'b', own, can: s => moves().filter(m => m[0] === s), go,
    bad(f, t) { if (pr.kind !== 'stars' && R.pseudo(p).some(m => m[0] === f && m[1] === t)) { snd.no(); say(R.inCheck(p) ? 'Ноён чинь цодтой байна! Эхлээд ноёноо авар.' : 'Ингэж нүүвэл ноён чинь цодонд орно.', 'no'); B.mark('chk', [R.king(p.b, me)]); } }
  });
  const turnTxt = () => { ui.t.className = 'ch-turn ' + me; ui.t.innerHTML = pr.kind === 'stars' ? `<b>${left.length ? '⭐ × ' + left.length : ''}</b>` : pr.kind === 'play' ? `<i></i><b>${cnt} нүүдэл</b>` : `<i></i><b>${me === 'w' ? 'Цагаанаар' : 'Хараар'} нүүнэ</b>`; };
  const pot = () => fmt(st.calc(pr.stars, rec));
  function buttons() {
    if (end) { ui.x.innerHTML = `<button class="ch-b2" data-a="r" aria-label="Дахин тоглох">↺</button><button class="ch-go ok" data-a="n" aria-label="Дараагийнх">Дараагийнх ➜</button>`; ui.x.lastElementChild.focus({ preventScroll: true }); }
    else ui.x.innerHTML = `<button class="ch-b2" data-a="r" aria-label="Эхнээс нь">↺</button><button class="ch-b2 hint" data-a="h">💡 ${easy ? '' : `Сэжүүр${had || help > 1 || (help ? rec.v : rec.h) ? '' : ` <small>−${help ? 50 : 25}%</small>`}`}</button>${had ? '<span class="had">✓ Бодсон</span>' : `<span class="had">${pot()} ⭐</span>`}`;
  }
  function reset() { round++; p = start; node = pr.tree; step = 0; cnt = 0; left = (pr.s || []).map(R.sq); help = 0; end = false; B.sync(pr.pre ? before : p); B.stars(left); B.last(); B.badge(0); B.arrows([]); B.mark('hl', []); say(pr.q); turnTxt(); buttons();
    if (!pr.pre) { guide(); B.live = true; return; }
    // pre: өрсөлдөгчийн сүүлийн нүүдлийг эхлээд тоглож үзүүлнэ
    B.live = false; later(() => { const m = R.un(pr.pre); B.sync(p); B.last(m[0], m[1]); snd.move(); guide(); B.live = true; }, 800);
  }
  // Гарааны хичээлд дараагийн нүүдлийг сумаар заана (show), дараагийн даалгаварт өөрөө санана
  function guide() { if (pr.kind === 'open') { say((pr.say && pr.say[step]) || pr.q); if (pr.show) B.arrows([pr.mv[step]]); } }
  function best() {
    if (pr.kind === 'open') return pr.mv[step]; if (pr.kind === 'line') return Object.keys(node)[0];
    if (pr.kind === 'stars') { const s = solveStars(p, left, pr.cap); return s && s.length ? R.uci(s[0]) : null; }
    const m = R.legal(p).find(x => R.over(R.make(p, x)) === 'mate'); return m ? R.uci(m) : null;
  }
  function hint() {
    if (end || !B.live) return; const u = best();
    if (!easy && !had) { if (!rec.h) { rec.h = Date.now(); save(); } else if (help && u && !rec.v) { rec.v = Date.now(); save(); } }
    if (had && st.mend) st.mend(it.id, pr.stars, false);
    if (!u) { say('💡 ' + (pr.tips ? pr.tips[help % pr.tips.length] : pr.q)); help++; buttons(); return; }
    help++; if (help === 1) { B.mark('hl', [R.sq(u.slice(0, 2))]); if (pr.tip) say('💡 ' + pr.tip); } else B.arrows([u]); buttons();
  }
  function wrong(m, txt, by) {
    B.live = false; miss++; snd.no(); B.badge(m[1], 'no', '✕'); if (by != null && by >= 0) B.arrows([R.nm(by) + R.nm(m[1])], 'red'); say(txt || pick(['Энэ биш байна. Дахин бод!', 'Өөр нүүдэл хайгаад үз.', 'Арай биш. Чи чадна!']), 'no');
    if (!had) { rec.w = (rec.w || 0) + 1; save(); } else if (st.mend) st.mend(it.id, pr.stars, false);
  }
  const pick = L => L[Math.floor(Math.random() * L.length)];
  function back(q) { later(() => { B.badge(0); B.arrows([]); B.sync(q); B.last(); B.live = true; buttons(); if (miss >= 2 && easy) { help = 1; hint(); } else if (pr.kind === 'open' && miss) { B.arrows([pr.mv[step]]); } }, 1150); }
  function good(m) {
    end = true; B.live = false; B.arrows([]); B.mark('hl', []); if (m) B.badge(m[1], 'ok', '✓'); snd.good();
    let plus = 0; if (!had) { rec.ok = Date.now(); rec.e = plus = st.calc(pr.stars, rec); save(); } else if (st.mend) plus = st.mend(it.id, pr.stars, true);
    say(`<b>${pick(PRAISE)}</b> ${pr.why || ''}`, 'ok'); ui.t.innerHTML = plus ? `<b class="plus">+${fmt(plus)} ⭐</b>` : ''; ui.t.className = 'ch-turn done';
    const dot = ui.root.querySelector(`.ch-dots [data-k="${k}"]`); dot.classList.add('on'); dot.textContent = '✓'; buttons(); confetti(ui.root); if (d.items.some(x => !P(st, x).ok)) window.Praise?.ok({ hard: pr.stars >= 3, w: rec.w && !had, el: ui.root });
    later(() => st.party && st.party(), 900);
  }
  const noise = (q, m, n) => (R.inCheck(n) ? snd.check : q.b[m[1]] ? snd.take : snd.move)();
  function go(m) {
    const q = p, n = R.make(p, m), u = R.uci(m); B.arrows([]); B.badge(0); B.mark('hl', []); B.sync(n); B.last(m[0], m[1]); cnt++;
    if (pr.kind === 'stars') {
      n.t = me; n.e = -1; const by = R.attacked(n.b, m[1], R.other(me)); if (by >= 0) { wrong(m, 'Аюултай! Энд чамайг иднэ.', by); return back(q); }
      p = n; if (left.includes(m[1])) { left = left.filter(s => s !== m[1]); B.stars(left); snd.star(); } else noise(q, m, n);
      turnTxt(); if (!left.length && !(pr.cap && p.b.some(x => R.col(x) === R.other(me)))) return good(m);
      if ((q.b[m[1]] || p.b.some(x => x && x.toLowerCase() === 'p' && R.col(x) === me)) && !solveStars(p, left, pr.cap)) { wrong(m, 'Ингэвэл бүгдийг авч чадахгүй. Эхнээс нь!'); return later(() => reset(), 1300); }
      return;
    }
    if (pr.kind === 'open') {
      if (u !== pr.mv[step]) { wrong(m, 'Энэ гараанд өөр нүүдэл хийдэг. Сумыг хар.'); return back(q); }
      p = n; noise(q, m, n); step++; miss = 0; if (step >= pr.mv.length) return good(m);
      B.live = false; return later(() => { const r = R.un(pr.mv[step]), o = p; p = R.make(p, r); step++; B.sync(p); B.last(r[0], r[1]); noise(o, r, p); if (step >= pr.mv.length) return good(); B.live = true; guide(); }, 650);
    }
    const ov = R.over(n);
    if (pr.kind === 'play') {
      p = n; noise(q, m, n); turnTxt(); if (ov === 'mate') { pr.why = `${cnt} нүүдлээр мад тавилаа.`; return good(m); }
      if (ov === 'stale') { wrong(m, 'Пат! Хар нүүх газаргүй ч цодгүй тул тэнцлээ. Эхнээс нь.'); return later(() => reset(), 2600); }
      B.live = false; return later(() => {
        const r = botMove(p), o = p; p = R.make(p, r); B.sync(p); B.last(r[0], r[1]); noise(o, r, p);
        if (o.b[r[1]]) { wrong(r, 'Өө, дүрсээ алдлаа. Дүрсээ ноёнд ойртуулахдаа болгоомжтой! Эхнээс нь.'); return later(() => reset(), 2600); }
        B.live = true; help = 0; buttons();
      }, 450);
    }
    // line
    const hit = u in node;
    if (!hit && ov !== 'mate') { if ((step ? [] : pr.alt || []).includes(u)) { B.live = false; B.badge(m[1], 'alt', '!'); snd.move(); say('Сайн нүүдэл байна! Гэхдээ <b>бүр хүчтэй</b> нүүдэл бий.'); return back(q); } wrong(m, ov === 'stale' ? 'Пат! Хар цодгүй ч нүүх газаргүй, тэнцлээ.' : pr.no, null); return back(q); }
    p = n; noise(q, m, n); const nx = hit ? node[u] : null; if (!nx) return good(m);
    step++; miss = 0; help = 0; B.live = false; B.badge(m[1], 'ok', '✓'); say('Зөв! Үргэлжлүүл…', 'ok');
    later(() => { const r = R.un(nx[0]), o = p; p = R.make(p, r); node = nx[1]; B.badge(0); B.sync(p); B.last(r[0], r[1]); noise(o, r, p); say('Одоо яах вэ?'); buttons(); B.live = true; }, 850);
  }
  ui.x.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a === 'r') reset(); else if (a === 'h') hint(); else if (a === 'n') { const n = d.items.findIndex((x, i) => i > k && !P(st, x).ok), f = d.items.findIndex(x => !P(st, x).ok); if (n >= 0) play(app, st, d, n); else if (f >= 0) play(app, st, d, f); else if (had && k + 1 < d.items.length) play(app, st, d, k + 1); else finish(app, st, d); } };
  B.sync(before, true); reset();
}
function finish(app, st, d) {
  gen++; const got = dayGot(d, st), max = d.items.length * d.items[0].pr.stars, next = book.days.find(x => x.n > d.n && dayOk(x, st) < x.items.length);
  app.innerHTML = `<div class="ch ch-fin" style="--c:${LV[d.lv - 1][2]}"><div class="ch-top"><a class="ch-ic" href="#/chess" aria-label="Бүх хичээл рүү буцах">✕</a><h1></h1>${muteBtn()}</div><main><div class="medal">${d.icon.length === 1 && /[a-z]/i.test(d.icon) ? piece(d.icon) : d.icon}</div><h2>Хичээл дууслаа!</h2><p>${esc(d.title)}</p><p class="tot">⭐ ${fmtT(got)} / ${max}</p>${next ? `<a class="ch-go" href="#/chess/${next.n}">▶ ${esc(next.title)}</a>` : ''}<a class="ch-b2" href="#/chess">Бүх хичээл</a></main></div>`;
  bindMute(); snd.win(); confetti(app.firstElementChild); window.Praise?.done(app.firstElementChild);
}
function confetti(el) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const c = document.createElement('div'); c.className = 'ch-conf'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 60}ms;background:${['#ffc21a', '#2fae66', '#3b82f6', '#f0483e'][i % 4]}"></i>`).join(''); el.append(c); setTimeout(() => c.remove(), 2200);
}
window.ChessUI = {
  rules: R, solveStars, botMove, piece, Board, snd, mute, confetti, // js/fun.js мөн хэрэглэнэ
  stop() { gen++; window.Praise?.stop(); document.documentElement.classList.remove('ch-on'); },
  async view(app, parts, st) {
    gen++; document.documentElement.classList.add('ch-on');
    if (!book) { app.innerHTML = '<p class="loading">Ачаалж байна…</p>'; book = await st.load(); }
    const d = book.days[+parts[0] - 1]; if (!d) return home(app, st);
    seenIntro = d.n; if (d.items[+parts[1] - 1]) return play(app, st, d, +parts[1] - 1);
    const k = d.items.findIndex(it => !P(st, it).ok); if (k < 1) intro(app, st, d, 0); else play(app, st, d, k);
  }
};
})();
