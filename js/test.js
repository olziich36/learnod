/* Өдрийн шалгалт, өдөрт 2: эхлээд 📘 заавартай, дууссаны дараа ✍️ зааваргүй (төстэй бодлого, зөвхөн хариу). Тус бүр 10 бодлого, 100 оноо.
   app.js анх нээхэд л ачаална (#/test).
   Заавартайн зорилго нь бөглөх явцдаа бодлогоо ойлгуулах: алхам бүрийн дараа зөв, бурууг хэлж, яагаад гэдгийг тайлбарлана.
   Бодлого: data/test/<дэвтэр>.json = {түлхүүр: {q: асуулт, s: [[заавар, үйлдэл, хариу, өмнөх санаа 💡, дараах тайлбар]…], u: нэгж, k: ижил асуулттай «Гацлаа» түлхүүрүүд,
   p: [зааваргүй шалгалтын төстэй асуулт, хариу, нэгж]}}.
   Сүүлийн алхмын хариу нь бодлогын хариу. Нэг бодлого 10 оноо: алхмууд 5, хариу 5. Хоёр дахь оролдлогод тал оноо, дараа нь зөвийг нь харуулна.
   Явц: "dtest" дэвтэр, ӨДӨР мөр заавартай, ӨДӨР-2 мөр зааваргүй (ta хариунууд, -1 = бичээгүй): tg анги, tq асуултууд, tb «Гацлаа» хаах түлхүүрүүд, tx бичсэн үйлдлүүд, tt алхам бүрийн төлөв,
   tp бодлого бүрийн оноо, sc нийт оноо, ts эхэлсэн цаг, tl зөвшөөрсөн минут, to цаг нь дууссан. Сервер явцад зөвхөн тоо хадгалдаг тул бичсэн үйлдлийг pack()-аар тоо болгож хадгална. */
