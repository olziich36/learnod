/* Англиар ярья: 100 асуулт хариулт, 10 үе (data/talk.json), дуудлага audio/talk/<үе>-<дугаар><q|a>.mp3. Нээх үед л ачаалагдана.
   Үе бүр 10 асуулт, төгсгөлд нь зөвхөн сонсоод хариулдаг босс. Боссыг давбал дараагийн үе нээгдэнэ.
   Буруу хоёр хариулт нь ижил үеийн өөр асуултын зөв хариулт (pr.d): зөв хариулсны дараа тэр хоёр нь өөрийн асуулттайгаа автоматаар сонсогдоно.
   Явц: "<үе>-<дугаар>" {ok, e, w, a, at}, босс "<үе>-b". Өмнөх үед алдсан асуулт дараагийн үед дахин гарч ирнэ.
   window.TalkUI.view(app, parts, store) — store: { get, set, calc, may, full, mend, load, board, home, party } */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => String(Math.floor(n + 1e-6));
const BOSS = ['🐸', '🐺', '🦉', '🐊', '🐙', '🦂', '🦅', '🦖', '👻', '🐲'], COL = ['#ff8a5c', '#4c8dff', '#2fae66', '#b35cd6', '#e0a100', '#e0527c'];
const LIVES = 3, FIGHT = 5, REVIEW = 3; // босст амь, асуултын тоо; нэг үед буцаж ирэх алдсан асуултын дээд тоо
const mix = L => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const sub = { get on() { return ls('mt_talk_mn') !== '0'; }, set on(v) { ls('mt_talk_mn', v ? '1' : '0'); } }; // монгол хадмал
let book = null, gen = 0, timer = 0;
const later = (f, ms) => { const g = gen; clearTimeout(timer); timer = setTimeout(() => g === gen && f(), ms); };

/* ---------------- Дуудлага ---------------- */
// Нэг Audio-г дахин ашиглана: iPhone анхны даралтын дараа энэ элементийг өөрөө тоглуулахыг зөвшөөрдөг.
const au = new Audio(); let turn = 0, frame = 0;
function hush() { turn++; cancelAnimationFrame(frame); au.onended = au.onerror = null; au.pause(); document.querySelectorAll('.tk .now').forEach(e => e.classList.remove('now')); }
// Дуусахад end() нэг удаа дуудагдана. Хөтөч дууг хаасан бол blocked() дуудагдана. words: үг бүрийг дуудлагын дагуу тодруулах элемент.
function speak(file, { end, blocked, words, slow } = {}) {
  hush(); const t = turn, g = gen, live = () => t === turn && g === gen, W = words ? [...words.querySelectorAll('i')] : [];
  const len = W.map(w => w.textContent.length + 2), all = len.reduce((a, b) => a + b, 0); let done = false;
  const fin = () => { if (done || !live()) return; done = true; cancelAnimationFrame(frame); W.forEach(w => w.classList.remove('now')); if (end) end(); };
  const step = () => {
    if (!live() || done) return;
    if (au.duration) { let x = Math.max(0, (au.currentTime - .05) / (au.duration - .2)) * all, k = 0; while (k < W.length - 1 && x > len[k]) x -= len[k++]; W.forEach((w, i) => w.classList.toggle('now', i === k)); }
    frame = requestAnimationFrame(step);
  };
  au.src = `audio/talk/${file}.mp3`; au.playbackRate = slow ? .65 : 1; au.onended = fin;
  au.onerror = () => { if (live()) later(fin, 1200); }; // сүлжээ тасарсан ч тоглоом зогсохгүй
  au.play().then(() => { if (W.length) step(); }, e => { if (live() && e.name === 'NotAllowedError' && blocked) blocked(); });
}
let warm = null; const preload = id => { warm = ['q', 'a'].map(s => { const a = new Audio(); a.preload = 'auto'; a.src = `audio/talk/${id}${s}.mp3`; return a; }); };

