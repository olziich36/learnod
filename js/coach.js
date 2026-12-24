/* Хувийн шатрын сургалт (#/coach). Агуулга нь энд биш, баазын «coach» төрлийн дэвтэрт (days[0].data) байна: сервер зөвхөн тэр дэвтэр оноосон бүртгэлд өгнө.
   Од, өдрийн хязгаар, уралдаанд ордоггүй: явцын бичлэгт ok, w, h, v, e талбарыг хэзээ ч бүү ашигла (app.js-ийн began, leaderboard тэднийг тоолдог).
   Явц: "L-<хувилбар>", "X-<хувилбар>" (үргэлжлэл), "T-<урхи>", "P-<байрлал>" {lv: давталтын шат, due: дараагийн өдөр, cnt, bad}; "M-<сарын өдөр>" {sa..sh, dn}, "Z-<заавал сурах>" {dn}, "D-<өдөр>" {ln, ps, sec}; "G-<цаг>" {ra, rb, rc, res}; "plan" {from}
   data: { rules, stats, plan, month, rep, log, ten, traps, lines, pos, cats, slips, learn, watch } — бүтцийг README-ээс үз.
   window.CoachUI.view(app, parts, store) — store: { load, get, set, all, day, top } */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STEP = [1, 3, 7, 16, 35, 80]; // дараагийн давталт хэдэн хоногийн дараа
const NEW_LINES = 2, NEW_POS = 6, FAST = 6; // өдөрт шинэ хувилбар, байрлал; хурдан нүүсэнд тооцох секунд
let D = null, st = null, app = null, gen = 0, Q = null, keys = null;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const R = () => window.ChessUI.rules, snd = () => window.ChessUI.snd;
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const line = id => D.lines.find(x => x.id === id), pos = id => D.pos.find(x => x.id === id), trap = id => (D.traps || []).find(x => x.id === id);
// Үргэлжлэл (15-р нүүдэл хүртэл): эхний хэсэг нь өөрөө тоглогдож, шинэ нүүдлүүдээс асууна
const extOf = x => ({ ...x, t: x.t + ': 15-р нүүдэл хүртэл', mv: [...x.mv, ...x.ext], san: [...x.san, ...x.extS], from: x.mv.length });
const num = x => +/\d+$/.exec(x.id)[0];
const EXT_LV = 2; // хувилбараа хоёр удаа алдаагүй санасны дараа үргэлжлэл нь нээгдэнэ
const rec = k => st.get(k) || {};
const known = k => rec(k).due != null, isDue = k => known(k) && rec(k).due <= st.day();
const week = () => { const f = rec('plan').from; return f == null ? 1 : Math.min(8, Math.floor((st.day() - f) / 7) + 1); };
const fmtMove = (i, s) => (i % 2 ? '' : `${i / 2 + 1}.`) + s;
const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1).replace('.', ',');

const val = n => Math.abs(n) >= 15 ? (n > 0 ? 'хожилтой' : 'хожигдолтой') : sign(n);

/* ---------------- Явц ---------------- */
function grade(k, clean) {
  const r = rec(k), lv = clean ? Math.min(STEP.length, (r.lv || 0) + 1) : 0;
  st.set(k, { lv, due: st.day() + (clean ? STEP[lv - 1] : 1), cnt: (r.cnt || 0) + 1, bad: (r.bad || 0) + (clean ? 0 : 1) });
  const d = 'D-' + st.day(), x = rec(d), f = k[0] === 'P' ? 'ps' : 'ln'; st.set(d, { ...x, [f]: (x[f] || 0) + 1 });
}
function today() {
  const wk = week(), did = rec('D-' + st.day()), due = [...D.lines.flatMap(x => x.ext ? ['L-' + x.id, 'X-' + x.id] : ['L-' + x.id]), ...(D.traps || []).map(x => 'T-' + x.id), ...D.pos.map(x => 'P-' + x.id)].filter(isDue);
  const focus = D.plan.find(p => p.wk.includes(wk)) || D.plan[0];
  // Шинэ хувилбар: энэ долоо хоногийнх эхэнд, дараа нь өмнөх долоо хоногоос үлдсэн
  const nl = D.lines.filter(x => !x.alt && x.w <= wk && !known('L-' + x.id)).sort((a, b) => b.w - a.w).slice(0, Math.max(0, NEW_LINES - (did.nl || 0))).map(x => 'L-' + x.id);
  const np = D.pos.filter(x => !known('P-' + x.id)).sort((a, b) => focus.cats.includes(b.c) - focus.cats.includes(a.c) || num(a) - num(b)).slice(0, Math.max(0, NEW_POS - (did.np || 0))).map(x => 'P-' + x.id);
  // Өдөрт нэг урхи (гарааг нь үзэж эхэлсэн байвал), нэг үргэлжлэл (хувилбар нь тогтсон бол)
  const nt = did.nt ? [] : (D.traps || []).filter(x => !known('T-' + x.id) && x.ln.some(l => known('L-' + l))).slice(0, 1).map(x => 'T-' + x.id);
  const nx = did.nx ? [] : D.lines.filter(x => x.ext && !known('X-' + x.id) && (rec('L-' + x.id).lv || 0) >= EXT_LV).slice(0, 1).map(x => 'X-' + x.id);
  return { wk, focus, due, nl, nt, nx, np, all: [...due, ...nl, ...nt, ...nx, ...np] };
}

