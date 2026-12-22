/* Өдрийн шалгалт: 10 бодлого, 100 оноо, өдөрт нэг удаа. app.js анх нээхэд л ачаална (#/test).
   Бодлого: data/test/<дэвтэр>.json = {түлхүүр: {q: асуулт, s: [[заавар, үйлдэл, хариу]…], u: нэгж, k: ижил асуулттай «Гацлаа» түлхүүрүүд}}.
   Сүүлийн алхмын хариу нь бодлогын хариу. Нэг бодлого 10 оноо: алхмууд 5, хариу 5.
   Явц: "dtest" дэвтэр, өдөр бүр нэг мөр: tq асуултууд, tb «Гацлаа» хаах түлхүүрүүд, tx бичсэн үйлдлүүд, tp бодлого бүрийн оноо, sc нийт оноо, ts эхэлсэн цаг.
   Сервер явцад зөвхөн тоо хадгалдаг тул бичсэн үйлдлийг pack()-аар тоо болгож хадгална. */
(() => {
'use strict';
// Дэвтрийн дараалал app.js-ийн DayTest.BOOKS-той ижил: асуултын код үүнээс хамаарна. Шинэ дэвтрийг зөвхөн төгсгөлд нь нэмнэ.
const BOOKS = ['wb1', 'wb2', 'wb3', 'phys7', 'olymp7'], N = 10, DAY = 864e5, WAIT = 3 * DAY;
const HARD = { wb1: 1, wb2: 2, wb3: 3, phys7: 1, olymp7: 1 };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const data = {};
const load = ids => Promise.all(ids.map(async b => { if (!data[b]) { const r = await fetch(`data/test/${b}.json`); if (!r.ok) throw new Error('Шалгалтын бодлогыг ачаалж чадсангүй'); data[b] = await r.json(); } }));

/* ---------- Код ---------- */
const code = (b, key) => { const [d, k] = key.split('-').map(Number); return (BOOKS.indexOf(b) + 1) * 1e5 + d * 1e3 + k; };
const decode = n => ({ b: BOOKS[Math.floor(n / 1e5) - 1], day: Math.floor(n / 1e3) % 100, key: `${Math.floor(n / 1e3) % 100}-${n % 1e3}` });
const booksOf = rows => [...new Set(rows.flatMap(r => (r.tq || []).map(n => decode(n).b)))].filter(b => BOOKS.includes(b));
const item = n => { const c = decode(n); return data[c.b]?.[c.key]; };
const ALPH = '0123456789+-*/(),=;|~', BASE = ALPH.length + 1, CH = 11;
function pack(s) { const out = []; for (let i = 0; i < s.length; i += CH) { let n = 0; for (const c of s.slice(i, i + CH)) n = n * BASE + ALPH.indexOf(c) + 1; out.push(n); } return out; }
function unpack(a) { return (a || []).map(n => { let s = ''; while (n > 0) { s = (ALPH[n % BASE - 1] || '') + s; n = Math.floor(n / BASE); } return s; }).join(''); }
const plain = s => String(s || '').replace(/[×·xXхХ]/g, '*').replace(/[:÷]/g, '/').replace(/[−–—]/g, '-').replace(/\./g, ',').replace(/[^0-9+\-*/(),]/g, '');
const pretty = s => String(s || '').replace(/\*/g, '×').replace(/\//g, ':').replace(/-/g, '−');
const spaced = s => pretty(s).replace(/\s*([+−×:])\s*/g, ' $1 ');
const numTxt = v => String(v).replace('.', ',');
// {own: 0|1, L: [[үйлдэл, хариу]…]} ↔ "~a=b;c=d"
const enc = A => A.map(a => (a.own ? '~' : '') + a.L.map(l => plain(l[0]) + '=' + plain(l[1])).join(';')).join('|');
const dec = s => s.split('|').map(t => ({ own: t[0] === '~' ? 1 : 0, L: t.replace('~', '').split(';').map(l => { const [e, r] = l.split('='); return [e || '', r || '']; }) }));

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
const starsOf = sc => Math.round(sc / 10);

/* ---------- Сонгох ---------- */
// Сул сэдвээс нь: алдсан, сэжүүр, бодолт, «Гацлаа» хэрэглэсэн хувь өндөр сэдэв түрүүлнэ. Өмнөх шалгалтад алдсан, «Гацлаа»-гаар
// үзсэн бодлого 3 хоногийн дараа дахин ирж болно. Зөв бодсон нь 30 хоног давтагдахгүй.
function choose(ids, prog, tests, now) {
  const topic = (b, day) => (b.startsWith('wb') ? 'wb' : b) + '|' + day, T = {}, at = k => T[k] ||= { k, tried: 0, bad: 0 };
  const seen = {};
  for (const b of ids) for (const [i, p] of Object.entries(prog[b] || {})) {
    const m = /^(\d+)-(\d+)$/.exec(i); if (!m) continue;
    const bad = p.w || p.h || p.v && p.self == null || p.self === 0 || p.gk, t = at(topic(b, +m[1]));
    if (p.ok || bad) t.tried++; if (bad) t.bad++;
    if (p.gk?.length) seen[code(b, i)] = { t: Math.max(...p.gk), bad: 1 };
  }
  for (const r of tests) (r.tq || []).forEach((n, i) => { const c = decode(n), bad = (r.tp?.[i] ?? 10) < 7, t = at(topic(c.b, c.day)); t.tried++; if (bad) t.bad++; if (!seen[n] || seen[n].t < r.ok) seen[n] = { t: r.ok || r.ts || 0, bad }; });
  const pool = ids.flatMap(b => Object.entries(data[b]).map(([key, it]) => {
    const n = code(b, key), t = at(topic(b, +key.split('-')[0]));
    // Ижил асуулттай аль ч бодлогод «Гацлаа» дарсан бол энэ асуултыг харсан гэсэн үг
    const s = [n, ...(it.k || []).map(k => code(b, k))].map(x => seen[x]).filter(Boolean).sort((x, y) => y.t - x.t)[0], age = s ? now - s.t : 0;
    const state = !s ? 1 : s.bad && age >= WAIT ? 0 : age > 30 * DAY ? 2 : 3; // 0 давтах ёстой, 1 шинэ, 2 хуучин, 3 саяхан
    const want = t.tried ? (t.bad / t.tried > .5 ? 1 : t.bad / t.tried > .2 ? 2 : 3) : 2;
    return { n, t, state, it, b, o: state * 10 + Math.abs(HARD[b] - want) + Math.random() };
  })).sort((x, y) => x.o - y.o);
  const w = t => (t.tried ? (t.bad + .3) / (t.tried + 1) + .15 : .1) + Math.random() * .12;
  const order = Object.values(T).filter(t => pool.some(x => x.t === t)).map(t => ({ t, w: w(t) })).sort((a, b) => b.w - a.w).map(x => x.t);
  const out = [], take = (t, f) => { if (out.length >= N) return; const x = pool.find(x => x.t === t && !out.includes(x) && f(x)); if (x) out.push(x); };
  const fresh = x => x.state < 3;
  order.slice(0, 7).forEach(t => take(t, fresh));                   // хамгийн сул 7 сэдвээс нэг нэг
  order.slice(0, 2).forEach(t => take(t, fresh));                   // хамгийн сул 2-оос дахин нэг
  order.slice(7).forEach(t => take(t, fresh));                      // бусад сэдвээс
  for (const f of [fresh, () => true]) for (let i = 0; i < 9 && out.length < N; i++) order.forEach(t => take(t, f));
  return out.sort((x, y) => HARD[x.b] - HARD[y.b] || x.it.s.length - y.it.s.length).map(x => x.n);
}

/* ---------- Хариуны дэлгэрэнгүй: хүүхэд, эцэг эх хоёуланд ---------- */
function review(row, open) {
  const A = dec(unpack(row.tx));
  return `<ol class="dt-rev">${(row.tq || []).map((n, i) => {
    const it = item(n), a = A[i] || { own: 0, L: [] }, pts = row.tp?.[i] ?? 0; if (!it) return '';
    const g = grade(it, a), full = a.L.filter(l => l[0] || l[1]), line = (l, ok) => `<li class="${ok ? 'y' : 'n'}">${ok ? '✓' : '✗'} ${l[0] || l[1] ? `${esc(spaced(l[0])) || '…'} = ${esc(pretty(l[1])) || '…'}` : 'бичээгүй'}</li>`;
    const mine = a.own ? full.map((l, j) => line(l, g.ok[j])) : it.s.map((_, j) => line(a.L[j] || ['', ''], g.ok[j]));
    return `<li class="${pts === 10 ? 'full' : pts >= 5 ? 'half' : 'zero'}"><details${open && pts < 10 ? ' open' : ''}><summary><b>${i + 1}</b><span>${it.q}</span><em>${pts} / 10</em></summary>
      <div class="dt-two"><div><h4>${a.own ? 'Бичсэн бодолт (өөрөөр бодсон)' : 'Бичсэн бодолт'}</h4><ul>${mine.join('') || '<li class="n">бичээгүй</li>'}</ul></div>
      <div><h4>Зөв бодолт</h4><ul>${it.s.map((s, j) => `<li><small>${j + 1}-р алхам. ${esc(s[0])}</small>${esc(s[1])} = <b>${esc(numTxt(s[2]))}</b></li>`).join('')}</ul><p>Хариу: <b>${esc(numTxt(it.s[it.s.length - 1][2]))}${it.u ? ' ' + esc(it.u) : ''}</b></p></div></div></details></li>`;
  }).join('')}</ol>`;
}
const isoDay = id => `${+id.slice(4, 6)}/${+id.slice(6, 8)}`;

/* ---------- Дэлгэц ---------- */
// env: {head, leo, name, ids, prog, get(id), set(id, row), rows(), here(), today(), now(), sync(), done(e)}
let S = null; // нээлттэй шалгалт: {id, tq, A, at, el, env}
const view = {
  async show(el, env) {
    const id = env.today(), row = env.get(id);
    S = null;
    if (!env.ids.length) { el.innerHTML = `${env.head}<main class="wrap dt"><section class="panel center"><h1>🎯 Өдрийн шалгалт</h1><p>Чамд одоогоор шалгалтын бодлоготой дэвтэр оноогоогүй байна. Ээж аавдаа хэлээрэй.</p></section></main>`; return; }
    await load([...new Set([...env.ids, ...booksOf(env.rows().map(x => x[1]))])]); if (!env.here()) return;
    if (row?.ok) return this.result(el, env, id, row);
    if (row?.tq?.length) return this.begin(el, env, id, row);
    const past = env.rows().filter(([, r]) => r.ok).slice(-7);
    el.innerHTML = `${env.head}<main class="wrap dt"><section class="panel dt-in"><div class="hero-leo">${env.leo}</div><h1>🎯 Өдрийн шалгалт</h1>
      <p><b>10 бодлого, 100 оноо.</b> Өдөрт нэг удаа өгнө.</p>
      <ol><li>Заавар дагаад алхам бүрд <b>үйлдлээ, хариугаа</b> хоёуланг нь бич.</li><li>Өөр аргаар бодсон бол «Би өөрөөр бодсон» гэж дараад өөрийнхөө үйлдлүүдийг бич.</li><li>Алхам зөв бол хариу чинь буруу байсан ч оноо авна.</li><li>Зөв, буруу нь шалгалтаа дуусгасны дараа харагдана. 10 оноо бүр <b>1 ⭐</b>.</li></ol>
      <div class="dt-ex" aria-label="Жишээ"><small>Жишээ. 3 хайрцагт 12, 12 алим байв. 6-г нь идэв. Хэдэн алим үлдсэн бэ?</small><p>1-р алхам. Нийт алим: <b>3 × 12</b> = <b>36</b></p><p>2-р алхам. Үлдсэн алим: <b>36 − 6</b> = <b>30</b></p></div>
      <button class="btn pri" id="dtgo">Шалгалтаа эхлэх ▶</button></section>${past.length ? `<section class="panel"><h2>Өмнөх шалгалтууд</h2><div class="dt-past">${past.map(([i, r]) => `<div><i style="height:${Math.max(4, r.sc * .7)}px"></i><b>${r.sc}</b><small>${isoDay(i)}</small></div>`).join('')}</div></section>` : ''}</main>`;
    el.querySelector('#dtgo').onclick = async e => {
      e.target.disabled = true; await env.sync(); // өөр төхөөрөмж дээр эхэлсэн, өгсөн эсэхийг эхлээд шалгана
      if (!env.here()) return;
      const r = env.get(id); if (r?.tq?.length) return this.show(el, env);
      const tq = choose(env.ids, env.prog(), env.rows().map(x => x[1]).filter(x => x.ok), env.now());
      const tb = tq.flatMap(n => { const c = decode(n); return c.b === 'olymp7' ? [] : [n, ...(item(n).k || []).map(k => code(c.b, k))]; });
      const row = { tq, tb: [...new Set(tb)], ts: env.now() }; env.set(id, row); this.begin(el, env, id, row);
    };
  },
  begin(el, env, id, row) {
    const old = row.tx ? dec(unpack(row.tx)) : [];
    const A = row.tq.map((n, i) => { const len = item(n).s.length, o = old[i]; if (o?.own) return o; return { own: 0, L: Array.from({ length: len }, (_, j) => o?.L[j] || ['', '']) }; });
    S = { id, tq: row.tq, A, at: 0, el, env }; const i = A.findIndex(a => !this.filled(a)); S.at = i < 0 ? N - 1 : i;
    this.draw();
  },
  filled: a => a.L.some(l => l[0] || l[1]) && a.L.every(l => a.own ? !l[0] === !l[1] : l[0] && l[1]),
  save(now) {
    const s = S; clearTimeout(this.timer);
    const put = () => { const r = s.env.get(s.id); if (r?.ok) return; s.env.set(s.id, { ...r, tq: s.tq, tx: pack(enc(s.A)) }); };
    if (now) put(); else this.timer = setTimeout(put, 500);
  },
  leave() { if (S) { this.save(true); S = null; } document.body.classList.remove('dt-on'); },
  draw(focus) {
    const { el, env, tq, A, at } = S, it = item(tq[at]), a = A[at], n = a.L.length;
    document.body.classList.add('dt-on');
    const row = (l, j) => `<li><label class="dt-p"><b>${j + 1}-р алхам.</b> ${a.own ? (j === n - 1 && j ? 'Сүүлийн үйлдэл, хариу' : 'Үйлдэл') : esc(it.s[j][0])}</label>
      <div class="dt-l"><input data-j="${j}" data-f="0" value="${esc(pretty(l[0]))}" placeholder="үйлдэл" inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" aria-label="${j + 1}-р алхмын үйлдэл"><span>=</span><input data-j="${j}" data-f="1" value="${esc(pretty(l[1]))}" placeholder="хариу" inputmode="none" autocomplete="off" spellcheck="false" maxlength="8" aria-label="${j + 1}-р алхмын хариу"></div></li>`;
    el.innerHTML = `${env.head}<main class="wrap dt"><nav class="dt-dots" aria-label="Бодлогууд">${A.map((x, i) => `<button data-go="${i}" class="${i === at ? 'on' : ''}${this.filled(x) ? ' f' : x.L.some(l => l[0] || l[1]) ? ' h' : ''}" aria-label="${i + 1}-р бодлого" ${i === at ? 'aria-current="step"' : ''}>${i + 1}</button>`).join('')}</nav>
      <section class="panel dt-q"><span class="tag">Бодлого ${at + 1} / ${N}</span><p class="q">${it.q}</p>
      <ol class="dt-s">${a.L.map(row).join('')}</ol>
      ${a.own ? `<div class="dt-own">${n < 6 ? '<button class="btn sm" data-add>+ Алхам нэмэх</button>' : ''}<button class="linkbtn" data-own="0">Заавраар бодъё</button></div>` : '<button class="linkbtn" data-own="1">✍️ Би өөрөөр бодсон</button>'}
      <p class="dt-n" id="dtn" role="status"></p>
      <div class="dt-nav"><button class="btn" data-go="${at - 1}" ${at ? '' : 'disabled'}>‹ Өмнөх</button>${at < N - 1 ? `<button class="btn pri" data-go="${at + 1}">Дараах ›</button>` : ''}<button class="btn ok" data-end>Дуусгах ✓</button></div><div id="dtc"></div></section></main>
      <div class="dt-pad" role="group" aria-label="Тооны товчлуур">${['7', '8', '9', ':', '⌫', '4', '5', '6', '×', '(', '1', '2', '3', '−', ')', '0', ',', '=', '+', '↵'].map(k => `<button data-k="${k}" class="${/[\d,]/.test(k) ? '' : k === '↵' || k === '=' ? 'go' : 'op'}" aria-label="${{ '⌫': 'Арилгах', '↵': 'Дараагийн нүд', ':': 'Хуваах', '×': 'Үржих', '−': 'Хасах', '+': 'Нэмэх', '=': 'Тэнцүү, хариу руу' }[k] || k}">${k}</button>`).join('')}</div>`;
    const ins = [...el.querySelectorAll('.dt-l input')];
    const next = i => { const x = ins[ins.indexOf(i) + 1]; if (x) x.focus(); else { const b = el.querySelector(at < N - 1 ? `.dt-nav [data-go="${at + 1}"]` : '[data-end]'); b.focus(); } };
    const put = i => { a.L[+i.dataset.j][+i.dataset.f] = plain(i.value); this.save(); };
    ins.forEach(i => {
      i.onfocus = () => { S.cur = i; };
      i.oninput = () => { if (i.value.includes('=')) { i.value = pretty(plain(i.value.split('=')[0])); put(i); if (i.dataset.f === '0') next(i); return; } const c = i.selectionStart, v = pretty(plain(i.value)), cut = i.value.length - v.length; if (v !== i.value) { i.value = v; i.setSelectionRange(c - cut, c - cut); } put(i); };
      i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); next(i); } };
    });
    // Дэлгэцийн товчлуур: утасны гар гарч ирж бодлогыг халхлахгүй, × : тэмдэг шууд дарагдана
    const pad = el.querySelector('.dt-pad'); pad.onpointerdown = e => e.preventDefault();
    pad.onclick = e => {
      const k = e.target.closest('[data-k]')?.dataset.k, i = S.cur && ins.includes(S.cur) ? S.cur : ins[0]; if (!k || !i) return;
      if (document.activeElement !== i) i.focus();
      if (k === '↵') return next(i);
      if (k === '=') { if (i.dataset.f === '0') next(i); return; }
      const s = i.selectionStart ?? i.value.length, t = i.selectionEnd ?? s;
      if (k === '⌫') { const f = s === t ? Math.max(0, s - 1) : s; i.setRangeText('', f, t, 'end'); } else if (i.value.length - (t - s) < i.maxLength) i.setRangeText(k, s, t, 'end');
      put(i);
    };
    const go = i => { this.save(true); S.at = i; S.cur = null; this.draw(true); };
    el.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => go(+b.dataset.go); });
    const add = el.querySelector('[data-add]'); if (add) add.onclick = () => { a.L.push(['', '']); this.save(true); this.draw(); [...el.querySelectorAll('.dt-l input')].at(-2).focus(); };
    el.querySelector('[data-own]').onclick = e => {
      const own = +e.target.dataset.own, L = a.L.filter(l => l[0] || l[1]), len = it.s.length;
      if (!own && L.length > len) return void (el.querySelector('#dtn').textContent = `Заавар ${len} алхамтай. Эхлээд илүү мөрөө арилгаарай.`);
      a.own = own; a.L = own ? [...L, ['', ''], ['', '']].slice(0, Math.max(2, L.length)) : Array.from({ length: len }, (_, j) => L[j] || ['', '']);
      this.save(true); this.draw(true);
    };
    el.querySelector('[data-end]').onclick = () => {
      this.save(true); const left = A.map((x, i) => this.filled(x) ? 0 : i + 1).filter(Boolean), c = el.querySelector('#dtc');
      c.innerHTML = `<div class="warn" role="alertdialog" aria-label="Шалгалт дуусгах">${left.length ? `<b>Дутуу бодлого: ${left.join(', ')}.</b> ` : ''}Дуусгасны дараа хариугаа засах боломжгүй. Дуусгах уу?<div class="btns"><button class="btn" data-no>Үгүй, үргэлжлүүлье</button><button class="btn ok" data-yes>Тийм, дуусгая</button></div></div>`;
      c.querySelector('[data-no]').onclick = () => { c.innerHTML = ''; if (left.length) go(left[0] - 1); };
      c.querySelector('[data-yes]').onclick = () => this.finish();
      c.scrollIntoView({ block: 'center' }); c.querySelector('[data-no]').focus({ preventScroll: true });
    };
    if (focus) { scrollTo(0, 0); ins.find(i => !i.value)?.focus({ preventScroll: true }); }
  },
  finish() {
    const { id, tq, A, el, env } = S; clearTimeout(this.timer);
    if (env.get(id)?.ok) { S = null; return this.show(el, env); }
    const tp = tq.map((n, i) => grade(item(n), A[i]).pts), sc = tp.reduce((a, b) => a + b, 0), old = env.get(id) || {};
    const row = { tq, tx: pack(enc(A)), tp, sc, ts: old.ts || env.now(), ok: Date.now(), e: starsOf(sc) };
    S = null; env.set(id, row); this.result(el, env, id, row, true); env.done(row.e);
  },
  result(el, env, id, row, fresh) {
    document.body.classList.remove('dt-on'); S = null;
    const sc = row.sc, full = row.tp.filter(p => p === 10).length, min = Math.max(1, Math.round((row.ok - row.ts) / 6e4));
    const say = sc >= 90 ? 'Гайхалтай!' : sc >= 70 ? 'Маш сайн!' : sc >= 50 ? 'Сайн байна, ахиад жаахан!' : 'Өнөөдөр хэцүү байжээ. Доорх зөв бодолтыг уншаарай.';
    el.innerHTML = `${env.head}<main class="wrap dt"><section class="panel dt-res"><div class="dt-sc" style="--p:${sc}"><b>${sc}</b><small>/ 100</small></div><div><h1 tabindex="-1">${say}</h1><p>${full} бодлогыг бүрэн зөв бодлоо. <b>+${row.e} ⭐</b></p><p class="hint">${min < 600 ? `${min} минут зарцуулсан. ` : ''}Маргааш шинэ шалгалт гарна.</p></div></section>
      <section class="panel"><h2>Бодолтоо шалгаарай</h2>${review(row, true)}</section><p class="center"><a class="btn pri" href="#/">Нүүр хуудас</a></p></main>`;
    if (fresh) { scrollTo(0, 0); el.querySelector('h1').focus({ preventScroll: true }); }
  }
};
window.DTest = { BOOKS, load, booksOf, view, review, choose, grade, calc, pack, unpack, enc, dec, decode, code, isoDay, busy: () => !!S, data };
})();