/* ---------------- Явц ---------------- */
const day = n => book.days[n - 1], qs = d => d.items.slice(0, -1), boss = d => d.items[d.items.length - 1];
const find = id => day(parseInt(id)).items.find(x => x.id === id);
const solved = (st, d) => qs(d).filter(x => st.get(x.id)?.ok).length, beat = (st, d) => !!st.get(boss(d).id)?.ok;
const open = (st, n) => n === 1 || beat(st, day(n - 1)) || solved(st, day(n)) > 0;
const stars = (st, d) => d.items.reduce((s, x) => { const p = st.get(x.id); return s + (p?.ok ? p.e || 0 : 0); }, 0);
const missed = (st, n) => book.days.slice(0, n - 1).flatMap(qs).filter(x => { const p = st.get(x.id); return p?.ok && p.w && !p.r; });
const eng = t => t.split(' ').map(w => `<i>${esc(w)}</i>`).join(' ');
const top = (back, mid) => `<div class="tk-top"><a class="tk-ic" href="${back}" aria-label="Буцах">✕</a>${mid}<button type="button" class="tk-ic tk-mn" aria-pressed="${sub.on}" aria-label="Монгол хадмал">МН</button></div>`;
const wrap = (d, html) => `<div class="tk${sub.on ? '' : ' nomn'}" style="--c:${d ? d.color : '#0f766e'}">${html}</div>`;
function bindTop(app) { const b = app.querySelector('.tk-mn'); b.onclick = () => { sub.on = !sub.on; app.firstElementChild.classList.toggle('nomn', !sub.on); b.setAttribute('aria-pressed', sub.on); }; }

/* ---------------- Газрын зураг ---------------- */
function map(app, st) {
  const mine = { me: true, name: st.name, n: book.days.reduce((s, d) => s + solved(st, d), 0), b: book.days.filter(d => beat(st, d)).length };
  const cur = book.days.find(d => !beat(st, d)), got = book.days.reduce((s, d) => s + stars(st, d), 0);
  app.innerHTML = wrap(null, `<div class="tk-top"><a class="tk-ic" href="${st.home}" aria-label="Буцах">✕</a><h1>Англиар ярья</h1><span class="tk-sum">⭐ ${fmt(got)}</span></div>
  <main class="tk-map"><section class="tk-race" aria-label="Уралдаан"></section>
  <ol class="tk-path">${book.days.map(d => { const o = open(st, d.n), n = solved(st, d), b = beat(st, d);
    return `<li style="--c:${d.color}" class="${b ? 'ok' : ''}${d === cur ? ' cur' : ''}${o ? '' : ' shut'}"><${o ? `a href="#/talk/${d.n}"` : 'div aria-disabled="true"'} class="tk-node"><span class="ring" style="--p:${n * 10}"><span aria-hidden="true">${o ? d.icon : '🔒'}</span></span><span class="tx"><small>${d.n}-р үе</small><b>${esc(d.title)}</b><small>${b ? `Босс ${BOSS[d.n - 1]} ялагдсан · ${n}/10` : o ? `${n} / 10 асуулт` : 'Өмнөх боссыг ялбал нээгдэнэ'}</small></span></${o ? 'a' : 'div'}><span class="who" data-l="${d.n}"></span></li>`; }).join('')}
  <li class="end"><span class="tk-node"><span class="ring"><span aria-hidden="true">🏁</span></span><span class="tx"><b>100 асуулт!</b></span></span><span class="who" data-l="11"></span></li></ol></main>`);
  const draw = L => {
    const race = app.querySelector('.tk-race'); if (!race) return;
    race.innerHTML = L.map((x, i) => `<div class="${x.me ? 'me' : ''}" style="--a:${COL[i % COL.length]}"><span class="av">${esc([...(x.name || '?')].slice(0, 2).join(''))}</span><b>${esc(x.name)}${x.me ? ' (чи)' : ''}</b><span class="bar"><i style="width:${x.n}%"></i></span><small>${x.n} / 100</small></div>`).join('');
    app.querySelectorAll('.who').forEach(w => { w.innerHTML = L.map((x, i) => Math.min(10, x.b) + 1 === +w.dataset.l ? `<span class="av" style="--a:${COL[i % COL.length]}" title="${esc(x.name)}">${esc([...(x.name || '?')].slice(0, 2).join(''))}</span>` : '').join(''); });
  };
  draw([mine]); const g = gen;
  // Бусдын байрлал: сервер хараахан дэмждэггүй, эсвэл интернэтгүй бол зөвхөн өөрийнх нь харагдана
  Promise.resolve(st.board()).then(L => { if (g === gen && Array.isArray(L)) draw([mine, ...L.filter(x => !x.me).map(x => ({ name: x.name, n: Math.min(100, +x.n || 0), b: +x.b || 0 }))].sort((a, b) => b.b - a.b || b.n - a.n)); }).catch(() => {});
  st.party();
}