/* ---------------- Хуудасны хүрээ ---------------- */
const TABS = [['', '☀️', 'Өнөөдөр'], ['month', '📅', 'Сар'], ['ten', '♟️', 'Үндсэн гараа'], ['open', '📚', 'Бүх хувилбар'], ['slip', '📉', 'Шинжилгээ'], ['pos', '🎯', 'Дасгал'], ['learn', '📖', 'Сурах'], ['watch', '⚠️', 'Анхаарах']];
function page(tab, html) {
  if (tab === 'open' && D.ten) tab = 'ten';
  document.documentElement.style.setProperty('--band', '#1f3b57');
  app.innerHTML = st.top + `<div class="co"><nav class="co-tabs" aria-label="Хэсгүүд">${TABS.filter(t => t[0] === 'ten' ? D.ten : t[0] === 'month' ? D.month : t[0] !== 'open' || !D.ten).map(([k, i, t]) => `<a href="#/coach${k ? '/' + k : ''}"${k === tab ? ' aria-current="page"' : ''}><span aria-hidden="true">${i}</span>${t}</a>`).join('')}</nav><main class="wrap co-main">${html}</main></div>`;
  const nav = $('.co-tabs'), cur = $('[aria-current]', nav); if (cur) nav.scrollLeft = cur.offsetLeft - nav.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2;
  scrollTo(0, 0);
}
// Нүүдлийг самбар дээр тоглуулж үзэх: ‹ › товч, жагсаалт дээр дарах, гарын ← →
function player(host, { fen = START, mv, san = [], say = {}, flip, at = 0, from = 0, note }) {
  const my = gen, P = [R().parse(fen)]; mv.forEach(u => P.push(R().make(P[P.length - 1], R().un(u))));
  const off = (fen.split(' ')[1] === 'b' ? 1 : 0) + (from || 0) * 2;
  host.innerHTML = `<div class="co-bd"></div><div class="co-ctl"><button class="btn" data-a="0" aria-label="Эхэнд">⏮</button><button class="btn" data-a="-" aria-label="Өмнөх нүүдэл">‹</button><button class="btn pri" data-a="+" aria-label="Дараагийн нүүдэл">›</button><button class="btn" data-a="e" aria-label="Төгсгөлд">⏭</button></div><p class="co-say" aria-live="polite"></p>${san.length ? `<p class="co-mv">${san.map((s, i) => `<button data-i="${i + 1}">${(i + off) % 2 ? (i ? '' : `${(i + off + 1) / 2}...`) : `${(i + off) / 2 + 1}.`}${esc(s)}</button>`).join(' ')}</p>` : ''}`;
  const B = window.ChessUI.Board($('.co-bd', host), { flip, can: () => [], own: () => false }), sayEl = $('.co-say', host); let i = at;
  const show = first => {
    B.sync(P[i], first); if (i) { const m = R().un(mv[i - 1]); B.last(m[0], m[1]); } else B.last();
    sayEl.textContent = say[i - 1] || (i ? '' : note || ''); $$('.co-mv button', host).forEach(b => b.classList.toggle('on', +b.dataset.i === i)); $$('.co-ctl button', host).forEach(b => { b.disabled = /[0-]/.test(b.dataset.a) ? !i : i === mv.length; });
  };
  const go = n => { const o = i; i = Math.max(0, Math.min(mv.length, n)); if (i !== o) { if (i > o) snd().move(); show(); } };
  $('.co-ctl', host).onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a) go(a === '0' ? 0 : a === 'e' ? mv.length : i + (a === '+' ? 1 : -1)); };
  host.addEventListener('click', e => { const b = e.target.closest('.co-mv button'); if (b) go(+b.dataset.i); });
  keys = e => { if (my !== gen) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } };
  show(true); return { go };
}
document.addEventListener('keydown', e => { if (keys && !e.target.closest('.cb,input,select,textarea')) keys(e); });