(() => {
'use strict';
// Дэвтрийн дараалал app.js-ийн DayTest.BOOKS-той ижил: асуултын код үүнээс хамаарна. Шинэ дэвтрийг зөвхөн төгсгөлд нь нэмнэ.
const BOOKS = ['wb1', 'wb2', 'wb3', 'phys7', 'olymp7'], N = 10, DAY = 864e5, WAIT = 3 * DAY;
const HARD = { wb1: 1, wb2: 2, wb3: 3, phys7: 3, olymp7: 4 };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const data = {};
const load = ids => Promise.all(ids.map(async b => { if (!data[b]) { const r = await fetch(`data/test/${b}.json`); if (!r.ok) throw new Error('Шалгалтын бодлогыг ачаалж чадсангүй'); data[b] = await r.json(); } }));

/* ---------- Код ---------- */
const code = (b, key) => { const [d, k] = key.split('-').map(Number); return (BOOKS.indexOf(b) + 1) * 1e5 + d * 1e3 + k; };
const decode = n => ({ b: BOOKS[Math.floor(n / 1e5) - 1], day: Math.floor(n / 1e3) % 100, key: `${Math.floor(n / 1e3) % 100}-${n % 1e3}` });
const booksOf = rows => [...new Set(rows.flatMap(r => (r.tq || []).map(n => decode(n).b)))].filter(b => BOOKS.includes(b));
const item = n => { const c = decode(n); return data[c.b]?.[c.key]; };
const same = n => [n, ...(item(n)?.k || []).map(k => code(decode(n).b, k))]; // ижил асуулттай бодлогууд
const ALPH = '0123456789+-*/(),=;|~', BASE = ALPH.length + 1, CH = 11;
function pack(s) { const out = []; for (let i = 0; i < s.length; i += CH) { let n = 0; for (const c of s.slice(i, i + CH)) n = n * BASE + ALPH.indexOf(c) + 1; out.push(n); } return out; }
function unpack(a) { return (a || []).map(n => { let s = ''; while (n > 0) { s = (ALPH[n % BASE - 1] || '') + s; n = Math.floor(n / BASE); } return s; }).join(''); }
const plain = s => String(s || '').replace(/[×·xXхХ]/g, '*').replace(/[:÷]/g, '/').replace(/[−–—]/g, '-').replace(/\./g, ',').replace(/[^0-9+\-*/(),]/g, '');
const pretty = s => String(s || '').replace(/\*/g, '×').replace(/\//g, ':').replace(/-/g, '−');
const spaced = s => /^[\d,]*\([\d,]*$/.test(s || '') ? s.replace('(', ' ? ') : pretty(s).replace(/\s*([+−×:])\s*/g, ' $1 ');
const numTxt = v => String(v).replace('.', ',');
// {own: 0|1, L: [[үйлдэл, хариу]…]} ↔ "~a=b;c=d"
const enc = A => A.map(a => (a.own ? '~' : '') + a.L.map(l => plain(l[0]) + '=' + plain(l[1])).join(';')).join('|');
const dec = s => s.split('|').map(t => ({ own: t[0] === '~' ? 1 : 0, L: t.replace('~', '').split(';').map(l => { const [e, r] = l.split('='); return [e || '', r || '']; }) }));

// Тэмдэг дэлгэцэд бэлэн, хүүхэд зөвхөн тоогоо бичнэ: "(5 + 3) × 2" → (▢ + ▢) × ▢. Нүднүүдийг бөглөсөн үйлдэл болгож хадгална.
const parts = canon => plain(canon).split(/([\d,]+)/); // тэгш байрлалд тэмдэг, сондгойд тоо
const boxes = (canon, s) => { const m = new RegExp('^' + parts(canon).map((x, i) => i % 2 ? '([\\d,]*)' : x.replace(/[^\d,]/g, '\\$&')).join('') + '$').exec(plain(s)); return m ? m.slice(1) : parts(canon).filter((_, i) => i % 2).map(() => ''); };
const join = (canon, B) => B.some(Boolean) ? parts(canon).map((x, i) => i % 2 ? B[(i - 1) / 2] : x).join('') : '';
// Өөр арга: нэг мөрөнд хоёр тоо, тэмдгийг жагсаалтаас сонгоно. Сонгоогүй тэмдгийг "(" гэж хадгална.
const pair = s => { const m = /^([\d,]*)([-+*/(])([\d,]*)$/.exec(plain(s)); return m ? [m[1], m[2] === '(' ? '' : m[2], m[3]] : ['', '', '']; };
const unpair = ([a, o, b]) => a || b || o ? a + (o || '(') + b : '';

/* ---------- Шалгах ---------- */
// Илэрхийллийг бодно. Буруу бичсэн бол null.
function calc(s) {
  s = plain(s).replace(/,/g, '.'); let i = 0, ops = 0;
  const num = () => { if (s[i] === '(') { i++; const v = sum(); if (s[i] !== ')') throw 0; i++; return v; } const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const mul = () => { let v = num(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], w = num(); ops++; if (o === '/' && !w) throw 0; v = o === '*' ? v * w : v / w; } return v; };
  const sum = () => { let v = mul(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], w = mul(); ops++; v = o === '+' ? v + w : v - w; } return v; };
  try { const v = sum(); return i === s.length ? { v, ops } : null; } catch (e) { return null; }
}
const eq = (a, b) => a != null && b != null && Math.abs(a - b) < 1e-6;
const val = s => { const c = calc(s); return c && !c.ops ? c.v : null; };
// Хариугаа мэдээд «42 + 0», «42 × 1» гэж бичсэнийг үйлдэлд тооцохгүй
const idle = s => /^(0\+[\d,]+|[\d,]+[+-]0|1\*[\d,]+|[\d,]+[*/]1)$/.test(plain(s).replace(/[()]/g, ''));
const works = (l, canon) => { const c = calc(l[0]); return !!c && c.ops > 0 && eq(c.v, val(l[1])) && (!idle(l[0]) || !!canon && idle(canon)); };
function grade(it, a) {
  const n = it.s.length, goal = it.s[n - 1][2], full = a.L.filter(l => l[0] || l[1]), last = a.own ? full[full.length - 1] : a.L[n - 1];
  const ans = !!last && eq(val(last[1]), goal);
  let ok, part;
  if (a.own) {
    ok = full.map(l => works(l, l[0]));
    // Өөр арга: хариу зөв, бүх мөр үнэн, дор хаяж 2 үйлдэлтэй бол бүтэн. Эс бөгөөс зааврын аль алхмыг олсноор нь.
    const ops = full.reduce((s, l) => s + (idle(l[0]) ? 0 : calc(l[0])?.ops || 0), 0);
    if (ans && ok.every(Boolean) && ops >= 2) part = 1;
    else part = it.s.filter(s => full.some(l => works(l, s[1]) && eq(val(l[1]), s[2]))).length / n;
  } else {
    ok = it.s.map((s, i) => works(a.L[i] || ['', ''], s[1]) && eq(val(a.L[i][1]), s[2]));
    part = ok.filter(Boolean).length / n;
  }
  return { ans, ok, pts: Math.round(part * 5) + (ans ? 5 : 0) };
}
// Алхмын төлөв: 0 бодоогүй, 1 эхний удаад зөв, 2 хоёр дахь удаад зөв, 3 хоёр удаа алдаж хариуг нь харсан, 4 нэг алдсан. Өөр аргаар бодвол нэг л төлөв.
const packSt = st => st.reduce((n, x, j) => n + x * 10 ** j, 0), unpackSt = (n, len) => Array.from({ length: len }, (_, j) => Math.floor((n || 0) / 10 ** j) % 10);
const isDone = x => x > 0 && x < 4, part = x => x === 1 ? 1 : x === 2 ? .5 : 0;
const stLen = (a, it) => a.own ? 1 : it.s.length;
const solved = a => a.st.every(isDone);
function points(it, a) {
  if (!a.own) return Math.round(a.st.reduce((s, x) => s + part(x), 0) / a.st.length * 5 + part(a.st[a.st.length - 1]) * 5);
  return part(a.st[0]) ? part(a.st[0]) * 10 : a.st[0] === 3 ? Math.min(4, grade(it, a).pts) : 0;
}
// Од бодлогын хүндрэлээр: анги бүрийн дээд од, шалгалт дотроо хүнд дэвтрийн бодлого илүү жинтэй. Зааваргүй нь илүү их одтой.
const MAX = { 4: [8, 12], 5: [9, 15], 6: [9, 18], 7: [10, 20] };
function starsOf(tq, tp, max) {
  const w = tq.map(n => HARD[decode(n).b]), all = w.reduce((a, b) => a + b, 0);
  return Math.round(max * w.reduce((s, x, i) => s + x * tp[i] / 10, 0) / all);
}
const part2 = r => !!r.ta;

/* ---------- Сонгох ---------- */
// Дэвтэр бүрээс хэдэн бодлого орох вэ: хүндрэл нь шалгалт бүрд ижил
const MIX = { 4: { wb1: 7, wb2: 3 }, 5: { wb2: 4, wb3: 6 }, 6: { wb3: 6, olymp7: 4 }, 7: { olymp7: 7, phys7: 3 } };
// Сул сэдвээс нь: алдсан, сэжүүр, бодолт, «Гацлаа» хэрэглэсэн хувь өндөр сэдэв түрүүлнэ. Өмнөх шалгалтад орсон бодлого давтагдахгүй.
// Бүгдийг нь дуусгасны дараа л алдсанаасаа эхлэн дахин ирнэ. «Гацлаа»-гаар үзсэн бодлого 3 хоног хойшилно.
function choose(ids, grade, prog, tests, now) {
  const topic = (b, day) => (b.startsWith('wb') ? 'wb' : b) + '|' + day, T = {}, at = k => T[k] ||= { k, tried: 0, bad: 0 };
  const used = {}, helped = {};
  for (const b of ids) for (const [i, p] of Object.entries(prog[b] || {})) {
    const m = /^(\d+)-(\d+)$/.exec(i); if (!m) continue;
    const bad = p.w || p.h || p.v && p.self == null || p.self === 0 || p.gk, t = at(topic(b, +m[1]));
    if (p.ok || bad) t.tried++; if (bad) t.bad++;
    if (p.gk?.length) helped[code(b, i)] = Math.max(...p.gk);
  }
  for (const r of tests) (r.tq || []).forEach((n, i) => { const c = decode(n), bad = (r.tp?.[i] ?? 10) < 7, t = at(topic(c.b, c.day)); t.tried++; if (bad) t.bad++; for (const x of same(n)) used[x] = bad ? 1 : 2; });
  const pool = ids.flatMap(b => Object.entries(data[b]).map(([key, it]) => {
    const n = code(b, key), L = same(n), was = Math.max(...L.map(x => used[x] || 0)), late = L.some(x => now - (helped[x] || 0) < WAIT);
    // 0 шинэ, 1 саяхан зааврыг нь үзсэн, 2 шалгалтад алдсан, 3 шалгалтад зөв бодсон
    return { n, t: at(topic(b, +key.split('-')[0])), b, it, L, o: (was ? 1 + was : late ? 1 : 0) * 10 + Math.random() };
  })).sort((x, y) => x.o - y.o);
  const w = t => (t.tried ? (t.bad + .3) / (t.tried + 1) + .15 : .1) + Math.random() * .12;
  const order = [...new Set(pool.map(x => x.t))].map(t => ({ t, w: w(t) })).sort((a, b) => b.w - a.w).map(x => x.t);
  const out = [], left = { ...MIX[grade] };
  // Сул сэдвүүдээс нэг нэгээр нь тойрч авна, нэг сэдвээс 2-оос олныг авахгүй байхыг эрмэлзэнэ
  for (const [top, quota] of [[10, 1], [20, 1], [30, 1], [10, 0], [20, 0], [99, 0]]) for (let i = 0; i < N; i++) for (const t of order) {
    if (out.length >= N) break; if (out.filter(x => x.t === t).length > i) continue;
    const x = pool.find(x => x.t === t && x.o < top && !out.some(y => y.L.includes(x.n)) && (!quota || left[x.b] > 0)); if (x) { out.push(x); left[x.b]--; }
  }
  return out.sort((x, y) => HARD[x.b] - HARD[y.b] || x.it.s.length - y.it.s.length).map(x => x.n);
}

/* ---------- Хариуны дэлгэрэнгүй: хүүхэд, эцэг эх хоёуланд ---------- */
function review(row, open) {
  const A = dec(unpack(row.tx));
  return `<ol class="dt-rev">${(row.tq || []).map((n, i) => {
    const it = item(n), a = A[i] || { own: 0, L: [] }, pts = row.tp?.[i] ?? 0; if (!it) return '';
    const g = grade(it, a), full = a.L.filter(l => l[0] || l[1]), st = row.tt ? unpackSt(row.tt[i], stLen(a, it)) : null, line = (l, ok, x) => `<li class="${ok ? 'y' : 'n'}">${ok ? '✓' : '✗'} ${l[0] || l[1] ? `${esc(spaced(l[0])) || '…'} = ${esc(pretty(l[1])) || '…'}` : 'бичээгүй'}${x === 2 ? ' <small>2 дахь оролдлогоор</small>' : x === 3 ? ' <small>2 удаа алдсан</small>' : ''}</li>`;
    const mine = a.own ? full.map((l, j) => line(l, g.ok[j], j === full.length - 1 && st?.[0])) : it.s.map((_, j) => line(a.L[j] || ['', ''], g.ok[j], st?.[j]));
    return `<li class="${pts === 10 ? 'full' : pts >= 5 ? 'half' : 'zero'}"><details${open && pts < 10 ? ' open' : ''}><summary><b>${i + 1}</b><span>${it.q}</span><em>${pts} / 10</em></summary>
      <div class="dt-two"><div><h4>${a.own ? 'Бичсэн бодолт (өөрөөр бодсон)' : 'Бичсэн бодолт'}</h4><ul>${mine.join('') || '<li class="n">бичээгүй</li>'}</ul></div>
      <div><h4>Зөв бодолт</h4><ul>${it.s.map((s, j) => `<li><small>${j + 1}-р алхам. ${esc(s[0])}</small>${esc(s[1])} = <b>${esc(numTxt(s[2]))}</b>${s[4] ? `<small>${s[4]}</small>` : ''}</li>`).join('')}</ul><p>Хариу: <b>${esc(numTxt(it.s[it.s.length - 1][2]))}${it.u ? ' ' + esc(it.u) : ''}</b></p></div></div></details></li>`;
  }).join('')}</ol>`;
}
const isoDay = id => `${+id.slice(4, 6)}/${+id.slice(6, 8)}`;

// Зааваргүй шалгалтын хариу: буруу байвал ижил аргаар бодсон заавартай бодлогыг нь жишээ болгож харуулна
function review2(row, open) {
  return `<ol class="dt-rev">${row.tq.map((n, i) => {
    const it = item(n), a = row.ta[i], ok = row.tp[i] === 10; if (!it?.p) return ''; const [q, ans, u] = it.p;
    return `<li class="${ok ? 'full' : 'zero'}"><details${open && !ok ? ' open' : ''}><summary><b>${i + 1}</b><span>${q}</span><em>${ok ? '✓' : '✗'}</em></summary>
      <div class="dt-two"><div><h4>Бичсэн хариу</h4><ul><li class="${ok ? 'y' : 'n'}">${a < 0 ? 'бичээгүй' : esc(numTxt(a))}</li></ul><p>Зөв хариу: <b>${esc(numTxt(ans))}${u ? ' ' + esc(u) : ''}</b></p></div>
      <div><h4>Ийм аргаар бодно. Жишээ: ${it.q}</h4><ul>${it.s.map((s, j) => `<li><small>${j + 1}-р алхам. ${esc(s[0])}</small>${esc(s[1])} = <b>${esc(numTxt(s[2]))}</b></li>`).join('')}</ul></div></div></details></li>`;
  }).join('')}</ol>`;
}
const reviewAny = (row, open) => part2(row) ? review2(row, open) : review(row, open);

/* ---------- Цаг ---------- */
// tl: зөвшөөрсөн минут. Эхэлсэн цагаас (ts) тоолох тул хуудсыг хаах, дахин ачаалах нь цагийг зогсоохгүй. tl-гүй мөр (цаг нэмэхээс өмнө эхэлсэн) хязгааргүй.
const MIN = [40, 30]; // заавартай, зааваргүй
const endOf = r => r?.tl ? r.ts + r.tl * 6e4 : Infinity;
const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const clockHtml = () => S.end < Infinity ? `<div class="dt-clock${S.end - S.env.now() <= 5 * 6e4 ? ' low' : ''}"><span role="timer" aria-label="Үлдсэн цаг">⏱ <b>${clock(Math.max(0, S.end - S.env.now()))}</b></span><i role="status"></i></div>` : '';
// Хадгалсан мөрөөс бичсэн зүйлсийг нь сэргээнэ
function restore(row) {
  const old = row.tx ? dec(unpack(row.tx)) : [];
  return row.tq.map((n, i) => { const len = item(n).s.length, o = old[i], st = L => unpackSt(row.tt?.[i], L); return o?.own ? { ...o, st: st(1) } : { own: 0, st: st(len), L: Array.from({ length: len }, (_, j) => o?.L[j] || ['', '']) }; });
}
// Шалгалтыг хааж оноо өгнө. Зөв бичээд «Шалгах» дарж амжаагүй алхмыг ч тооцно.
function close(key, r, env, late) {
  const tg = r.tg || env.grade, max = MAX[tg] || [10, 20], done = { ts: r.ts || env.now(), tg, ...(r.tl ? { tl: r.tl } : {}), ...(late ? { to: 1 } : {}), ok: late ? Math.min(Date.now(), endOf(r)) : Date.now() };
  if (part2(r)) { const tp = r.ta.map((x, i) => eq(x, item(r.tq[i]).p[1]) ? 10 : 0); return { tq: r.tq, ta: r.ta, tp, sc: Math.round(tp.reduce((a, b) => a + b, 0) * 10 / tp.length), ...done, e: starsOf(r.tq, tp, max[1]) }; }
  const A = restore(r);
  A.forEach((a, i) => { const it = item(r.tq[i]), j = a.st.findIndex(x => !isDone(x)); if (j < 0) return; const g = grade(it, a); if (a.own ? g.pts === 10 : g.ok[j]) a.st[j] = a.st[j] === 4 ? 2 : 1; });
  const tp = r.tq.map((n, i) => points(item(n), A[i])), sc = tp.reduce((a, b) => a + b, 0);
  return { tq: r.tq, tx: pack(enc(A)), tt: A.map(a => packSt(a.st)), tp, sc, ...done, e: key < '20261223' ? Math.round(sc / 10) : starsOf(r.tq, tp, max[0]) };
}

/* ---------- Дэлгэц ---------- */
const MISS = 'Энэ алхам буруу байсан. Дахин нэг оролдоорой.';
// Юун дээр алдсаныг хэлнэ, хариуг нь хэлэхгүй
function hintStep(s, l) {
  const c = calc(l[0]), v = c?.v, r = val(l[1]);
  if (eq(v, s[2])) return 'Тоонууд чинь зөв. Харин тооцоогоо дахин шалгаарай.';
  if (eq(r, s[2])) return 'Хариу чинь зөв. Харин нүдэнд бичсэн тоонууд чинь энэ хариуг өгөхгүй байна.';
  return eq(v, r) ? 'Тооцоо чинь зөв. Харин тоонуудаа бодлогоос дахин харж сонгоорой.' : 'Асуултыг дахин уншаад, аль тоог хаана тавихаа бодоорой.';
}
function hintOwn(a, g) {
  const bad = a.L.filter(l => l[0] || l[1]).findIndex((_, i) => !g.ok[i]);
  return bad >= 0 ? `${bad + 1}-р мөрийн тооцоо буруу байна. Дахин шалгаарай.` : g.ans ? 'Хариу чинь зөв. Яаж олсноо дор хаяж 2 үйлдлээр бичээрэй.' : 'Тооцоо чинь зөв, харин бодлогын хариу өөр. Юуг асуусныг дахин уншаарай.';
}
const padHtml = enter => `<div class="dt-pad" role="group" aria-label="Тооны товчлуур">${['7', '8', '9', '⌫', '4', '5', '6', ',', '1', '2', '3', '↵', '0'].map(k => `<button data-k="${k}" class="${k === '↵' ? 'go' : k === '⌫' ? 'op' : k === '0' ? 'zero' : ''}" aria-label="${{ '⌫': 'Арилгах', '↵': enter, ',': 'Таслал' }[k] || k}">${k}</button>`).join('')}</div>`;
function bindPad(el, cur, next) {
  const pad = el.querySelector('.dt-pad'); pad.onpointerdown = e => e.preventDefault();
  pad.onclick = e => {
    const k = e.target.closest('[data-k]')?.dataset.k, i = cur(); if (!k || !i) return;
    if (document.activeElement !== i) i.focus();
    if (k === '↵') return next(i);
    const s = i.selectionStart ?? i.value.length, t = i.selectionEnd ?? s;
    if (k === '⌫') i.setRangeText('', s === t ? Math.max(0, s - 1) : s, t, 'end'); else if (i.value.length - (t - s) < i.maxLength) i.setRangeText(k, s, t, 'end');
    i.dispatchEvent(new Event('input'));
  };
}
// env: {head, leo, name, ids, prog, get(id), set(id, row), grade, rows(), here(), today(), now(), sync(), done(e)}
let S = null; // нээлттэй шалгалт: {id, tq, A, at, el, env}
const view = {
  async show(el, env) {
    const id = env.today(), row = env.get(id), max = MAX[env.grade] || [];
    S = null;
    if (!env.ids.length) { el.innerHTML = `${env.head}<main class="wrap dt"><section class="panel center"><h1>🎯 Өдрийн шалгалт</h1><p>Чамд одоогоор шалгалтын бодлоготой дэвтэр оноогоогүй байна. Ээж аавдаа хэлээрэй.</p></section></main>`; return; }
    await load([...new Set([...env.ids, ...booksOf(env.rows().map(x => x[1]))])]); if (!env.here()) return;
    if (env.rows().some(([, r]) => r.tq && !r.ok && endOf(r) <= env.now())) { await env.sync(); if (!env.here()) return; this.settle(env); return this.show(el, env); }
    if (row?.ok) { const r2 = env.get(id + '-2'); return r2?.tq && !r2.ok ? this.begin2(el, env, id, r2) : this.result(el, env, id); }
    // Дуусгаагүй байхад анги нь өөрчлөгдсөн бол ангийнх нь шинэ шалгалтаар солино
    const mine = r => r?.tq?.length && (r.ok || (r.tg ? r.tg === env.grade : r.tq.every(n => env.ids.includes(decode(n).b))));
    if (mine(row)) return this.begin(el, env, id, row);
    const past = env.rows().filter(([, r]) => r.ok).slice(-12);
    el.innerHTML = `${env.head}<main class="wrap dt"><section class="panel dt-in"><div class="hero-leo">${env.leo}</div><h1>📘 Заавартай шалгалт</h1><p class="dt-gr">${env.grade}-р анги</p>
      <p><b>10 бодлого, ${max[0]} хүртэл ⭐.</b> <b>⏱ ${MIN[0]} минут.</b></p><p>Дуусгавал ✍️ зааваргүй шалгалт нээгдэнэ: төстэй бодлого, ${max[1]} хүртэл ⭐.</p>
      <ol><li>Алхам бүрийн хоосон нүдэнд <b>зөвхөн тоогоо</b> бичээд «Шалгах» дар. Тэмдэг нь бэлэн байгаа.</li><li>Алдвал <b>дахин нэг оролдоно</b>, тал оноо авна. Дараа нь зөвийг нь тайлбарлаж өгнө.</li><li>Өөр аргаар бодсон бол «Би өөрөөр бодсон» гэж дараад тоогоо бичиж, тэмдгээ сонго.</li><li>Эхлүүлсний дараа <b>цаг зогсохгүй</b>, хуудсыг хаасан ч үргэлжилнэ. Цаг дуусахад тэр хүртэл бодсоноор чинь оноо өгнө.</li><li>Хүнд бодлого <b>илүү их од</b> авчирна.</li></ol>
      <div class="dt-ex" aria-label="Жишээ"><small>Жишээ. 3 хайрцагт 12, 12 алим байв. 6-г нь идэв. Хэдэн алим үлдсэн бэ?</small><p>1-р алхам. Нийт алим: <b>3 × 12</b> = <b>36</b></p><p>2-р алхам. Үлдсэн алим: <b>36 − 6</b> = <b>30</b></p></div>
      <button class="btn pri" id="dtgo">Шалгалтаа эхлэх ▶</button></section>${past.length ? `<section class="panel"><h2>Өмнөх шалгалтууд</h2><div class="dt-past">${past.map(([i, r]) => `<div><i style="height:${Math.max(4, r.sc * .7)}px"></i><b>${r.sc}</b><small>${part2(r) ? '✍️' : '📘'} ${isoDay(i)}</small></div>`).join('')}</div></section>` : ''}</main>`;
    el.querySelector('#dtgo').onclick = async e => {
      e.target.disabled = true; await env.sync(); // өөр төхөөрөмж дээр эхэлсэн, өгсөн эсэхийг эхлээд шалгана
      if (!env.here()) return;
      const r = env.get(id); if (mine(r)) return this.show(el, env);
      const tq = choose(env.ids, env.grade, env.prog(), env.rows().map(x => x[1]).filter(x => x.ok), env.now());
      const tb = tq.flatMap(n => { const c = decode(n); return c.b === 'olymp7' ? [] : [n, ...(item(n).k || []).map(k => code(c.b, k))]; });
      const row = { tq, tb: [...new Set(tb)], ts: env.now(), tg: env.grade, tl: MIN[0] }; env.set(id, row); this.begin(el, env, id, row);
    };
  },
  begin(el, env, id, row) {
    const A = restore(row), i = A.findIndex(a => !solved(a));
    S = { id, key: id, end: endOf(row), tq: row.tq, A, at: i < 0 ? N - 1 : i, el, env };
    this.draw();
  },
  // Шалгаж болохоор бүрэн бичсэн үү. Өөр аргад хоосон мөр байж болно.
  ready: (a, it, j) => a.own ? a.L.some(l => l[1]) && a.L.every(l => !l[0] && !l[1] || l[1] && pair(l[0]).every(Boolean)) : !!a.L[j][1] && boxes(it.s[j][1], a.L[j][0]).every(Boolean),
  save(now) {
    const s = S; clearTimeout(this.timer);
    const put = () => { const r = s.env.get(s.id); if (r?.ok) return; s.env.set(s.id, { ...r, tq: s.tq, tx: pack(enc(s.A)), tt: s.A.map(a => packSt(a.st)) }); };
    if (now) put(); else this.timer = setTimeout(put, 500);
  },
  leave() { if (S) { if (S.ans) this.save2(true); else this.save(true); S = null; } document.body.classList.remove('dt-on'); },
  draw(focus) {
    const { el, env, tq, A, at } = S, it = item(tq[at]), a = A[at], n = a.L.length, fin = solved(a), cur = a.own ? -1 : a.st.findIndex(x => !isDone(x)), all = A.every(solved);
    document.body.classList.toggle('dt-on', !fin);
    const box = (j, f, v, name) => `<input data-j="${j}" data-f="${f}" value="${esc(v)}" inputmode="none" autocomplete="off" spellcheck="false" maxlength="${f === 'r' ? 8 : 7}" class="${f === 'r' ? 'r' : ''}" aria-label="${j + 1}-р алхам, ${name}">`;
    const sign = (j, o) => `<select data-j="${j}" data-f="o" aria-label="${j + 1}-р алхам, үйлдлийн тэмдэг"><option value="">?</option>${[['+', '+'], ['-', '−'], ['*', '×'], ['/', ':']].map(([v, t]) => `<option value="${v}" ${v === o ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    const head = (j, t) => `<div class="dt-p"><b>${j + 1}-р алхам.</b> ${t}</div>`, tip = t => t ? `<p class="dt-tip">💡 ${t}</p>` : '';
    const eqn = (l, cls, mark) => `<p class="dt-done ${cls}">${mark} ${esc(spaced(l[0]))} = <b>${esc(l[1])}</b></p>`;
    const row = (l, j) => {
      if (a.own) { const B = pair(l[0]); return `<li>${head(j, j === n - 1 && j ? 'Сүүлийн үйлдэл, хариу' : 'Үйлдэл')}${fin ? (l[1] ? eqn(l, works(l, l[0]) ? 'y' : 'n', works(l, l[0]) ? '✓' : '✗') : '') : `<div class="dt-l">${box(j, 0, B[0], '1-р тоо')}${sign(j, B[1])}${box(j, 2, B[2], '2-р тоо')}<span class="dt-eq">= ${box(j, 'r', l[1], 'хариу')}</span></div>`}</li>`; }
      const s = it.s[j], x = a.st[j];
      if (isDone(x)) return `<li class="ok">${head(j, esc(s[0]))}${x === 3 ? eqn(l, 'n', '✗') + eqn([s[1], numTxt(s[2])], 'y', 'Зөв нь:') : eqn(l, 'y', '✓')}${s[4] ? `<p class="dt-why">${s[4]}</p>` : ''}</li>`;
      if (j !== cur) return `<li class="lock">${j + 1}-р алхам</li>`; // дараагийн алхмын заавар өмнөх хариуг хэлж болзошгүй
      let k = 0; const B = boxes(s[1], l[0]);
      return `<li>${tip(s[3])}${head(j, esc(s[0]))}<div class="dt-l">${parts(s[1]).map((x, i) => i % 2 ? box(j, k, B[k++], `${k}-р тоо`) : x && `<span>${esc(pretty(x))}</span>`).join('')}<span class="dt-eq">= ${box(j, 'r', l[1], 'хариу')}</span></div></li>`;
    };
    const missed = a.own ? a.st[0] === 4 : a.st[cur] === 4, pts = points(it, a);
    const teach = a.own && a.st[0] === 3 ? `<div class="dt-why"><b>Зөв бодолт</b>${it.s.map((s, j) => `<br>${j + 1}. ${esc(s[0])} ${esc(s[1])} = <b>${esc(numTxt(s[2]))}</b>`).join('')}</div>` : '';
    el.innerHTML = `${env.head}<main class="wrap dt">${clockHtml()}<nav class="dt-dots" aria-label="Бодлогууд">${A.map((x, i) => `<button data-go="${i}" class="${i === at ? 'on' : ''}${solved(x) ? ' f' : x.st.some(Boolean) || x.L.some(l => l[0] || l[1]) ? ' h' : ''}" aria-label="${i + 1}-р бодлого${solved(x) ? ', дууссан' : ''}" ${i === at ? 'aria-current="step"' : ''}>${i + 1}</button>`).join('')}</nav>
      <section class="panel dt-q"><span class="tag">${env.grade}-р анги · Бодлого ${at + 1} / ${N}</span><p class="q">${it.q}</p>
      <ol class="dt-s">${a.L.map(row).join('')}</ol>${teach}
      <p class="dt-fb${a.msg || missed ? ' on' : ''}" id="dtf" role="status">${a.msg || (missed ? MISS : '')}</p>
      ${fin ? `<p class="dt-fin" tabindex="-1">${pts === 10 ? '🎉 Бүгд зөв!' : pts >= 5 ? '👍 Сайн байна!' : '💪 Дээрх тайлбарыг нэг уншаад цаашаа яв.'} <b>${pts} / 10 оноо</b></p>` : `<button class="btn pri dt-chk" data-chk>Шалгах</button>
      <div class="dt-own">${a.own ? `${n < 6 ? '<button class="btn sm" data-add>+ Алхам нэмэх</button>' : ''}${a.st[0] ? '' : '<button class="linkbtn" data-own="0">Заавраар бодъё</button>'}` : a.st.some(Boolean) ? '' : '<button class="linkbtn" data-own="1">✍️ Би өөрөөр бодсон</button>'}</div>`}
      <div class="dt-nav"><button class="btn" data-go="${at - 1}" ${at ? '' : 'disabled'}>‹ Өмнөх</button>${at < N - 1 ? `<button class="btn${fin ? ' pri' : ''}" data-go="${at + 1}">Дараах ›</button>` : ''}${all || at === N - 1 ? '<button class="btn ok" data-end>Дуусгах ✓</button>' : ''}</div><div id="dtc"></div></section></main>
      ${fin ? '' : padHtml('Дараагийн нүд, шалгах')}`;
    const ins = [...el.querySelectorAll('.dt-l input')];
    const next = i => { const x = ins[ins.indexOf(i) + 1]; if (x) x.focus(); else check(); };
    const say = t => { const f = el.querySelector('#dtf'); f.textContent = t; f.className = 'dt-fb on'; };
    const check = () => {
      if (!this.ready(a, it, cur)) { const x = ins.find(i => !i.value && (!a.own || a.L[+i.dataset.j].some(Boolean))) || el.querySelector('.dt-l select'); say(a.own ? 'Тоо, тэмдэг, хариугаа бүрэн бичээрэй.' : 'Хоосон нүдээ бөглөөрэй.'); x?.focus(); return; }
      const j = a.own ? 0 : cur, g = grade(it, a), right = a.own ? g.pts === 10 : g.ok[j], again = a.st[j] === 4;
      a.st[j] = right ? (again ? 2 : 1) : again ? 3 : 4;
      a.msg = right ? '' : again ? '' : a.own ? hintOwn(a, g) : hintStep(it.s[j], a.L[j]);
      this.save(true); this.draw(); const f = el.querySelector('.dt-fin');
      if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); } else { const t = el.querySelector('.dt-l input'); t.focus({ preventScroll: true }); if (right || again) t.closest('li').scrollIntoView({ block: 'center' }); else t.select(); }
    };
    if (!fin) el.querySelector('[data-chk]').onclick = check;
    const put = e => {
      const j = +e.dataset.j, all = [...el.querySelectorAll(`.dt-l [data-j="${j}"]`)], B = all.filter(x => x.dataset.f !== 'r').map(x => x.value);
      a.L[j] = [a.own ? unpair(B) : join(it.s[j][1], B), all.find(x => x.dataset.f === 'r').value]; this.save();
    };
    el.querySelectorAll('.dt-l select').forEach(x => { x.onchange = () => put(x); });
    ins.forEach(i => {
      i.onfocus = () => { S.cur = i; };
      i.oninput = () => { const v = i.value.replace(/\./g, ',').replace(/[^\d,]/g, ''); if (v !== i.value) { const c = i.selectionStart - (i.value.length - v.length); i.value = v; i.setSelectionRange(c, c); } put(i); };
      // Компьютерийн гараар тэмдэг, = эсвэл зай дарвал дараагийн нүд рүү шилжинэ
      i.onkeydown = e => { if (e.key === 'Enter' || /^[-+*\/:=x×÷ ]$/i.test(e.key)) { e.preventDefault(); next(i); } };
    });
    // Дэлгэцийн тооны товчлуур: утасны гар гарч ирж бодлогыг халхлахгүй
    if (!fin) bindPad(el, () => S.cur && ins.includes(S.cur) ? S.cur : ins[0], next);
    const go = i => { this.save(true); S.at = i; S.cur = null; this.draw(true); };
    el.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => go(+b.dataset.go); });
    const add = el.querySelector('[data-add]'); if (add) add.onclick = () => { a.L.push(['', '']); this.save(true); this.draw(); [...el.querySelectorAll('.dt-l input')].at(-3).focus(); };
    const sw = el.querySelector('[data-own]'); if (sw) sw.onclick = e => {
      const own = +e.target.dataset.own, old = a.L; // нөгөө хэлбэрээр бичсэн нь буцаж ороход хэвээр
      a.L = a.alt || Array.from({ length: own ? 2 : it.s.length }, () => ['', '']); a.alt = old; a.own = own; a.st = Array(stLen(a, it)).fill(0); a.msg = '';
      this.save(true); this.draw(true);
    };
    const end = el.querySelector('[data-end]'); if (end) end.onclick = () => {
      this.save(true); const left = A.map((x, i) => solved(x) ? 0 : i + 1).filter(Boolean), c = el.querySelector('#dtc'); if (!left.length) return this.finish();
      c.innerHTML = `<div class="warn" role="alertdialog" aria-label="Шалгалт дуусгах"><b>Дутуу бодлого: ${left.join(', ')}.</b> Дуусгавал эдгээрийг цаашаа бодох боломжгүй. Дуусгах уу?<div class="btns"><button class="btn" data-no>Үгүй, үргэлжлүүлье</button><button class="btn ok" data-yes>Тийм, дуусгая</button></div></div>`;
      c.querySelector('[data-no]').onclick = () => { go(left[0] - 1); };
      c.querySelector('[data-yes]').onclick = () => this.finish();
      c.scrollIntoView({ block: 'center' }); c.querySelector('[data-no]').focus({ preventScroll: true });
    };
    if (focus) { scrollTo(0, 0); ins.find(i => !i.value)?.focus({ preventScroll: true }); }
  },
  // Дуусгах, эсвэл цаг дуусах (late): хадгалсан хариугаар нь оноо өгнө
  finish(late) {
    const { id, key, el, env, ans } = S; if (ans) this.save2(true); else this.save(true);
    S = null; if (env.get(key)?.ok) return this.show(el, env);
    const row = close(key, env.get(key), env, late); env.set(key, row); this.result(el, env, id, true); env.done(row.e);
  },
  // Хуудсыг хаасан байхад цаг нь дууссан шалгалтуудыг хааж, оноог нь өгнө
  settle(env) {
    for (const [k, r] of env.rows()) if (r.tq && !r.ok && endOf(r) <= env.now()) { const row = close(k, r, env, true); env.set(k, row); env.done(row.e); }
  },
  tick() {
    if (!S || S.end === Infinity) return; const left = S.end - S.env.now(), c = S.el.querySelector('.dt-clock');
    if (left <= 0) return this.finish(true);
    if (c) { c.querySelector('b').textContent = clock(left); c.classList.toggle('low', left <= 5 * 6e4); const t = left <= 6e4 ? 'Сүүлийн 1 минут!' : left <= 5 * 6e4 ? 'Сүүлийн 5 минут!' : '', w = c.querySelector('i'); if (w.textContent !== t) w.textContent = t; }
  },
  /* Зааваргүй: заавартайд орсон 10 бодлогын төстэй хосууд, холимог дарааллаар. Зөв, буруу нь дууссаны дараа гарна. */
  start2(el, env, id) {
    const r = env.get(id), tq = r.tq.filter(n => item(n)?.p).map(n => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const tb = tq.flatMap(n => decode(n).b === 'olymp7' ? [] : same(n)), row = { tq, tb: [...new Set(tb)], ta: tq.map(() => -1), ts: env.now(), tg: r.tg || env.grade, tl: MIN[1] };
    env.set(id + '-2', row); this.begin2(el, env, id, row);
  },
  begin2(el, env, id, row) {
    const ans = row.ta.map(x => x < 0 ? '' : numTxt(x)), i = ans.indexOf('');
    S = { id, key: id + '-2', end: endOf(row), tq: row.tq, ans, at: i < 0 ? ans.length - 1 : i, el, env }; this.draw2(true);
  },
  nums: s => s.ans.map(x => val(x) ?? -1),
  save2(now) {
    const s = S; clearTimeout(this.timer);
    const put = () => { const r = s.env.get(s.id + '-2'); if (r && !r.ok) s.env.set(s.id + '-2', { ...r, ta: this.nums(s) }); };
    if (now) put(); else this.timer = setTimeout(put, 500);
  },
  draw2(focus) {
    const { el, env, tq, ans, at } = S, n = tq.length, [q, , u] = item(tq[at]).p;
    document.body.classList.add('dt-on');
    el.innerHTML = `${env.head}<main class="wrap dt">${clockHtml()}<nav class="dt-dots" aria-label="Бодлогууд">${ans.map((x, i) => `<button data-go="${i}" class="${i === at ? 'on' : ''}${x ? ' f' : ''}" aria-label="${i + 1}-р бодлого${x ? ', бичсэн' : ''}" ${i === at ? 'aria-current="step"' : ''}>${i + 1}</button>`).join('')}</nav>
      <section class="panel dt-q"><span class="tag">✍️ Зааваргүй · ${env.grade}-р анги · ${at + 1} / ${n}</span><p class="q">${q}</p>
      <p class="hint">Дэвтэр дээрээ алхам алхмаар бодоод хариугаа бич.</p>
      <div class="dt-l dt-a"><label for="dta">Хариу</label><input id="dta" class="r" value="${esc(ans[at])}" inputmode="none" autocomplete="off" spellcheck="false" maxlength="9">${u ? `<span>${esc(u)}</span>` : ''}</div>
      <div class="dt-nav"><button class="btn" data-go="${at - 1}" ${at ? '' : 'disabled'}>‹ Өмнөх</button>${at < n - 1 ? `<button class="btn pri" data-go="${at + 1}">Дараах ›</button>` : ''}${at === n - 1 || ans.every(Boolean) ? '<button class="btn ok" data-end>Дуусгах ✓</button>' : ''}</div><div id="dtc"></div></section></main>${padHtml('Дараагийн бодлого')}`;
    const inp = el.querySelector('#dta'), go = i => { this.save2(true); S.at = i; this.draw2(true); };
    const next = () => at < n - 1 ? go(at + 1) : el.querySelector('[data-end]').click();
    inp.oninput = () => { const v = inp.value.replace(/\./g, ',').replace(/[^\d,]/g, ''); if (v !== inp.value) inp.value = v; ans[at] = v; this.save2(); };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); next(); } };
    bindPad(el, () => inp, next);
    el.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => go(+b.dataset.go); });
    const end = el.querySelector('[data-end]'); if (end) end.onclick = () => {
      this.save2(true); const left = this.nums(S).map((x, i) => x < 0 ? i + 1 : 0).filter(Boolean), c = el.querySelector('#dtc');
      c.innerHTML = `<div class="warn" role="alertdialog" aria-label="Шалгалт дуусгах">${left.length ? `<b>Хариугүй бодлого: ${left.join(', ')}.</b> ` : ''}Дуусгасны дараа хариугаа засах боломжгүй. Дуусгах уу?<div class="btns"><button class="btn" data-no>${left.length ? 'Үгүй, үргэлжлүүлье' : 'Дахин шалгая'}</button><button class="btn ok" data-yes>Тийм, дуусгая</button></div></div>`;
      c.querySelector('[data-no]').onclick = () => { if (left.length) go(left[0] - 1); else c.innerHTML = ''; };
      c.querySelector('[data-yes]').onclick = () => this.finish();
      c.scrollIntoView({ block: 'center' }); c.querySelector('[data-no]').focus({ preventScroll: true });
    };
    if (focus) { scrollTo(0, 0); inp.focus({ preventScroll: true }); }
  },
  // fresh: саяхан дууссан шалгалтын дугаар
  result(el, env, id, fresh) {
    document.body.classList.remove('dt-on'); S = null;
    const a = env.get(id), b = env.get(id + '-2'), last = b?.ok ? b : a, sc = last.sc, max = MAX[a.tg || env.grade] || [];
    const say = b?.ok && a.sc - b.sc >= 30 ? 'Заавартай нь сайн байна. Одоо өөрөө бодож сурцгаая!' : sc >= 90 ? 'Гайхалтай!' : sc >= 70 ? 'Маш сайн!' : sc >= 50 ? 'Сайн байна, ахиад жаахан!' : 'Өнөөдөр хэцүү байжээ. Доорх зөв бодолтыг уншаарай.';
    const ring = (r, t) => `<div class="dt-one"><div class="dt-sc" style="--p:${r.sc}"><b>${r.sc}</b><small>/ 100</small></div><b>${t}</b><small>+${r.e} ⭐</small></div>`;
    el.innerHTML = `${env.head}<main class="wrap dt"><section class="panel dt-res"><div class="dt-rings">${ring(a, '📘 Заавартай')}${b?.ok ? ring(b, '✍️ Зааваргүй') : ''}</div><div><h1 tabindex="-1">${say}</h1>${last.to ? '<p>⏰ Цаг дууссан тул тэр хүртэл бодсоноор чинь оноо өглөө.</p>' : ''}<p class="hint">${b?.ok ? 'Маргааш шинэ хоёр шалгалт гарна.' : ''}</p></div></section>
      ${b?.ok ? '' : `<section class="panel center dt-next"><h2>✍️ Одоо өөрөө бодоод үз!</h2><p>Саяынхтай төстэй 10 бодлого, өөр тоотой. Заавар байхгүй, зөвхөн хариугаа бичнэ. <b>${max[1]} хүртэл ⭐, ⏱ ${MIN[1]} минут.</b> Эхлүүлсний дараа цаг зогсохгүй.</p><button class="btn pri" id="dtgo2">Зааваргүй шалгалтаа эхлэх ▶</button></section>`}
      ${b?.ok ? `<section class="panel"><h2>✍️ Зааваргүй</h2>${review2(b, true)}</section>` : ''}<section class="panel"><h2>📘 Заавартай</h2>${review(a, !b?.ok)}</section><p class="center"><a class="btn pri" href="#/">Нүүр хуудас</a></p></main>`;
    const go = el.querySelector('#dtgo2'); if (go) go.onclick = async () => { go.disabled = true; await env.sync(); if (!env.here()) return; if (env.get(id + '-2')?.tq) return this.show(el, env); this.start2(el, env, id); };
    if (fresh) { scrollTo(0, 0); el.querySelector('h1').focus({ preventScroll: true }); }
  }
};
setInterval(() => view.tick(), 500);
window.DTest = { BOOKS, load, booksOf, view, review: reviewAny, part2, MAX, choose, grade, points, starsOf, calc, boxes, parts, pack, unpack, enc, dec, decode, code, isoDay, busy: () => !!S, data };
})();