/* ---------------- Үеийн хуудас ---------------- */
function level(app, st, d) {
  const n = solved(st, d), full = n === qs(d).length, b = beat(st, d), back = missed(st, d.n).length;
  app.innerHTML = wrap(d, top('#/talk', `<h1>${d.n}-р үе</h1>`) + `<main class="tk-lv"><div class="tk-big" aria-hidden="true">${d.icon}</div><h2>${esc(d.title)}</h2>
    <p>${full ? (b ? 'Энэ үеийг давсан. Хүссэн үедээ давтаарай.' : 'Бүх асуултыг сурлаа. Одоо босстой тулаарай!') : `${n} / 10 асуулт${back && !n ? ` · өмнө алдсан ${Math.min(REVIEW, back)} асуулт бас ирнэ` : ''}`}</p>
    <div class="tk-acts">${full && !b ? '' : `<button type="button" class="tk-go" data-a="go">▶ ${full ? 'Давтах' : n ? 'Үргэлжлүүлэх' : 'Эхлэх'}</button>`}<button type="button" class="tk-go boss" data-a="boss"${full ? '' : ' disabled'}>${full ? BOSS[d.n - 1] : '🔒'} Босс${b ? ' ✓' : ''}</button>${full && !b ? '<button type="button" class="tk-b2" data-a="go">Давтах</button>' : ''}</div>
    ${n ? `<h3>Сурсан асуултууд</h3><div class="tk-list">${qs(d).filter(x => st.get(x.id)?.ok).map(({ id, pr }) => `<div><button type="button" class="tk-say" data-id="${id}" aria-label="Сонсох: ${esc(pr.en)}">🔊</button><p><b lang="en">${esc(pr.en)}</b><span class="mn">${esc(pr.mn)}</span><b lang="en" class="an">${esc(pr.a)}</b><span class="mn">${esc(pr.am)}</span></p></div>`).join('')}</div>` : ''}</main>`);
  bindTop(app);
  app.querySelector('main').onclick = e => {
    const s = e.target.closest('.tk-say'), a = e.target.closest('[data-a]')?.dataset.a;
    if (s) { speak(s.dataset.id + 'q', { end: () => { s.classList.add('now'); speak(s.dataset.id + 'a'); } }); s.classList.add('now'); }
    else if (a === 'go') start(app, st, d); else if (a === 'boss') fight(app, st, d);
  };
}
function start(app, st, d) {
  const todo = qs(d).filter(x => !st.get(x.id)?.ok), Q = todo.length ? todo : mix(qs(d));
  const old = todo.length ? mix(missed(st, d.n)).slice(0, REVIEW) : []; old.forEach((x, i) => Q.splice(Math.min(Q.length, 2 + i * 3), 0, x));
  ask(app, st, d, Q, 0);
}