/* ---------------- Өнөөдөр ---------------- */
// Сарын хичээл. "M-<өдөр>" {sa..sf: алхам хийсэн, dn: дуусгасан өдөр}. Дараагийн өдөр нь хуанлигаар биш, өмнөхийг дуусгаснаар нээгдэнэ
const SK = i => 's' + 'abcdefgh'[i], dayOf = n => D.month.days.find(d => d.n === n);
const dueKeys = () => { const t = today(); return [...t.due, ...t.nx]; };
const stepDone = (d, i) => !!rec('M-' + d.n)[SK(i)];
function markStep(n, i, on = 1) {
  const d = dayOf(n), x = { ...rec('M-' + n), [SK(i)]: on }; if (rec('plan').from == null) st.set('plan', { from: st.day() });
  if (d.steps.every((q, j) => q.opt || x[SK(j)])) x.dn = x.dn || st.day(); else x.dn = 0; st.set('M-' + n, x);
}
const dayDone = n => !!rec('M-' + n).dn;
function curDay() { const L = D.month.days, i = L.findIndex(d => !dayDone(d.n)); if (i < 0) return L[L.length - 1].n; const p = L[i - 1]; return p && rec('M-' + p.n).dn === st.day() ? p.n : L[i].n; }
const weekOf = d => D.month.weeks[d.w - 1];
function stepKeys(s) {
  if (s.k === 'rep') return dueKeys();
  if (s.k === 'L') return s.ids;
  const L = D.pos.filter(p => s.c.includes(p.c) && (!s.o || s.o.includes(p.o))).map(p => 'P-' + p.id), o = k => isDue(k) ? 0 : !known(k) ? 1 : 2; // эхлээд давтах, дараа нь шинэ
  return L.map((k, i) => [k, o(k), rec(k).due || 0, i]).sort((a, z) => a[1] - z[1] || a[2] - z[2] || a[3] - z[3]).slice(0, s.n).map(a => a[0]);
}
function viewDay(n, tab, back) {
  const d = dayOf(n), w = weekOf(d), all = D.month.days.length, fin = dayDone(n), i0 = d.steps.findIndex((s, i) => !stepDone(d, i)), left = d.steps.reduce((a, s, i) => a + (stepDone(d, i) || s.opt ? 0 : s.m), 0);
  const nx = dayOf(n + 1), did = D.month.days.filter(x => dayDone(x.n)).length;
  const row = (s, i) => {
    const ok = stepDone(d, i), none = s.k === 'rep' && !ok && !dueKeys().length;
    const b = none ? `<button class="btn${i === i0 ? ' pri' : ''}" data-ck="${i}">Давтах зүйл алга. Дараагийнх</button>` : s.k === 'R' ? `<a class="btn${i === i0 ? ' pri' : ''}" href="#/coach/learn/${s.id}" data-r="${i}">${ok ? 'Дахин унших' : 'Унших'}</a>` : s.k === 'G' ? `<button class="btn${i === i0 ? ' pri' : ''}" data-ck="${i}">${ok ? 'Болиулах' : 'Хийсэн'}</button>${s.log ? '<a class="btn" href="#/coach/watch">Тэмдэглэл</a>' : ''}` : `<button class="btn${i === i0 ? ' pri' : ''}" data-go="${i}">${ok ? 'Дахин хийх' : 'Эхлэх'}</button>`;
    return `<li class="${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '✓' : i + 1}</i><div><h3>${esc(s.t)}<small>${s.m} мин${s.opt ? ', цаг байвал' : ''}</small></h3>${s.d ? `<p>${esc(s.d)}</p>` : ''}<div class="co-ctl">${b}</div></div></li>`;
  };
  page(tab, `${back ? `<p><a href="#/coach/month">‹ Сарын хичээл</a></p>` : ''}<h1>${n}-р өдөр: ${esc(d.t)}</h1><p class="co-lead">${d.w}-р долоо хоног. ${esc(w.t)}. ${fin ? 'Энэ өдөр дууссан.' : `Үлдсэн нь ${left} минут орчим.`}</p>
    ${fin && nx ? `<section class="panel co-hero"><p>Сайн байна. Маргааш ${n + 1}-р өдөр нээгдэнэ.</p><a class="btn" href="#/coach/month/${n + 1}">${n + 1}-р өдрийг одоо эхлэх</a></section>` : ''}
    <ol class="co-steps panel">${d.steps.map(row).join('')}</ol>
    ${tab ? '' : `<section class="panel"><h2>Ахиц</h2>${bar('Сарын хичээл, өдөр', did, all)}${bar('Гарааны хувилбар', D.lines.filter(x => !x.alt && known('L-' + x.id)).length, D.lines.filter(x => !x.alt).length)}${bar('Урхи', D.traps.filter(x => known('T-' + x.id)).length, D.traps.length)}${bar('Өөрийн байрлал', D.pos.filter(x => known('P-' + x.id)).length, D.pos.length)}</section>
    <section class="panel"><h2>Тоглохын өмнө: 3 дүрэм</h2><ol class="co-rules">${D.rules.map(r => `<li><b>${esc(r[0])}</b> ${esc(r[1])}</li>`).join('')}</ol></section>`}`);
  const here = '#/coach' + (back ? '/month/' + n : '');
  $$('[data-go]').forEach(b => b.onclick = () => { const i = +b.dataset.go, K = stepKeys(d.steps[i]); if (K.length) start(K, here, [n, i]); });
  $$('[data-ck]').forEach(b => b.onclick = () => { const i = +b.dataset.ck; markStep(n, i, stepDone(d, i) ? 0 : 1); viewDay(n, tab, back); });
  $$('[data-r]').forEach(b => b.onclick = () => markStep(n, +b.dataset.r));
}
function viewMonth(id) {
  const M = D.month; if (id && dayOf(+id)) return viewDay(+id, 'month', true);
  const c = curDay();
  page('month', `<h1>${esc(M.t)}</h1><p class="co-lead">${esc(M.d)}</p>
    ${M.weeks.map((w, i) => `<section class="panel"><h2>${i + 1}-р долоо хоног: ${esc(w.t)}</h2><p>${esc(w.d)}</p><ul class="co-list">${M.days.filter(d => d.w === i + 1).map(d => `<li${d.n === c ? ' class="on"' : ''}><a href="#/coach/month/${d.n}">${d.n}. ${esc(d.t)}</a>${dayDone(d.n) ? '<span class="co-st ok">✓</span>' : `<span class="co-st">${d.steps.reduce((a, s) => a + (s.opt ? 0 : s.m), 0)} мин</span>`}</li>`).join('')}</ul></section>`).join('')}
    <section class="panel"><h2>Заавал сурах зүйлс</h2><p>${esc(M.mustNote)}</p><div class="co-chk">${M.must.map((m, i) => `<div class="co-must"><label class="co-ck"><input type="checkbox" data-z="${i}"${rec('Z-' + i).dn ? ' checked' : ''}> <span>${esc(m[0])}<small>${esc(m[1])}</small></span></label><a href="#/coach/${m[2]}">Нээх</a></div>`).join('')}</div></section>
    <section class="panel"><h2>Зорилго</h2><ul class="co-pts">${M.goal.map(p => `<li><b>${esc(p[0])}</b> ${esc(p[1])}</li>`).join('')}</ul></section>`);
  $$('[data-z]').forEach(b => b.onchange = () => st.set('Z-' + b.dataset.z, { dn: b.checked ? 1 : 0 }));
}
function viewToday() {
  if (D.month) return viewDay(curDay(), '');
  const t = today(), n = t.all.length, did = rec('D-' + st.day()), L = D.lines.filter(x => !x.alt), ln = L.filter(x => known('L-' + x.id)).length, pn = D.pos.filter(x => known('P-' + x.id)).length;
  const fresh = rec('plan').from == null, min = Math.max(1, Math.round(t.all.reduce((s, k) => s + (k[0] === 'P' ? 1 : 1.2), 0)));
  page('', `<h1>${n ? 'Өнөөдрийн бэлтгэл' : 'Өнөөдрийнх дууслаа'}</h1>
    <section class="panel co-hero"><p><b>${t.wk}-р долоо хоног.</b> ${esc(t.focus.o)}. ${esc(t.focus.d)}</p>
      ${n ? `<p>${[t.due.length && `${t.due.length} давтлага`, t.nl.length && `${t.nl.length} шинэ хувилбар`, t.nt.length && '1 урхи', t.nx.length && '1 үргэлжлэл', t.np.length && `${t.np.length} байрлал`].filter(Boolean).join(', ')}. Ойролцоогоор ${min} минут.</p><button class="btn pri co-big" id="go">${did.ln || did.ps ? 'Үргэлжлүүлэх' : fresh ? '8 долоо хоногийн бэлтгэлээ эхлэх' : 'Эхлэх'}</button>` : `<p>Маргааш давтлага гарна. Илүү хийх бол <a href="#/coach/pos">дасгалаас</a> сонго.</p>`}</section>
    <section class="panel"><h2>Тоглохын өмнө: 3 дүрэм</h2><ol class="co-rules">${D.rules.map(r => `<li><b>${esc(r[0])}</b> ${esc(r[1])}</li>`).join('')}</ol></section>
    <section class="panel"><h2>Ахиц</h2>${bar('Гарааны хувилбар', ln, L.length)}${D.traps ? bar('Урхи', D.traps.filter(x => known('T-' + x.id)).length, D.traps.length) : ''}${bar('Өөрийн алдааны байрлал', pn, D.pos.length)}<p class="hint">Зөв хийсэн зүйл 1, 3, 7, 16, 35 хоногийн дараа дахин гарна. Алдвал маргааш гарна.</p></section>
    <section class="panel"><h2>8 долоо хоног</h2><ol class="co-plan">${D.plan.map(p => `<li${p.wk.includes(t.wk) ? ' class="on"' : ''}><b>${p.wk[0]}–${p.wk[p.wk.length - 1]}</b><span>${esc(p.o)}<small>${esc(p.d)}</small></span></li>`).join('')}</ol></section>`);
  if (n) $('#go').onclick = () => { if (fresh) st.set('plan', { from: st.day() }); start(t.all, '#/coach'); };
}
const bar = (t, a, b) => `<div class="co-bar"><span>${t}</span><b>${a} / ${b}</b><i><i style="width:${b ? a / b * 100 : 0}%"></i></i></div>`;

/* ---------------- Дасгалын урсгал ---------------- */
function start(L, back, mark) { Q = { L: L.slice(), i: 0, back, ok: 0, bad: 0, again: new Set(), one: L.length === 1, mark }; step(); }
function step() {
  gen++; keys = null; const k = Q.L[Q.i];
  if (!k) return done();
  const id = k.slice(2);
  if (k[0] === 'P') posCard(pos(id), k); else lineCard(k[0] === 'T' ? trap(id) : k[0] === 'X' ? extOf(line(id)) : line(id), k);
}
function next(k, clean) {
  const first = !Q.again.has(k), isNew = !known(k);
  if (first) { grade(k, clean); if (isNew) { const d = 'D-' + st.day(), x = rec(d), f = { L: 'nl', T: 'nt', X: 'nx' }[k[0]] || 'np'; st.set(d, { ...x, [f]: (x[f] || 0) + 1 }); } clean ? Q.ok++ : Q.bad++; }
  if (!clean && first && !Q.one) { Q.again.add(k); Q.L.push(k); } // алдсаныг энэ удаагийн төгсгөлд нэг дахина
}
function done() {
  if (Q.mark) markStep(...Q.mark);
  const b = Q.back; page('', `<h1>Дууслаа</h1><section class="panel co-hero"><p class="co-num">${Q.ok} / ${Q.ok + Q.bad}</p><p>анхны оролдлогоор алдаагүй.${Q.bad ? ` Алдсан ${Q.bad} нь маргааш дахин гарна.` : ''}</p><a class="btn pri co-big" href="${b}">Буцах</a></section>`);
  if (location.hash === b) $('.co-hero .btn').onclick = e => { e.preventDefault(); route(b.split('/').slice(2)); };
}
function frame(kind, title, k) {
  document.documentElement.style.setProperty('--band', '#1f3b57');
  app.innerHTML = `<div class="co co-play"><div class="co-head"><button class="btn" id="quit" aria-label="Зогсоох">✕</button><div class="co-prog" role="img" aria-label="${Q.i + 1} / ${Q.L.length}"><i style="width:${Q.i / Q.L.length * 100}%"></i></div><span>${Q.i + 1}/${Q.L.length}</span></div>
    <main class="co-grid"><div class="co-bd" id="bd"></div><section class="co-side"><p class="co-kind">${esc(kind)}</p><h1>${esc(title)}</h1><div id="msg" aria-live="polite"></div><div class="co-ctl" id="ctl"></div><div id="more"></div></section></main></div>`;
  $('#quit').onclick = () => { gen++; const b = Q.back; if (location.hash === b) route(b.split('/').slice(2)); else location.hash = b; };
  scrollTo(0, 0); return { bd: $('#bd'), msg: $('#msg'), ctl: $('#ctl'), more: $('#more') };
}
const legalFrom = (p, s) => R().legal(p).filter(m => m[0] === s);
const sound = (p, m, n) => (R().inCheck(n) ? snd().check : p.b[m[1]] ? snd().take : snd().move)();

// Гарааны хувилбар. Шинэ бол эхлээд сумтай (заах), дараа нь сумгүй нэг удаа. Давтлага шууд сумгүй.
function lineCard(x, k, teach = !known(k) && !Q.again.has(k)) {
  const ui = frame((k[0] === 'T' ? 'Урхи' : 'Хувилбар') + (teach ? ': сумыг дага' : ': санаж тогло'), x.t, k), my = gen, me = x.s, flip = me === 'b';
  let p = R().parse(START), i = 0, miss = 0, wrongs = 0; const later = (f, ms) => setTimeout(() => my === gen && f(), ms);
  const mine = () => (i % 2 === 0) === (me === 'w');
  const B = window.ChessUI.Board(ui.bd, { flip, own: s => mine() && R().col(p.b[s]) === me, can: s => legalFrom(p, s), go });
  const say = (h, c = '') => { ui.msg.innerHTML = `<div class="co-msg ${c}">${h}</div>`; };
  const put = m => { const q = p; p = R().make(p, m); B.sync(p); B.last(m[0], m[1]); sound(q, m, p); i++; };
  const why = n => x.say[n] ? `<br>${esc(x.say[n])}` : '';
  function turn() {
    if (i >= x.mv.length) return fin();
    if (!mine()) { B.live = false; return later(() => { put(R().un(x.mv[i])); turn(); }, i < x.from ? 260 : 520); }
    if (i < x.from) { B.live = false; return later(() => { put(R().un(x.mv[i])); turn(); }, 260); }
    miss = 0; B.live = true; if (teach) { B.arrows([x.mv[i]]); say(`<b>${fmtMove(i, x.san[i])}</b>${why(i)}`); } else if (i === x.from || i === x.from + 1) say('Чиний нүүдэл.');
  }
  function go(m) {
    const u = R().uci(m); B.arrows([]); B.badge(0);
    if (u === x.mv[i]) { const n = i; put(m); if (!teach) say(`<b>${fmtMove(n, x.san[n])}</b>${why(n)}`, 'ok'); return turn(); }
    // Буруу нүүдэл: байранд нь буцааж, зөвийг нь заана
    const q = p, n = R().make(p, m); B.live = false; B.sync(n); B.last(m[0], m[1]); B.badge(m[1], 'no', '✕'); snd().no(); if (!miss++) wrongs++;
    later(() => { B.badge(0); B.sync(q); B.last(); B.arrows([x.mv[i]]); say(`Энд <b>${fmtMove(i, x.san[i])}</b>${why(i)}`, 'no'); B.live = true; }, 700);
  }
  function fin() {
    B.live = false; if (!teach) next(k, !wrongs);
    say(`<b>${teach ? 'Одоо сумгүйгээр давт.' : wrongs ? `${wrongs} нүүдэл дээр алдлаа.` : 'Алдаагүй.'}</b><br><b>${k[0] === 'T' ? 'Санаа' : 'Цааш нь'}:</b> ${esc(x.plan)}`, wrongs ? 'no' : 'ok');
    ui.ctl.innerHTML = `<button class="btn pri co-big" id="nx">${teach ? 'Сумгүй тоглох' : 'Дараагийнх'}</button>`; const b = $('#nx'); b.onclick = () => { if (teach) { gen++; lineCard(x, k, false); } else { Q.i++; step(); } }; b.focus({ preventScroll: true });
  }
  B.sync(p, true); turn();
}