/* ---------------- Асуулт ---------------- */
function scene() { return `<div class="tk-scene"><div class="em" aria-hidden="true"></div><div class="cc" aria-live="polite"><small class="of"></small><p class="en" lang="en"></p><p class="mn"></p></div><div class="tk-ctl"><button type="button" data-a="again" aria-label="Дахин сонсох">🔊</button><button type="button" data-a="slow" aria-label="Удаан сонсох">🐢</button></div></div>`; }
const choices = (pr, n) => mix([0, 1, 2]).map(i => { const x = i ? day(n).items[pr.d[i - 1] - 1] : { id: null, pr }; return { i, id: x.id, pr: x.pr }; });
const optHtml = (C, own) => `<div class="tk-opts">${C.map(c => `<div class="tk-opt" data-i="${c.i}"><button type="button" class="tk-say" data-id="${c.id || own}" aria-label="Хариултыг сонсох">🔊</button><button type="button" class="pk"><b lang="en">${esc(c.pr.a)}</b><span class="mn">${esc(c.pr.am)}</span></button></div>`).join('')}</div>`;
function ask(app, st, d, Q, k, single) {
  gen++; hush(); const it = Q[k], pr = it.pr, n = parseInt(it.id), had = st.get(it.id)?.ok, C = choices(pr, n);
  if (!had && !st.may(it.id)) { app.innerHTML = st.full('#/talk'); return; }
  const rec = { ...(st.get(it.id) || {}) }; let miss = 0, over = false, last = null;
  app.innerHTML = wrap(day(n), top(single ? '#/fix' : '#/talk/' + d.n, `<div class="tk-bar" role="img" aria-label="${k + 1} / ${Q.length}"><i style="width:${k / Q.length * 100}%"></i></div>`) + `<main class="tk-play">${scene()}<p class="tk-msg" role="status">${n !== d.n ? '🔁 Өмнө алдсан асуулт. ' : ''}Зөв хариултыг сонгоорой.</p>${optHtml(C, it.id)}<div class="tk-foot"></div></main>`);
  bindTop(app);
  const $ = s => app.querySelector(s), msg = (t, c = '') => { const m = $('.tk-msg'); m.textContent = t; m.className = 'tk-msg ' + c; };
  // Кино шиг: зураг, англи хадмал, доор нь монгол
  function show(id, side, of) {
    const p = find(id).pr; last = [id, side, of]; $('.em').textContent = side === 'q' ? '🧒💬' : p.e; $('.of').innerHTML = of ? `<span lang="en">${esc(p.en)}</span><span class="mn">${esc(p.mn)}</span>` : '';
    $('.en').innerHTML = eng(side === 'q' ? p.en : p.a); $('.cc>.mn').textContent = side === 'q' ? p.mn : p.am; $('.tk-scene').classList.toggle('ans', side === 'a');
  }
  const tell = (id, side, of, opt = {}) => { show(id, side, of); $('[data-a=again]').classList.remove('tap'); speak(id + side, { words: $('.en'), blocked: () => $('[data-a=again]')?.classList.add('tap'), ...opt }); };
  const row = i => $(`.tk-opt[data-i="${i}"]`);
  function win(i) {
    over = true; app.querySelectorAll('.pk').forEach(b => { b.disabled = true; }); row(i).classList.add('ok'); $('.tk-play').classList.add('done');
    if (!had) { rec.ok = Date.now(); rec.e = st.calc(pr.stars, rec); st.set(it.id, rec); } else st.mend(it.id, pr.stars, !miss);
    const end = k + 1 >= Q.length; $('.tk-foot').innerHTML = `<button type="button" class="tk-go" data-a="next">${end ? 'Дуусгах' : 'Дараагийн'} ▶</button>`; $('.tk-foot button').focus({ preventScroll: true });
    if (!end) preload(Q[k + 1].id);
    msg(`Зөв! ${had ? '' : '+1 ⭐'}`, 'ok');
    // Зөв хариулт, дараа нь нөгөө хоёр нь өөрийн асуулттайгаа
    const rest = C.filter(c => c.i), hot = i => app.querySelectorAll('.tk-opt').forEach(o => o.classList.toggle('hot', +o.dataset.i === i));
    const next = j => { if (j >= rest.length) { hot(-1); msg('Гурвууланг нь сонслоо. 🔊 дарж дахин сонсоорой.', 'ok'); return; } hot(rest[j].i); msg('Нөгөө хариултууд нь өөр асуултынх:', 'ok'); tell(rest[j].id, 'a', true, { end: () => later(() => next(j + 1), 700) }); };
    hot(0); tell(it.id, 'a', true, { end: () => later(() => next(0), 700) });
  }
  function lose(c) {
    miss++; const r = row(c.i); r.classList.add('no'); r.querySelector('.pk').disabled = true;
    if (!had) { rec.w = (rec.w || 0) + 1; rec.a = [...(rec.a || []), c.i].slice(-20); rec.at = [...(rec.at || []), Date.now()].slice(-20); if (!rec.f) rec.f = Date.now(); st.set(it.id, rec); }
    msg(`Энэ нь «${c.pr.en}» гэсэн асуултын хариулт. Дахин сонго!`, 'no'); tell(it.id, 'q');
  }
  app.querySelector('main').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a, s = e.target.closest('.tk-say'), o = e.target.closest('.pk');
    if (a === 'next') { if (k + 1 < Q.length) ask(app, st, d, Q, k + 1, single); else if (single) location.hash = '#/fix'; else finish(app, st, d); }
    else if (a) tell(...last, { slow: a === 'slow' });
    else if (s) { speak(s.dataset.id + 'a'); s.classList.add('now'); }
    else if (o && !over) { const c = C.find(x => x.i === +o.parentElement.dataset.i); c.i ? lose(c) : win(0); }
  };
  tell(it.id, 'q');
}
const party = el => { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const c = document.createElement('div'); c.className = 'tk-conf'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 60}ms;background:${['#ffc21a', '#2fae66', '#3b82f6', '#f0483e'][i % 4]}"></i>`).join(''); el.append(c); setTimeout(() => c.remove(), 2400); };
function ending(app, st, d, icon, h, p, acts, good) {
  gen++; hush(); app.innerHTML = wrap(d, top('#/talk', '<h1></h1>') + `<main class="tk-lv tk-end"><div class="tk-big" aria-hidden="true">${icon}</div><h2>${h}</h2><p>${p}</p><div class="tk-acts">${acts}</div></main>`); bindTop(app);
  app.querySelector('main').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'boss') fight(app, st, d); else if (a === 'go') start(app, st, d); };
  if (good) { party(app.firstElementChild); window.Praise?.done(app.firstElementChild); later(() => st.party(), 900); }
}
function finish(app, st, d) {
  const b = beat(st, d);
  ending(app, st, d, d.icon, '10 асуулт дууслаа!', b ? 'Сайн давтлаа.' : `Одоо босс ${BOSS[d.n - 1]} хүлээж байна. Ялбал дараагийн үе нээгдэнэ.`, b ? '<a class="tk-go" href="#/talk">Газрын зураг</a>' : `<button type="button" class="tk-go boss" data-a="boss">${BOSS[d.n - 1]} Босстой тулах</button><a class="tk-b2" href="#/talk">Дараа</a>`, true);
}