// Өөрийн тоглолтын байрлал. two: эхлээд нүүсэн нүүдлийнх нь шийтгэлийг өрсөлдөгчийн талаас олно, дараа нь зөв нүүдлийг.
function posCard(x, k) {
  const cat = D.cats[x.c], ui = frame(cat.t, x.two ? 'Энэ нүүдэл яагаад алдаа вэ?' : cat.q, k), my = gen, me = x.fen.split(' ')[1], base = R().parse(x.fen);
  const later = (f, ms) => setTimeout(() => my === gen && f(), ms);
  ui.msg.parentNode.dataset.id = x.id;
  let p = base, stage = x.two ? 0 : 1, t0 = Date.now(), miss = 0, bad = false, over = false;
  const side = () => stage ? me : R().other(me);
  const B = window.ChessUI.Board(ui.bd, { flip: me === 'b', own: s => !over && R().col(p.b[s]) === side() && p.t === side(), can: s => legalFrom(p, s), go });
  const say = (h, c = '') => { ui.msg.innerHTML = `<div class="co-msg ${c}">${h}</div>`; };
  const src = `<p class="hint">${esc(x.opp)}, ${esc(x.date)}, ${x.no}-р нүүдэл${x.sec != null ? `. Тэр үед ${x.sec} секунд бодсон` : ''}.</p>`;
  const who = me === 'w' ? 'Цагаан' : 'Хар';
  const ctl = () => { ui.ctl.innerHTML = '<button class="btn" id="hn">Хариуг харах</button>'; $('#hn').onclick = () => { bad = true; stage ? reveal(false) : toTwo(false); }; };
  function begin() {
    if (!stage) {
      B.sync(base, true); const m = R().un(x.his); say(`Чи ${who.toLowerCase()}аар <b>${esc(x.hisS)}</b> нүүсэн.`); 
      later(() => { p = R().make(base, m); B.sync(p); B.last(m[0], m[1]); B.badge(m[1], 'no', '?'); snd().move(); say(`Чи ${who.toLowerCase()}аар <b>${esc(x.hisS)}</b> нүүсэн. <b>Өрсөлдөгчийн хамгийн хүчтэй хариуг тогло.</b>`); B.live = true; ctl(); }, 900);
    } else ask();
  }
  function ask(second) {
    p = base; miss = 0; B.badge(0); B.arrows([]); B.sync(p); t0 = Date.now(); B.last();
    if (x.pre && !second) { const m = R().un(x.pre); B.last(m[0], m[1]); }
    say(`<b>${who} нүүнэ.</b> ${second ? 'Одоо зөв нүүдлийг ол.' : esc(cat.h)}`); $('h1', ui.msg.parentNode).textContent = second ? 'Оронд нь юу нүүх вэ?' : cat.q; B.live = true; ctl();
  }
  function toTwo(ok) {
    B.live = false; B.badge(0); const m = R().un(x.ref[0]); if (!ok) { p = R().make(p, m); B.sync(p); } B.last(m[0], m[1]); if (ok) snd().good(); stage = 1;
    say(`<b>${esc(x.refS[0])}.</b> Үргэлжлэл: ${esc(x.refS.join(' '))}`, ok ? 'ok' : 'no'); ui.ctl.innerHTML = '<button class="btn pri co-big" id="nx">Зөв нүүдлийг олох</button>'; $('#nx').onclick = () => ask(true); $('#nx').focus({ preventScroll: true });
  }
  function go(m) {
    const u = R().uci(m), q = p, n = R().make(p, m), sec = Math.round((Date.now() - t0) / 1000); B.arrows([]); B.live = false; B.sync(n); B.last(m[0], m[1]);
    const right = stage ? x.ok.includes(u) || (R().over(n) === 'mate') : x.refOk.includes(u);
    if (right) { B.badge(m[1], 'ok', '✓'); p = n; if (!stage) return later(() => toTwo(true), 350); return reveal(true, sec); }
    snd().no(); B.badge(m[1], 'no', '✕'); bad = true; miss++;
    const rep = stage && (u === x.his && x.ref ? [x.ref[0], x.refS[0]] : x.rep && x.rep[u]), quick = sec < FAST ? ` ${sec} секунд л бодлоо.` : '';
    if (rep) later(() => { const r = R().un(rep[0]), n2 = R().make(n, r); B.badge(0); B.sync(n2); B.last(r[0], r[1]); sound(n, r, n2); say(`Хариу нь <b>${esc(rep[1])}</b>.${quick} Эхлээд өрсөлдөгчийн шах, идэлт, заналхийллийг шалга.`, 'no'); }, 650);
    else say(`Энэ биш.${quick} ${miss > 1 ? 'Шах, идэлт, заналхийллийг дарааллаар нь шалга.' : 'Дахин бод.'}`, 'no');
    later(() => { B.badge(0); B.sync(q); B.last(); p = q; if (miss >= 3) return stage ? reveal(false) : toTwo(false); B.live = true; t0 = Date.now(); }, rep ? 2600 : 1100);
  }
  function reveal(ok, sec) {
    over = true; B.live = false; next(k, ok && !bad); if (ok) snd().good();
    say(`<b>${esc(x.okS)}</b>${ok ? ' зөв.' : ' байсан.'}${ok && sec < FAST ? ` ${sec} секунд. Тоглолтод 3 минутаас их цагтай бол илүү шалга.` : ''}${x.two ? '' : `<br>Чи <b>${esc(x.hisS)}</b> нүүсэн${x.ref ? `, хариу нь ${esc(x.refS[0])}` : ''}.`}<br>Үнэлгээ: ${val(x.ev[0])}, харин ${esc(x.hisS)}-ийн дараа ${val(x.ev[1])}.${x.why ? `<br>${esc(x.why)}` : ''}`, ok ? 'ok' : 'no');
    ui.ctl.innerHTML = '<button class="btn pri co-big" id="nx">Дараагийнх</button><button class="btn" id="pv">Үргэлжлэлийг үзэх</button>'; ui.more.innerHTML = `${src}<p class="hint"><a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">Тоглолтыг нээх</a>${x.play ? ` · <a href="https://lichess.org/?fen=${encodeURIComponent(x.fen + ' 0 1')}#ai" target="_blank" rel="noopener noreferrer">Lichess дээр компьютерийн эсрэг дуусгах</a>` : ''}</p>`;
    $('#pv').onclick = () => { const h = ui.bd; gen++; h.innerHTML = ''; $('#pv').remove(); player(h, { fen: x.fen, mv: x.pv, san: x.pvS, flip: me === 'b', at: 1, from: x.no - 1 }); }; const b = $('#nx'); b.onclick = () => { Q.i++; step(); }; b.focus({ preventScroll: true });
    if (!ok) { B.badge(0); B.sync(base); B.last(); B.arrows([x.ok[0]]); }
  }
  begin();
}

/* ---------------- Гараа ---------------- */
const groups = s => [...new Set(D.lines.filter(x => x.s === s).map(x => x.g))];
const mark = k => !known(k) ? '<span class="co-st">Шинэ</span>' : isDue(k) ? '<span class="co-st due">Давтах</span>' : `<span class="co-st ok">${rec(k).due - st.day()} хоног</span>`;
function viewOpen(id) {
  const x = id && line(id);
  if (x) {
    page('open', `<p><a href="#/coach/open">‹ Бүх гараа</a></p><h1>${esc(x.t)}</h1><div class="co-two"><div id="pl"></div><div><section class="panel"><h2>Цааш нь яаж тоглох вэ</h2><p>${esc(x.plan)}</p></section><button class="btn pri co-big" id="dr">Санаж тоглох</button>${x.ext ? '<p><button class="btn" id="dx">15-р нүүдэл хүртэл тоглох</button></p>' : ''}</div></div>`);
    if (x.ext) $('#dx').onclick = () => start(['X-' + x.id], '#/coach/open/' + x.id);
    player($('#pl'), { mv: [...x.mv, ...(x.ext || [])], san: [...x.san, ...(x.extS || [])], say: x.say, flip: x.s === 'b', at: 0, note: '› дарж нүүдлүүдийг үз.' }); $('#dr').onclick = () => start(['L-' + x.id], '#/coach/open/' + x.id); return;
  }
  const sec = s => `<h2>${s === 'w' ? 'Цагаанаар' : 'Хараар'}</h2>${groups(s).map(g => { const L = D.lines.filter(x => x.s === s && x.g === g), i = D.gnote[g]; return `<section class="panel"><div class="co-gh"><h3>${esc(g)}</h3><button class="btn sm" data-g="${esc(g)}">Бүгдийг давтах</button></div>${i ? `<p>${esc(i)}</p>` : ''}<ul class="co-list">${L.map(x => `<li><a href="#/coach/open/${x.id}">${esc(x.t)}</a>${mark('L-' + x.id)}</li>`).join('')}</ul></section>`; }).join('')}`;
  page('open', `<h1>Гараа</h1><p class="co-lead">${D.lines.length} хувилбар. Нүүдэл бүрийг Stockfish-ээр шалгасан.${D.openNote ? ' ' + esc(D.openNote) : ''}</p>${sec('w')}${sec('b')}`);
  $$('[data-g]').forEach(b => b.onclick = () => start(D.lines.filter(x => x.g === b.dataset.g).map(x => 'L-' + x.id), '#/coach/open'));
}

/* ---------------- 10 гараа: нэг гарааны бүх зүйл нэг хуудсанд ---------------- */
function viewTen(id, tid) {
  const x = id && D.ten.find(t => t.id === id), T = x ? D.traps.filter(t => t.o === x.id) : [], tr = tid && T.find(t => t.id === tid);
  if (tr) {
    page('ten', `<p><a href="#/coach/ten/${x.id}">‹ ${esc(x.t)}</a></p><h1>${esc(tr.t)}</h1><p class="co-lead">${esc(tr.plan)}</p>${tr.bad ? '<div class="co-ctl" role="group" aria-label="Хувилбар"><button class="btn pri" data-w="0">Зөв тоглолт</button><button class="btn" data-w="1">Урхинд орвол</button></div>' : ''}<div class="co-two"><div id="pl"></div><div><button class="btn pri co-big" id="dr">Санаж тоглох</button></div></div>`);
    const show = w => { gen++; const v = w ? tr.bad : tr, h = document.createElement('div'); $('#pl').replaceChildren(h); player(h, { mv: v.mv, san: v.san, say: v.say, flip: x.s === 'b', note: '› дарж нүүдлүүдийг үз.' }); };
    show(0); $$('[data-w]').forEach(b => b.onclick = () => { $$('[data-w]').forEach(o => o.classList.toggle('pri', o === b)); show(+b.dataset.w); });
    $('#dr').onclick = () => start(['T-' + tr.id], `#/coach/ten/${x.id}/${tr.id}`); return;
  }
  if (x) {
    const L = x.ln.map(line), P = D.pos.filter(p => p.o === x.id), pn = P.filter(p => known('P-' + p.id)).length;
    const list = (w, h) => { const M = T.filter(t => t.w === w); return M.length ? `<h3>${h}</h3><ul class="co-list">${M.map(t => `<li><a href="#/coach/ten/${x.id}/${t.id}">${esc(t.t)}</a>${mark('T-' + t.id)}</li>`).join('')}</ul>` : ''; };
    page('ten', `<p><a href="#/coach/ten">‹ Үндсэн гараа</a></p><h1>${esc(x.t)}</h1><p class="co-lead">${esc(x.lead)}</p>
      <section class="panel"><h2>Яаж давуу болох вэ</h2><ul class="co-pts">${x.adv.map(p => `<li><b>${esc(p[0])}</b> ${esc(p[1])}</li>`).join('')}</ul></section>
      <section class="panel"><div class="co-gh"><h2>Хамгийн зөв хувилбарууд</h2><button class="btn sm" id="al">Бүгдийг давтах</button></div><ul class="co-list">${L.map(l => `<li><a href="#/coach/open/${l.id}">${esc(l.t)}</a>${mark('L-' + l.id)}</li>`).join('')}</ul></section>
      ${T.length ? `<section class="panel"><div class="co-gh"><h2>Урхи (трапп)</h2><button class="btn sm" id="at">Бүгдийг давтах</button></div>${list('me', 'Чи барина')}${list('op', 'Чамайг барих гэнэ')}</section>` : ''}
      ${P.length ? `<section class="panel co-cat"><div><h2>4–15-р нүүдлийн тактик</h2><p>${esc(D.cats.op.d)}</p><small>${pn} / ${P.length} үзсэн</small></div><button class="btn pri" id="ap">${P.length} байрлал бодох</button></section>` : ''}`);
    const on = (s, K) => { const b = $(s); if (b) b.onclick = () => start(K, '#/coach/ten/' + x.id); };
    on('#al', L.map(l => 'L-' + l.id)); on('#at', T.map(t => 'T-' + t.id)); on('#ap', P.map(p => 'P-' + p.id)); return;
  }
  const row = t => `<li><a href="#/coach/ten/${t.id}">${esc(t.t)}<small>${t.n} тоглолт, ${t.sc}% оноо</small></a><span class="co-st">${t.ln.filter(l => known('L-' + l)).length} / ${t.ln.length}</span></li>`;
  page('ten', `<h1>Чиний ${D.ten.length} үндсэн гараа</h1><p class="co-lead">${esc(D.tenNote)}</p>${['w', 'b'].map(s => `<h2>${s === 'w' ? 'Цагаанаар' : 'Хараар'}</h2><ul class="co-list panel">${D.ten.filter(t => t.s === s).map(row).join('')}</ul>`).join('')}<p><a href="#/coach/open">Бүх хувилбарын жагсаалт (${D.lines.length})</a></p>`);
}