/* ---------------- Босс: бичвэргүй, зөвхөн сонсоно ---------------- */
function fight(app, st, d) {
  const it = boss(d), had = st.get(it.id)?.ok; if (!had && !st.may(it.id)) { gen++; hush(); app.innerHTML = st.full('#/talk'); return; }
  // Энэ үед алдсан асуултууд түрүүлж орно
  const L = mix(qs(d)), Q = mix([...L.filter(x => st.get(x.id)?.w), ...L.filter(x => !st.get(x.id)?.w)].slice(0, FIGHT)); let k = 0, bad = 0;
  function round() {
    gen++; hush(); const q = Q[k], C = choices(q.pr, d.n); let over = false;
    app.innerHTML = wrap(d, top('#/talk/' + d.n, `<div class="tk-hp" role="img" aria-label="Амь ${LIVES - bad}">${'❤️'.repeat(LIVES - bad)}${'🤍'.repeat(bad)}</div>`) + `<main class="tk-play tk-boss"><div class="tk-scene"><div class="em" aria-hidden="true">${BOSS[d.n - 1]}</div><div class="tk-bar"><i style="width:${(FIGHT - (k - bad)) / FIGHT * 100}%"></i></div><div class="cc" aria-live="polite"><p class="en" lang="en">🎧</p><p class="mn"></p></div><div class="tk-ctl"><button type="button" data-a="again" aria-label="Дахин сонсох">🔊</button><button type="button" data-a="slow" aria-label="Удаан сонсох">🐢</button></div></div><p class="tk-msg" role="status">${k + 1} / ${FIGHT}: асуултыг сонсоод хариулаарай.</p>${optHtml(C, q.id)}</main>`);
    bindTop(app); const $ = s => app.querySelector(s), say = slow => { $('[data-a=again]').classList.remove('tap'); speak(q.id + 'q', { slow, blocked: () => $('[data-a=again]')?.classList.add('tap') }); };
    app.querySelector('main').onclick = e => {
      const a = e.target.closest('[data-a]')?.dataset.a, s = e.target.closest('.tk-say'), o = e.target.closest('.pk');
      if (a) return say(a === 'slow'); if (s) { speak(s.dataset.id + 'a'); s.classList.add('now'); return; } if (!o || over) return;
      over = true; const i = +o.parentElement.dataset.i; app.querySelectorAll('.pk').forEach(b => { b.disabled = true; });
      $('.tk-opt[data-i="0"]').classList.add('ok'); if (i) { bad++; o.parentElement.classList.add('no'); }
      $('.en').innerHTML = eng(q.pr.en); $('.cc .mn').textContent = q.pr.mn; $('.tk-scene').classList.add(i ? 'hurt' : 'hit');
      const m = $('.tk-msg'); m.textContent = i ? 'Амиа алдлаа. Зөв хариултыг сонсоорой.' : 'Онолоо! 💥'; m.className = 'tk-msg ' + (i ? 'no' : 'ok');
      k++; speak(q.id + 'a', { end: () => later(() => bad >= LIVES ? stop(false) : k >= FIGHT ? stop(true) : round(), 600) });
    };
    say();
  }
  function stop(won) {
    const p = { ...(st.get(it.id) || {}) }; let plus = 0;
    if (!had) { const cost = won ? bad : 1; if (cost) p.w = (p.w || 0) + cost; /* ялагдал бүр 1 од */ if (!p.f) p.f = Date.now(); if (won) { p.ok = Date.now(); p.e = plus = st.calc(it.pr.stars, p); } st.set(it.id, p); } else if (won) plus = st.mend(it.id, it.pr.stars, !bad);
    const nx = day(d.n + 1);
    if (won) ending(app, st, d, '🏆', 'Боссыг яллаа!', `${plus ? `+${String(plus).replace('.', ',')} ⭐ · ` : ''}${nx ? `${nx.n}-р үе «${esc(nx.title)}» нээгдлээ.` : '100 асуултыг бүгдийг нь давлаа!'}`, nx ? `<a class="tk-go" href="#/talk/${nx.n}">${nx.icon} ${nx.n}-р үе ▶</a><a class="tk-b2" href="#/talk">Газрын зураг</a>` : '<a class="tk-go" href="#/talk">Газрын зураг 🏁</a>', true);
    else ending(app, st, d, BOSS[d.n - 1], 'Босс энэ удаа яллаа', 'Асуултуудаа нэг давтаад дахин тулаарай. Чи чадна!', '<button type="button" class="tk-go boss" data-a="boss">Дахин тулах</button><button type="button" class="tk-b2" data-a="go">Асуултаа давтах</button>');
  }
  round();
}

window.TalkUI = {
  stop() { gen++; hush(); clearTimeout(timer); window.Praise?.stop(); document.documentElement.classList.remove('tk-on'); },
  async view(app, parts, st) {
    gen++; hush(); document.documentElement.classList.add('tk-on');
    if (!book) { const g = gen; app.innerHTML = '<p class="loading">Ачаалж байна…</p>'; const b = await st.load(); if (g !== gen) return; book = b; }
    const d = book.days[+parts[0] - 1], it = d?.items[+parts[1] - 1]; window.scrollTo(0, 0);
    if (!d || !open(st, d.n)) return map(app, st);
    if (!it) return level(app, st, d);
    if (it === boss(d)) return solved(st, d) === 10 ? fight(app, st, d) : level(app, st, d);
    ask(app, st, d, [it], 0, true); // «Алдаагаа засах» хэсгээс нэг асуулт
  }
};
})();