/* ---------------- Хаана алддаг ---------------- */
// Нүүдэл бүрийн дараах дундаж үнэлгээ, тухайн тоглогчийн талаас
function curve(c, at) {
  const W = 320, H = 96, lo = Math.min(-1, ...c), hi = Math.max(1, ...c), x = i => 26 + i * (W - 36) / (c.length - 1), y = v => 8 + (hi - v) / (hi - lo) * (H - 26);
  return `<svg class="co-cv" viewBox="0 0 ${W} ${H}" role="img" aria-label="${c.map((v, i) => `${i + 1}-р нүүдэл ${sign(v)}`).join(', ')}"><path class="z" d="M26 ${y(0)}H${W - 10}"/><text x="22" y="${y(0) + 4}" text-anchor="end">0</text><path class="l" d="M${c.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}"/>${at ? `<path class="a" d="M${x(at - 1)} 6V${H - 16}"/><circle cx="${x(at - 1)}" cy="${y(c[at - 1])}" r="4.5"/>` : ''}${c.map((v, i) => i % 2 === 0 || i + 1 === at ? `<text x="${x(i)}" y="${H - 3}" text-anchor="middle"${i + 1 === at ? ' class="on"' : ''}>${i + 1}</text>` : '').join('')}</svg>`;
}
function viewSlip(id) {
  const x = id && D.slips.find(s => s.id === id);
  if (x) {
    page('slip', `<p><a href="#/coach/slip">‹ Бүх гараа</a></p><h1>${esc(x.t)}</h1><p class="co-lead">${esc(x.sum)}</p><div class="co-two"><div id="pl"></div><div><section class="panel"><h2>Дундаж үнэлгээ, чиний талаас</h2>${curve(x.c, x.at)}<p class="hint">${x.n} тоглолт. Хэвтээ тэнхлэг: нүүдлийн дугаар.</p></section>${x.err.length ? `<section class="panel"><h2>Хамгийн их давтагдсан алдаа</h2><ul class="co-list co-err">${x.err.map((e, i) => `<li><button data-e="${i}"${i ? '' : ' class="on"'}><b>${esc(e.hisS)}</b> биш, <b>${esc(e.okS)}</b><small>${e.k} удаа, дунджаар ${sign(-e.loss)} хүү${e.sc != null ? `, ${e.sc}% оноо` : ''}</small></button></li>`).join('')}</ul></section>` : '<section class="panel"><p>Давтагдсан том алдаа алга.</p></section>'}</div></div>`);
    const show = i => { gen++; const e = x.err[i]; $('#pl').innerHTML = ''; const h = document.createElement('div'); $('#pl').append(h); player(h, { mv: e.mv, san: e.san, flip: x.s === 'b', at: e.mv.length, say: { [e.mv.length - 1]: `Зөв нь ${e.okS}. Улаан сум: чиний ${e.hisS}.` } }); const f = $('.cb', h); if (f) arrows(f, e, x.s === 'b'); };
    $$('[data-e]').forEach(b => b.onclick = () => { $$('[data-e]').forEach(o => o.classList.toggle('on', o === b)); show(+b.dataset.e); }); if (x.err.length) show(0); return;
  }
  const row = s => `<a class="panel co-slip" href="#/coach/slip/${s.id}"><div><h3>${esc(s.t)}</h3><p>${esc(s.sum)}</p><small>${s.n} тоглолт, ${s.sc}% оноо</small></div>${curve(s.c, s.at)}</a>`;
  const pts = (h, L, c = '') => L && L.length ? `<h3>${h}</h3><ul class="co-pts ${c}">${L.map(p => `<li><b>${esc(p[0])}</b> ${esc(p[1])}</li>`).join('')}</ul>` : '';
  const table = t => `<div class="co-tw"><table class="co-t"><thead><tr>${t.h.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.r.map(q => `<tr>${q.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.n ? `<p class="hint">${esc(t.n)}</p>` : ''}`;
  const rep = D.rep ? `<h1>Шинжилгээ</h1><p class="co-lead">${esc(D.rep.lead)}</p><p><button class="btn" id="tofam">Гараа бүрийн шинжилгээ рүү</button></p><section class="panel"><h2>Юу сайжирсан бэ</h2>${table(D.rep.trend)}</section>${D.rep.phases.map(f => `<section class="panel co-ph"><h2>${esc(f.t)}</h2><p>${esc(f.d)}</p>${pts('Гол алдаа', f.bad)}${pts('Давуугаа яаж алддаг', f.lost)}${pts('Ололт', f.good)}</section>`).join('')}${D.rep.more.map(f => `<section class="panel"><h2>${esc(f.t)}</h2>${f.table ? table(f.table) : ''}${pts('', f.pts).replace('<h3></h3>', '')}</section>`).join('')}` : '';
  page('slip', `${rep}<h${rep ? 2 : 1} id="fam">Аль нүүдлээс давуугаа алддаг вэ</h${rep ? 2 : 1}><p class="co-lead">${esc(D.slipNote)}</p><h2>Хараар</h2>${D.slips.filter(s => s.s === 'b').map(row).join('')}<h2>Цагаанаар</h2>${D.slips.filter(s => s.s === 'w').map(row).join('')}`);
  if (rep) $('#tofam').onclick = () => $('#fam').scrollIntoView({ block: 'start' });
}
// Тоглуулагчийн самбар дээр хоёр сум: улаан нь нүүсэн, шар нь зөв
function arrows(cb, e, flip) {
  const xy = s => { const f = s.charCodeAt(0) - 97, r = +s[1] - 1; return flip ? [(7 - f) * 10 + 5, r * 10 + 5] : [f * 10 + 5, (7 - r) * 10 + 5]; };
  $('.arr', cb).innerHTML = [[e.his, 'red'], [e.ok, '']].map(([u, c]) => { const [a, b] = xy(u.slice(0, 2)), [p, q] = xy(u.slice(2, 4)), n = Math.hypot(p - a, q - b), X = (p - a) / n, Y = (q - b) / n, ex = p - X * 3.6, ey = q - Y * 3.6; return `<g class="${c}"><path d="M${a + X * 3} ${b + Y * 3}L${ex} ${ey}"/><path class="h" d="M${p} ${q}L${ex - Y * 2.7} ${ey + X * 2.7}L${ex + Y * 2.7} ${ey - X * 2.7}z"/></g>`; }).join('');
}

/* ---------------- Дасгал ---------------- */
function viewPos() {
  page('pos', `<h1>Өөрийн алдаанаас дасгал</h1><p class="co-lead">${esc(D.posNote)}</p>${Object.entries(D.cats).map(([c, x]) => { const L = D.pos.filter(p => p.c === c), n = L.filter(p => known('P-' + p.id)).length, d = L.filter(p => isDue('P-' + p.id)).length; return `<section class="panel co-cat"><div><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p><small>${n} / ${L.length} үзсэн${d ? `, ${d} давтах` : ''}</small></div><button class="btn pri" data-c="${c}">10-ыг бодох</button></section>`; }).join('')}`);
  $$('[data-c]').forEach(b => b.onclick = () => {
    const L = D.pos.filter(p => p.c === b.dataset.c).map(p => 'P-' + p.id), o = k => isDue(k) ? 0 : !known(k) ? 1 : 2;
    start(L.map((k, i) => [k, o(k), rec(k).due || 0, i]).sort((a, z) => a[1] - z[1] || a[2] - z[2] || a[3] - z[3]).slice(0, 10).map(a => a[0]), '#/coach/pos');
  });
}

/* ---------------- Сурах ---------------- */
function viewLearn(id) {
  const x = id && D.learn.find(l => l.id === id);
  if (!x) return page('learn', `<h1>Стратеги ба төгсгөл</h1><p class="co-lead">Цээжлэх биш, ойлгох зүйлс. Нэгийг нь уншаад дараагийн тоглолтдоо санаатай хэрэглэ.</p>${[...new Set(D.learn.map(l => l.g))].map(g => `<h2>${esc(g)}</h2><ul class="co-list panel">${D.learn.filter(l => l.g === g).map(l => `<li><a href="#/coach/learn/${l.id}">${esc(l.t)}</a>${rec('R-' + l.id).cnt ? '<span class="co-st ok">Уншсан</span>' : ''}</li>`).join('')}</ul>`).join('')}`);
  page('learn', `<p><a href="#/coach/learn">‹ Бүх сэдэв</a></p><h1>${esc(x.t)}</h1><p class="co-lead">${esc(x.lead)}</p><div class="co-two"><div id="pl"></div><section class="panel"><ul class="co-pts">${x.pts.map(p => `<li>${p.map((s, i) => i ? esc(s) : `<b>${esc(s)}</b>`).join(' ')}</li>`).join('')}</ul></section></div>`);
  if (x.fen || x.mv) player($('#pl'), { fen: x.fen || START, mv: x.mv || [], san: x.san || [], say: x.say || {}, flip: !!x.flip, note: x.note, at: x.at || 0 });
  if (!rec('R-' + x.id).cnt) st.set('R-' + x.id, { cnt: 1 });
}

/* ---------------- Анхаарах ---------------- */
function viewWatch() {
  const G = Object.entries(st.all()).filter(([k]) => k.startsWith('G-')).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 20).map(x => x[1]), pc = f => G.length ? Math.round(G.filter(g => g[f]).length / G.length * 100) : 0;
  page('watch', `<h1>Анхаарах зүйлс</h1>
    <section class="panel"><h2>3 дүрэм</h2><ol class="co-rules">${D.rules.map(r => `<li><b>${esc(r[0])}</b> ${esc(r[1])}</li>`).join('')}</ol></section>
    <section class="panel"><h2>Тоглолтын дараа</h2><p>Мөрдсөн дүрмээ сонгоод хадгал.</p><div class="co-chk">${D.rules.map((r, i) => `<label class="co-ck"><input type="checkbox" data-r="${'abc'[i]}"> ${esc(r[0])}</label>`).join('')}</div>${D.log ? D.log.map(f => `<fieldset class="co-pick"><legend>${esc(f.t)}</legend>${f.o.map((o, i) => `<label><input type="radio" name="${f.k}" value="${i + 1}"><span>${esc(o)}</span></label>`).join('')}</fieldset>`).join('') : ''}<button class="btn pri" id="sv">Тоглолтоо хадгалах</button>
      ${G.length ? `<p>Сүүлийн ${G.length} тоглолтод: ${D.rules.map((r, i) => `${i + 1}-р дүрэм ${pc('r' + 'abc'[i])}%`).join(', ')}.</p>${(D.log || []).map(f => { const T = f.o.map((o, i) => [o, G.filter(g => g[f.k] === i + 1).length]).filter(q => q[1]).sort((a, b) => b[1] - a[1]); return T.length ? `<p><b>${esc(f.t)}</b> ${T.map(q => `${esc(q[0])}: ${q[1]}`).join(', ')}</p>` : ''; }).join('')}` : ''}</section>
    ${D.watch.map(w => `<section class="panel"><h2>${esc(w.t)}</h2><ul class="co-pts">${w.pts.map(p => `<li><b>${esc(p[0])}</b> ${esc(p[1])}</li>`).join('')}</ul></section>`).join('')}
    <section class="panel"><h2>100 тоглолт тутам хэмжих</h2><div class="co-tw"><table class="co-t"><thead><tr><th>Үзүүлэлт</th><th>Одоо</th><th>Зорилт</th></tr></thead><tbody>${D.stats.map(s => `<tr>${s.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`);
  $('#sv').onclick = () => { const o = {}; $$('[data-r]').forEach(c => { o['r' + c.dataset.r] = c.checked ? 1 : 0; }); (D.log || []).forEach(f => { const c = $(`[name="${f.k}"]:checked`); if (c) o[f.k] = +c.value; }); st.set('G-' + Date.now(), o); viewWatch(); };
}

function route(parts) {
  gen++; keys = null; Q = null; const [a = '', b, c] = parts;
  ({ '': viewToday, month: D.month ? viewMonth : viewToday, ten: D.ten ? viewTen : viewToday, open: viewOpen, slip: viewSlip, pos: viewPos, learn: viewLearn, watch: viewWatch }[a] || viewToday)(b, c);
}
window.CoachUI = {
  stop() { gen++; keys = null; },
  async view(el, parts, store) {
    app = el; st = store; const my = ++gen;
    if (!D) { app.innerHTML = '<p class="loading">Ачаалж байна…</p>'; const b = await st.load(); if (my !== gen) return; D = b.days[0].data; }
    route(parts);
  }
};
})();
