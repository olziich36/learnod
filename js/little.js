/* 5 настай хүүхдийн зурагтай тоглоом: IQ, тоо, сорил гурван хэсэг, шатуудтай (data/iq5.json, өдөр бүрт w, lv).
   Уншиж чадахгүй хүүхдэд зориулсан: тоглоом бүр хөдөлгөөнт жишээгээр эхэлнэ,
   нэг дэлгэцэд нэг даалгавар. Од нь бусад хүүхдийнхтэй адил: анх удаа зөв бол бүтэн, буруу дарах бүрд −1, доод тал нь 1.
   Алдсан даалгавраа 10 минутын дараа алдаагүй дахин тоглож чадвал алдсан одны тал нь буцаж ирнэ.
   window.Little.view(app, parts, store) — store: { get(key), set(key, data), name, home, total?() нийт од, rank?() цолны картын HTML, party?(дараа нь) шинэ цолны баяр, race?(el), logout? } */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const pref = { get mute() { try { return localStorage.getItem('mt_mute') === '1'; } catch (e) { return false; } }, set mute(v) { try { localStorage.setItem('mt_mute', v ? '1' : '0'); } catch (e) {} } };

/* ---------- Дуу ---------- */
let AC = null;
function tone(notes, type = 'sine', vol = .16) {
  if (pref.mute) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    notes.forEach(([f, at, len]) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + .02); });
  } catch (e) {}
}
const snd = { tap: () => tone([[520, 0, .12]]), good: () => tone([[523, 0, .2], [659, .11, .2], [784, .22, .35]], 'triangle'), no: () => tone([[260, 0, .2], [220, .13, .25]]), win: () => tone([[523, 0, .2], [659, .14, .2], [784, .28, .2], [1047, .42, .6]], 'triangle') };
// Төхөөрөмж дээр монгол хоолой байвал даалгаврыг уншина (жишээ нь Edge). Байхгүй бол том хүн уншиж өгнө.
const voice = () => { try { return speechSynthesis.getVoices().find(v => /^mn/i.test(v.lang)); } catch (e) { return null; } };
function speak(t) {
  if (pref.mute) return; const v = voice(); if (!v) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = .9; speechSynthesis.speak(u);
}
const hush = () => { try { speechSynthesis.cancel(); } catch (e) {} };

/* ---------- Зураг ---------- */
const COL = { red: '#f0483e', blue: '#3b82f6', yellow: '#ffc21a', green: '#2fae66' };
// Өгөгдөл доторх зураг: бэлэн SVG/HTML ('<' гэж эхэлнэ), тусгай тэмдэглэгээ (nd, op, z, sil), эсвэл эможи.
function pic(t) {
  if (t[0] === '<') return t;
  const p = t.split(':');
  switch (p[0]) {
    case 'nd': return `<span class="lt-nd"><b>${esc(p[1])}</b><span>${'<i></i>'.repeat(+p[1])}</span></span>`;
    case 'n': return `<b class="lt-num d${+p[1] % 10}">${esc(p[1])}</b>`;
    case 'op': return `<b class="lt-op${p[1] === '?' ? ' q' : ''}">${esc(p[1])}</b>`;
    case 'z': return `<span class="lt-e" style="font-size:${p[2] / 100}em">${p[1]}</span>`;
    case 'sil': return `<span class="lt-e lt-sil">${p[1]}</span>`;
  }
  return `<span class="lt-e">${esc(t)}</span>`;
}

/* ---------- Даалгаврын төрлүүд: K[kind](el, pr, api) ---------- */
// api: mix сонголтыг холино, ok() зөв дуусгасан, bad(i) буруу дарсан, later(fn, ms) дэлгэц хэвээр байвал ажиллана
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const shake = b => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
const optBtn = (t, i, lab = '') => `<button class="lt-opt" data-i="${i}"${lab ? ` aria-label="${esc(lab)}"` : ''}>${pic(t)}</button>`;
const K = {
  choose(el, pr, api) {
    const ana = pr.stage[0] === 'ana', st = ana ? pr.stage.slice(1).concat('op:?') : pr.stage;
    el.innerHTML = `${!st.length ? '' : ana ? `<div class="lt-ana">${pic(st[0])}<b>➜</b>${pic(st[1])}${pic(st[2])}<b>➜</b>${pic(st[3])}</div>` : `<div class="lt-stage${st.length > 4 ? ' seq' : ''}${st.length > 6 ? ' long' : ''}" style="--k:${st.length}">${st.map(pic).join('')}</div>`}<div class="lt-opts${pr.pics.length % 2 ? '' : pr.pics.length === 4 && /lt-sud|lt-bal|lt-tg|lt-eq/.test(st.join('')) ? ' four' : ' two'}">${(api.mix && !/^n:/.test(pr.pics[0]) ? shuffle(pr.pics.map((_, i) => i)) : pr.pics.map((_, i) => i)).map(i => optBtn(pr.pics[i], i, pr.choices[i])).join('')}</div>`;
    let miss = 0; const help = () => el.querySelector('.lt-pics.hid')?.classList.remove('hid'); // тоогоор бодоход алдвал зураг нь тусална
    el.querySelectorAll('.lt-opt').forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      if (i === pr.answer) { b.classList.add('yes'); const q = el.querySelector('.lt-op.q'), h = el.querySelector('.lt-sud .q'); if (q) q.outerHTML = `<span class="lt-in">${pic(pr.pics[i])}</span>`; if (h) { h.innerHTML = pic(pr.pics[i]); h.classList.add('in'); } help(); return api.ok(); }
      shake(b); b.classList.add('off'); b.disabled = true; help(); api.bad(i);
      if (++miss >= 2 || pr.pics.length < 3) el.querySelector(`.lt-opt[data-i="${pr.answer}"]`).classList.add('help');
    });
  },
  spot(el, pr, api) {
    let miss = 0;
    el.innerHTML = `<div class="lt-row" style="--c:${pr.row.length}">${pr.row.map((t, i) => optBtn(t, i, `${i + 1}`)).join('')}</div>`;
    el.querySelectorAll('.lt-opt').forEach(b => b.onclick = () => {
      if (+b.dataset.i === pr.answer) { b.innerHTML = pic(pr.fix); b.classList.remove('help'); b.classList.add('yes'); return api.ok(); }
      shake(b); api.bad(); if (++miss >= 2) el.querySelector(`.lt-opt[data-i="${pr.answer}"]`).classList.add('help');
    });
  },
  order(el, pr, api) {
    let k = 0, miss = 0;
    el.innerHTML = `<div class="lt-slots">${pr.items.map((t, i) => `<span>${/^n:/.test(t) ? '' : i + 1}</span>`).join('')}</div><div class="lt-opts mixo">${pr.mix.map(i => optBtn(pr.items[i], i)).join('')}</div>`;
    el.querySelectorAll('.lt-opt').forEach(b => b.onclick = () => {
      if (+b.dataset.i !== k) { shake(b); api.bad(); if (++miss >= 2) el.querySelector(`.lt-opt[data-i="${k}"]`).classList.add('help'); return; }
      el.querySelectorAll('.lt-slots span')[k].innerHTML = pic(pr.items[k]); b.classList.remove('help'); b.classList.add('gone'); b.disabled = true; miss = 0; k++; snd.tap(); if (k === pr.items.length) api.ok();
    });
  },
  pairs(el, pr, api) {
    let open = [], done = 0, lock = false;
    el.innerHTML = `<div class="lt-cards" style="--c:${pr.cards.length > 10 ? 4 : pr.cards.length > 8 ? 5 : pr.cards.length > 6 ? 4 : 3}">${pr.cards.map((c, i) => `<button class="lt-card" data-i="${i}" aria-label="Хаалттай карт ${i + 1}"><span>${c}</span></button>`).join('')}</div>`;
    el.querySelectorAll('.lt-card').forEach(b => b.onclick = () => {
      if (lock || b.classList.contains('up')) return;
      b.classList.add('up'); snd.tap(); open.push(b); if (open.length < 2) return;
      const [x, y] = open; open = [];
      if (pr.cards[x.dataset.i] === pr.cards[y.dataset.i]) { x.classList.add('yes'); y.classList.add('yes'); if (++done === pr.cards.length / 2) api.ok(); }
      else { lock = true; api.later(() => { x.classList.remove('up'); y.classList.remove('up'); lock = false; }, 950); }
    });
  },
  // Хоосон нүднүүдийг доорх товчоор бөглөнө. seq: хялбараас нь эхлэх дараалал, өөр нүдийг дарж сонгож болно.
  fill(el, pr, api) {
    let cur = 0, miss = 0; const left = new Set(pr.seq);
    el.innerHTML = `${pr.body}<div class="lt-keys" style="--c:${pr.keys.length > 8 ? 6 : pr.keys.length}">${pr.keys.map((t, i) => optBtn(t, i)).join('')}</div>`;
    const H = [...el.querySelectorAll('.lt-h')], keys = [...el.querySelectorAll('.lt-opt')];
    const pickH = h => { cur = h; miss = 0; keys.forEach(b => b.classList.remove('help')); H.forEach((x, i) => { x.classList.toggle('on', i === h); x.disabled = !left.has(i); }); };
    H.forEach((x, i) => x.onclick = () => { snd.tap(); pickH(i); });
    keys.forEach((b, i) => b.onclick = () => {
      if (!left.has(cur)) return;
      if (i !== pr.ans[cur]) { shake(b); api.bad(); if (++miss >= 2) keys[pr.ans[cur]].classList.add('help'); return; }
      H[cur].innerHTML = pic(pr.keys[i]); H[cur].classList.add('in'); left.delete(cur);
      if (left.size) { snd.tap(); pickH(pr.seq.find(h => left.has(h))); } else { pickH(-1); api.ok(); }
    });
    pickH(pr.seq[0]);
  },
  // Нийлбэр нь зорилтот тоо болтол картуудыг сонгоно. Сонгосон картыг дахин дарвал буцна.
  sum(el, pr, api) {
    let miss = 0, end = false; const on = new Set(), sum = () => [...on].reduce((s, i) => s + pr.cards[i], 0);
    el.innerHTML = `<div class="lt-load"><span class="lt-e">${pr.e}</span><b>${pic('n:' + pr.target)}</b></div><div class="lt-tank" style="--c:${Math.min(10, pr.target)}" aria-hidden="true">${'<i></i>'.repeat(pr.target)}</div><div class="lt-keys big" style="--c:${pr.cards.length > 4 ? 3 : pr.cards.length}">${pr.cards.map((c, i) => optBtn('n:' + c, i)).join('')}</div>`;
    const B = [...el.querySelectorAll('.lt-opt')];
    const show = () => { const n = sum(); el.querySelectorAll('.lt-tank i').forEach((x, i) => x.classList.toggle('on', i < n)); B.forEach((b, i) => { b.classList.toggle('yes', on.has(i)); b.setAttribute('aria-pressed', on.has(i)); b.classList.toggle('help', miss >= 2 && !end && pr.sol.includes(i) && !on.has(i)); }); };
    B.forEach((b, i) => b.onclick = () => {
      if (end) return;
      if (on.has(i)) { on.delete(i); snd.tap(); return show(); }
      if (sum() + pr.cards[i] > pr.target) { api.bad(); if (++miss >= 2) on.clear(); show(); return shake(b); }
      on.add(i); if (sum() === pr.target) { end = true; show(); return api.ok(); } snd.tap(); show();
    });
    show();
  },
  // Тооны шулуун дээр алхам алхмаар үсэрнэ: идэвхтэй тэмдэг (+2, −1)-ийн дагуу буух нүдийг дарна.
  hop(el, pr, api) {
    let k = 0, miss = 0; const c = pr.top > 6 ? 5 : pr.top;
    el.innerHTML = `<div class="lt-steps">${pr.steps.map(s => `<b class="${s > 0 ? 'p' : 'm'}">${s > 0 ? '+' : '−'}${Math.abs(s)}</b>`).join('')}</div><div class="lt-pads" style="--c:${c}">${Array.from({ length: pr.top }, (_, i) => `<button class="lt-opt" data-i="${i + 1}"><span class="who" aria-hidden="true"></span>${pic('n:' + (i + 1))}</button>`).join('')}</div>`;
    const S = [...el.querySelectorAll('.lt-steps b')], pad = n => el.querySelector(`.lt-opt[data-i="${n}"]`);
    const put = n => { el.querySelectorAll('.who').forEach(w => w.textContent = ''); pad(n).firstElementChild.textContent = pr.who; S.forEach((b, i) => { b.classList.toggle('on', i === k); b.classList.toggle('done', i < k); }); };
    el.querySelectorAll('.lt-opt').forEach(b => b.onclick = () => {
      if (k >= pr.path.length) return;
      if (+b.dataset.i !== pr.path[k]) { shake(b); api.bad(); if (++miss >= 2) pad(pr.path[k]).classList.add('help'); return; }
      b.classList.remove('help'); miss = 0; k++; put(pr.path[k - 1]); if (k === pr.path.length) { b.classList.add('yes'); api.ok(); } else snd.tap();
    });
    put(pr.start);
  },
  // Тоон тор: эхний тооноос дүрмээр (+1, −1, +2…) хөрш нүд рүү алхана.
  trail(el, pr, api) {
    let k = 1, miss = 0;
    el.innerHTML = `<div class="lt-steps"><span class="lt-e">${pr.who}</span><b class="on ${pr.step > 0 ? 'p' : 'm'}">${pr.step > 0 ? '+' : '−'}${Math.abs(pr.step)}</b><span class="lt-e">${pr.goal}</span></div><div class="lt-grid" style="--c:${pr.w}">${pr.cells.map((n, i) => `<button class="lt-opt" data-i="${i}">${pic('n:' + n)}<span class="who" aria-hidden="true">${i === pr.path[0] ? pr.who : i === pr.path[pr.path.length - 1] ? pr.goal : ''}</span></button>`).join('')}</div>`;
    const B = [...el.querySelectorAll('.lt-opt')]; B[pr.path[0]].classList.add('yes');
    B.forEach((b, i) => b.onclick = () => {
      if (k >= pr.path.length || pr.path.slice(0, k).includes(i)) return;
      if (i !== pr.path[k]) { shake(b); api.bad(); if (++miss >= 2) B[pr.path[k]].classList.add('help'); return; }
      B[pr.path[k - 1]].querySelector('.who').textContent = ''; b.querySelector('.who').textContent = pr.who;
      b.classList.remove('help'); b.classList.add('yes'); miss = 0; k++; if (k === pr.path.length) api.ok(); else snd.tap();
    });
  },
  // Сумнуудыг оюундаа дагаад очих нүдийг шууд дарна. Зөв бол зам нь гарна.
  land(el, pr, api) {
    let miss = 0, end = false; const A = { r: 0, d: 90, l: 180, u: 270 };
    el.innerHTML = `<div class="lt-arr">${[...pr.moves].map(m => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 15h16V6l15 14-15 14v-9H5z" fill="#3b7cf0" stroke="#17203d" stroke-width="2.5" stroke-linejoin="round" transform="rotate(${A[m]} 20 20)"/></svg>`).join('')}</div><div class="lt-grid lt-land" style="--c:${pr.w}">${Array.from({ length: pr.w * pr.w }, (_, i) => `<button class="lt-opt${i === pr.start ? ' yes' : ''}" data-i="${i}" aria-label="${Math.floor(i / pr.w) + 1}-р мөр, ${i % pr.w + 1}-р нүд">${i === pr.start ? pic(pr.who) : ''}</button>`).join('')}</div>`;
    const B = [...el.querySelectorAll('.lt-opt')], S = [...el.querySelectorAll('.lt-arr svg')];
    B.forEach((b, i) => b.onclick = () => {
      if (end || i === pr.start) return;
      if (i !== pr.answer) { shake(b); api.bad(); if (++miss >= 2) B[pr.answer].classList.add('help'); return; }
      end = true; b.classList.remove('help'); B[pr.start].innerHTML = ''; pr.path.forEach(c => B[c].classList.add('yes')); b.innerHTML = pic(pr.who); S.forEach(x => x.classList.add('done')); api.ok();
    });
  },
  maze(el, pr, api) {
    const w = pr.w, open = new Set(pr.open.map(p => p.join('-'))), can = (a, b) => open.has(Math.min(a, b) + '-' + Math.max(a, b));
    let b = '<rect x="0" y="0" width="100%" height="100%" rx="8" fill="#e9f8ec"/>', walls = `M0 0H${w * 20}V${w * 20}H0Z`;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const c = y * w + x; if (x < w - 1 && !can(c, c + 1)) walls += `M${x * 20 + 20} ${y * 20}v20`; if (y < w - 1 && !can(c, c + w)) walls += `M${x * 20} ${y * 20 + 20}h20`; }
    el.innerHTML = `<div class="lt-maze" tabindex="0" role="application" aria-label="Төөрдөг байшин. Сумтай товчоор ч явж болно."><svg viewBox="-2 -2 ${w * 20 + 4} ${w * 20 + 4}">${b}<polyline class="trail"/><path d="${walls}" class="walls"/></svg><span class="who">${pr.a}</span><span class="goal">${pr.b}</span></div>`;
    const box = el.querySelector('.lt-maze'), who = box.querySelector('.who'), tr = box.querySelector('.trail'), path = [0]; let end = false;
    box.style.setProperty('--w', w); box.querySelector('.goal').style.cssText = `left:${(w - 1) / w * 100}%;top:${(w - 1) / w * 100}%`;
    const xy = c => [c % w * 20 + 10, Math.floor(c / w) * 20 + 10];
    const go = c => {
      const cur = path[path.length - 1]; if (end || c === cur || !can(c, cur)) return false;
      if (path[path.length - 2] === c) path.pop(); else path.push(c);
      who.style.left = c % w / w * 100 + '%'; who.style.top = Math.floor(c / w) / w * 100 + '%'; tr.setAttribute('points', path.map(xy).join(' '));
      if (c === w * w - 1) { end = true; api.ok(); } return true;
    };
    let down = false;
    const at = e => {
      if (!down) return; const r = box.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * w), y = Math.floor((e.clientY - r.top) / r.height * w); if (x < 0 || y < 0 || x >= w || y >= w) return;
      // Хуруу хурдан гүйвэл шулуун хонгилоор нүд нүдээр дагуулна
      for (let g = 0; g < w; g++) { const c = path[path.length - 1], cx = c % w, cy = Math.floor(c / w); if (cx !== x && cy !== y) break; if (!go(c + Math.sign(x - cx) + w * Math.sign(y - cy))) break; }
    };
    box.onpointerdown = e => { down = true; try { box.setPointerCapture(e.pointerId); } catch (x) {} at(e); }; box.onpointermove = at; box.onpointerup = box.onpointercancel = () => { down = false; };
    box.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -w, ArrowDown: w }[e.key]; if (d) { e.preventDefault(); const c = path[path.length - 1] + d; if (c >= 0 && c < w * w) go(c); } };
  }
};

/* ---------- Дэлгэцүүд ---------- */
let book = null, gen = 0, last = 0; // last: сүүлд тоглосон тоглоом, жагсаалт руу буцахад тэр хавьд нь очно
const starsOf = (items, st) => items.reduce((s, it) => { const p = st.get(it.id); return s + (p && p.ok ? p.e || 0 : 0); }, 0);
const dayDone = (d, st) => d.items.every(it => (st.get(it.id) || {}).ok);
const soundBtn = () => `<button class="lt-ic" id="ltm" aria-label="Дуу асаах, унтраах">${pref.mute ? '🔇' : '🔊'}</button>`;
function bindMute() { const b = document.getElementById('ltm'); b.onclick = () => { pref.mute = !pref.mute; b.textContent = pref.mute ? '🔇' : '🔊'; if (pref.mute) { hush(); window.Praise.stop(); } else snd.tap(); }; }

// Гурван хэсэг, тус бүр шатуудтай. Шат: [тэмдэг, нэр, үндсэн өнгө, цайвар өнгө]
const WORLDS = [
  { id: 'iq', icon: '🧠', title: 'IQ', levels: [['🌱', '1-р шат', '#22a565', '#d9f6e4'], ['🌿', '2-р шат', '#0e9fa8', '#d5f3f4'], ['🌳', '3-р шат', '#3b7cf0', '#dce8ff'], ['🚀', '4-р шат', '#8a55ea', '#eae0ff'], ['💎', '5-р шат', '#c2255c', '#ffdbe8']] },
  { id: 'num', icon: '🔢', title: 'Тоо', levels: [['1–5', '5 хүртэл', '#f07a1f', '#ffe8d3'], ['10', '10 хүртэл', '#e2417f', '#ffdfeb'], ['+−', 'Нэмэх, хасах', '#6d5df6', '#e4e1ff']] },
  { id: 'pro', icon: '🏰', title: 'Сорил', levels: [['🥉', '1-р шат', '#d9731a', '#ffe6cf'], ['🥈', '2-р шат', '#3f6fb5', '#dde8f8'], ['🥇', '3-р шат', '#b27a00', '#fff0bf'], ['💎', '4-р шат', '#0f766e', '#d3f2ee']] }
];
const worldOf = d => WORLDS.find(w => w.id === (d.w || 'iq')), levelOf = d => worldOf(d).levels[(d.lv || 1) - 1];
const tint = d => { const l = levelOf(d); return ` style="--lc:${l[2]};--ll:${l[3]}"`; };
const lw = { get() { try { return localStorage.getItem('mt_lw') || 'iq'; } catch (e) { return 'iq'; } }, set(v) { try { localStorage.setItem('mt_lw', v); } catch (e) {} } };
// Дуусдаггүй сорил: өдөрт нэг л мөр хадгална (max-ОООСӨӨ): e од (өдөрт дээд тал нь MAXS), n бодсон, lv түвшин, best дээд түвшин
const MAXS = 20, pad2 = x => String(x).padStart(2, '0');
const maxKey = (back = 0) => { const t = new Date(); t.setDate(t.getDate() - back); return `max-${t.getFullYear()}${pad2(t.getMonth() + 1)}${pad2(t.getDate())}`; };
const maxDay = st => { const t = st.get(maxKey()); if (t && t.n) return { ...t }; for (let i = 1; i < 60; i++) { const p = st.get(maxKey(i)); if (p && p.lv) return { n: 0, e: 0, lv: p.lv, best: p.best || p.lv }; } return { n: 0, e: 0, lv: 4, best: 4 }; };
const maxCard = st => { const m = maxDay(st); return `<a class="lt-max" href="#/little/max" aria-label="Дуусдаггүй сорил, ${m.lv}-р түвшин, өнөөдөр ${m.e || 0}/${MAXS} од"><span>🎢</span><div><b>∞ Сорил</b><small>⚡${m.lv} · ⭐ ${m.e || 0}/${MAXS}</small></div><b class="go">▶</b></a>`; };
const leo = () => window.Little.leo ? `<span class="lt-leo" aria-hidden="true">${window.Little.leo}</span>` : '';

function map(app, st) {
  const days = book.days, has = WORLDS.filter(w => days.some(d => worldOf(d) === w)), W = has.find(w => w.id === lw.get()) || has[0], mine = days.filter(d => worldOf(d) === W);
  const cur = mine.find(d => !dayDone(d, st)), got = days.reduce((s, d) => s + starsOf(d.items, st), 0), doneIn = L => L.filter(d => dayDone(d, st)).length;
  const lastD = last && worldOf(days[last - 1]) === W ? days[last - 1] : null, openLv = (lastD || cur || mine[0]).lv || 1;
  const tile = d => { const ok = dayDone(d, st), n = d.items.filter(it => (st.get(it.id) || {}).ok).length; return `<a href="#/little/${d.n}" data-n="${d.n}" class="lt-day${ok ? ' ok' : ''}${d === cur ? ' cur' : ''}" aria-label="${esc(d.title)}, ${n}/${d.items.length}${ok ? ', дууссан' : ''}"><span>${d.sticker}</span>${ok ? '<em>⭐</em>' : ''}<small>${d.items.map((_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</small></a>`; };
  app.innerHTML = `<div class="lt lt-home"${tint(cur || mine[0])}><div class="lt-top">${st.home ? `<a class="lt-ic" href="${esc(st.home)}" aria-label="Гарах">✕</a>` : '<button class="lt-ic" id="lto" aria-label="Гарах, том хүнд">🚪</button>'}<h1><span class="lt-tot">⭐ ${st.total ? st.total() : got}</span></h1>${soundBtn()}</div>
    <main class="lt-map">
    <div class="lt-hero">${leo()}<div><p class="lt-hi">Сайн уу${st.name ? ', ' + esc(st.name) : ''}!</p>${cur ? `<a class="lt-go lt-cont" href="#/little/${cur.n}" aria-label="Үргэлжлүүлэх: ${esc(cur.title)}"><b>▶</b> ${cur.sticker}</a>` : '<a class="lt-go lt-cont" href="#/little/max" aria-label="Дуусдаггүй сорил"><b>▶</b> 🎢</a>'}</div></div>
    ${st.rank ? st.rank() : ''}
    ${st.chess ? st.chess() : ''}
    ${st.easy ? st.easy() : ''}
    ${st.talk ? st.talk() : ''}
    ${st.fun ? st.fun() : ''}
    ${maxCard(st)}
    <div class="lt-tabs">${has.map(w => { const L = days.filter(d => worldOf(d) === w); return `<button data-w="${w.id}" aria-pressed="${w === W}"><span>${w.icon}</span><b>${w.title}</b><small>${doneIn(L)}/${L.length}</small>${w.id === 'pro' && !L.some(d => d.items.some(it => (st.get(it.id) || {}).ok)) ? '<em aria-hidden="true">✨</em>' : ''}</button>`; }).join('')}</div>
    ${W.levels.map(([icon, name, c, l], v) => { const L = mine.filter(d => (d.lv || 1) === v + 1), n = doneIn(L); return `<details class="lt-level" style="--lc:${c};--ll:${l}"${v + 1 === openLv ? ' open' : ''}><summary aria-label="${esc(name)}, ${n}/${L.length} дууссан"><span class="lt-badge${icon.length > 2 ? ' s' : ''}">${icon}</span><span class="lt-bar"><i style="width:${n / L.length * 100}%"></i></span><b>${n === L.length ? '🏅' : `${n}/${L.length}`}</b></summary><div class="lt-days">${L.map(tile).join('')}</div></details>`; }).join('')}
    ${st.race ? '<section class="panel lb" id="ltr"><h2>🏆 Уралдаан</h2></section>' : ''}
    <details class="lt-par"><summary>Ээж, аавд</summary>
      <p>Гурван хэсэг, ${days.length} тоглоом, ${days.reduce((s, d) => s + d.items.length, 0)} даалгавар. <b>🧠 IQ</b> нь 🌱-аас 💎 хүртэл таван шаттай. <b>🔢 Тоо</b> нь 5 хүртэл, 10 хүртэл, дараа нь холимог нэмэх, хасах гэсэн гурван шаттай. <b>🏰 Сорил</b> нь нэмэх, хасахыг логиктой хослуулсан хэсэг, 🥉-аас 💎 хүртэл дөрвөн шаттай: пирамид, нууц тоо, дэлгүүр. Хоёр хэсгийн <b>💎 шат</b> нь хамгийн хүнд нь: 200 даалгавар, 500 од, 20 хүртэлх тоо, цаас нугалах, 6×6 судоку. Аль ч хэсгээс нь шууд эхэлж болно. <b>🎢 ∞ Сорил</b> нь бодлогоо өөрөө шинээр зохиодог тул дуусахгүй: дараалан зөв бодвол хүндэрч, алдвал хөнгөрнө (⚡1–12). Бодлого бүр 1 од, өдөрт 20 хүртэл, түүнээс цааш одгүй тоглоно. Хэцүү бол өмнөх шат руугаа буцаарай. Өдөрт 1–2 тоглоом, 5–10 минут хангалттай. Тоглоом бүр гар яаж дарахыг үзүүлсэн богино жишээгээр эхэлдэг. 👀 товч жишээг дахин үзүүлнэ.</p>
      ${st.limitNote && st.limitNote() ? `<p><b>📅 Өдрийн хязгаар:</b> ${st.limitNote()}</p>` : ''}
      <p>Хариуг нь хэлж өгөлгүй хүлээгээрэй. Анх удаа зөв дарвал бүтэн од (хүндрэлээс хамаарч 1–3), буруу дарах бүрд нэг од хасагдана, гэхдээ дор хаяж 1 од авна. Алдсан даалгавраа 10 минутын дараа алдаагүй дахин тоглож чадвал алдсан одны тал нь буцаж ирнэ. Тоогоор бодоход нэг алдвал зураг нь гарч тусална, хоёр алдвал зөв хариу зөөлөн анивчина. Дараа нь «Яаж мэдсэн бэ?» гэж асуугаарай.</p>
      <p>${voice() ? 'Энэ төхөөрөмж даалгаврыг монголоор уншина.' : 'Энэ төхөөрөмж дээр монгол хоолой алга, тиймээс дээд талын өгүүлбэрийг та уншиж өгч болно. Компьютерийн Microsoft Edge хөтөч ихэвчлэн монголоор уншдаг.'}</p>
      <p>Даалгаврууд 4–5 насны сэтгэн бодох номуудын төрлүүдээр болон ой санамж, толин зураг, судоку, тооны нэмэлт төрлөөр зохиогдсон. Энэ бол дасгал, IQ хэмждэг тест биш.</p>
      ${st.logout ? `<p><b>Гарах:</b> ${st.home ? 'дээд буланд ✕ дараад, нүүр хуудсанд «Гарах».' : 'дээд буланд 🚪 дарна.'} Гарвал дахин нэвтрэхэд PIN эсвэл нууц үг хэрэгтэй. Гарахгүй бол энэ төхөөрөмж дээр нэвтэрсэн хэвээр байна.</p>${st.install ? '<p><b>Апп болгох:</b> <a href="#/app">📲 утас, таблетын дэлгэцэд суулгах</a></p>' : ''}` : '<p>Уралдаанд оролцуулах бол эцэг эхийн хэсэгт хүүхдээ нэмээд, нэрээр нь нэвтрүүлнэ.</p>'}</details></main></div>`;
  bindMute();
  app.querySelectorAll('.lt-tabs button').forEach(b => b.onclick = () => { lw.set(b.dataset.w); if (!lastD || b.dataset.w !== W.id) last = 0; snd.tap(); map(app, st); app.querySelector(`.lt-tabs [data-w="${b.dataset.w}"]`).focus({ preventScroll: true }); });
  if (st.race) st.race(document.getElementById('ltr'));
  if (lastD) app.querySelector(`.lt-day[data-n="${lastD.n}"]`)?.scrollIntoView({ block: 'center' });
  const o = document.getElementById('lto'); if (o) o.onclick = () => leave(app, st, o);
}
// Том хүний гарц: бага хүүхэд санамсаргүй гаргахгүйн тулд товчийг нэг секунд гаруй дарж барина. Гараас Enter шууд ажиллана.
function leave(app, st, from) {
  const el = document.createElement('div'); el.className = 'lt-leave'; el.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Гарах">
    <button class="lt-stay" aria-label="Үргэлжлүүлэн тоглох">▶ <small>Тоглох</small></button><p>Том хүнд: товчийг <b>дарж барина уу</b>.</p>
    <button class="lt-hold" data-a="out"><i></i><span>Гарах, өөр хүүхэд нэвтрэх</span></button><button class="lt-hold" data-a="parent"><i></i><span>Эцэг эхийн хэсэг</span></button></div>`;
  app.firstElementChild.append(el);
  const close = () => { el.remove(); from.focus(); }, go = a => { el.remove(); if (a === 'out') st.logout(); else location.hash = '#/parent'; };
  el.onclick = e => { if (e.target === el) close(); };
  el.onkeydown = e => {
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return; const B = [...el.querySelectorAll('button')], i = B.indexOf(document.activeElement); e.preventDefault(); B[(i + (e.shiftKey ? B.length - 1 : 1)) % B.length].focus();
  };
  el.querySelector('.lt-stay').onclick = close; el.querySelector('.lt-stay').focus();
  el.querySelectorAll('.lt-hold').forEach(b => {
    let t = 0; const stop = () => { clearTimeout(t); b.classList.remove('on'); };
    b.onpointerdown = () => { stop(); b.classList.add('on'); t = setTimeout(() => go(b.dataset.a), 1200); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.oncontextmenu = e => e.preventDefault();
    b.onclick = e => { if (e.detail === 0) go(b.dataset.a); };
  });
}
function finish(app, st, d) {
  const got = starsOf(d.items, st), max = d.items.reduce((s, it) => s + (it.pr.stars || 1), 0), next = book.days.filter(x => worldOf(x) === worldOf(d) && x.n > d.n).find(x => !dayDone(x, st));
  app.innerHTML = `<div class="lt"${tint(d)}><div class="lt-top"><a class="lt-ic" href="#/little" aria-label="Бүх тоглоом руу буцах">✕</a><h1></h1>${soundBtn()}</div><main class="lt-fin"><div class="lt-stk">${d.sticker}${leo()}</div><h2>Баяр хүргэе!</h2><p class="lt-got" aria-label="${got} од, ${max}-аас">${'<i>⭐</i>'.repeat(got)}${'<i class="off">⭐</i>'.repeat(Math.max(0, max - got))}</p>
    ${next ? `<a class="lt-go lt-cont" href="#/little/${next.n}" aria-label="Дараагийн тоглоом: ${esc(next.title)}"><b>▶</b> ${next.sticker}</a>` : '<a class="lt-go lt-cont" href="#/little/max" aria-label="Дуусдаггүй сорил"><b>▶</b> 🎢</a>'}<a class="lt-go lt-list" href="#/little" aria-label="Бүх тоглоом руу буцах">🏠</a></main></div>`;
  bindMute(); confetti(app.querySelector('.lt')); snd.win(); window.Praise.done(app.querySelector('.lt'));
}
function confetti(el) {
  if (calm()) return; const c = document.createElement('div'); c.className = 'lt-conf'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 60}ms;background:${Object.values(COL)[i % 4]}"></i>`).join(''); el.append(c); setTimeout(() => c.remove(), 2200);
}
const allowed = (st, id) => !st.may || st.may(id);
// Өдрийн хязгаар дууссан: уншдаггүй хүүхдэд зурагтай дэлгэц
function full(app, st) {
  gen++; hush();
  // Алдсан даалгаврууд: дарахад тэр даалгавар нь шууд нээгдэнэ
  const F = st.canFix ? book.days.flatMap(d => d.items.map((it, k) => [d, k, it])).map(x => [...x, st.canFix(x[2].id, x[2].pr.stars || 1)]).filter(x => x[3]).sort((a, b) => b[3] - a[3]).slice(0, 12) : [];
  app.innerHTML = `<div class="lt"><div class="lt-top"><a class="lt-ic" href="#/little" aria-label="Бүх тоглоом руу буцах">✕</a><h1></h1>${soundBtn()}</div><main class="lt-fin"><div class="lt-stk">🌙${leo()}</div><h2>Өнөөдөр мундаг тоглолоо!</h2>${allowed(st, maxKey()) ? '' : '<p>Шинэ даалгавар маргааш нээгдэнэ.</p>'}${st.fun ? st.fun() : ''}${F.length ? `<p>✏️ Алдаагаа зас:</p><div class="lt-days lt-fix">${F.map(([d, k]) => `<a class="lt-day" href="#/little/${d.n}/${k + 1}" aria-label="Алдаагаа засах: ${esc(d.title)}, ${k + 1}"><span>${d.sticker}</span><small>⭐</small></a>`).join('')}</div>` : ''}<a class="lt-go lt-list" href="#/little" aria-label="Бүх тоглоом руу буцах">🏠</a></main></div>`;
  bindMute(); speak('Өнөөдөр мундаг тоглолоо! Маргааш дахин тоглоорой.');
}
function play(app, st, d, k) {
  if (!allowed(st, d.items[k].id)) return full(app, st);
  const my = ++gen, it = d.items[k], pr = it.pr;
  app.innerHTML = `<div class="lt"${tint(d)}><div class="lt-top"><a class="lt-ic" href="#/little" aria-label="Гарах">✕</a><div class="lt-prog" role="img" aria-label="${k + 1}-р даалгавар, нийт ${d.items.length}">${d.items.map((_, i) => `<i class="${i < k ? 'on' : i === k ? 'cur' : ''}"></i>`).join('')}</div>${soundBtn()}</div>
    <div class="lt-q"><p>${esc(pr.q)}</p><button class="lt-say" id="ltd" aria-label="Жишээ дахин үзэх">👀</button><button class="lt-say" id="lts" aria-label="Даалгаврыг унших"${voice() ? '' : ' hidden'}>🗣️</button></div><main class="lt-task k-${pr.kind}" id="ltt"></main></div>`;
  bindMute(); document.getElementById('lts').onclick = () => speak(pr.q); document.getElementById('ltd').onclick = () => demo(app, st, d, k);
  let over = false, p = { ...(st.get(it.id) || {}) }; const had = !!p.ok;
  if (!p.f) p.f = Date.now();
  const later = (fn, ms) => setTimeout(() => { if (my === gen) fn(); }, ms);
  const root = app.firstElementChild;
  K[pr.kind](document.getElementById('ltt'), pr, {
    later, mix: true,
    bad(i) { snd.no(); if (had && !over && st.mend) st.mend(it.id, pr.stars || 1, false); if (had || over) return; p.w = (p.w || 0) + 1; if (i != null) { p.a = [...(p.a || []), i].slice(-20); p.at = [...(p.at || []), Date.now()].slice(-20); } st.set(it.id, { ...p }); },
    ok() {
      if (over) return; over = true; hush(); snd.good(); confetti(root); root.classList.add('won');
      if (!had) { p.ok = Date.now(); p.e = Math.max(1, (pr.stars || 1) - (p.w || 0)); st.set(it.id, { ...p }); root.insertAdjacentHTML('beforeend', `<div class="lt-plus" role="status" aria-label="${p.e} од">${leo()}${'⭐'.repeat(p.e)}</div>`); }
      else { const g = st.mend ? st.mend(it.id, pr.stars || 1, true) : 0; if (g) root.insertAdjacentHTML('beforeend', `<div class="lt-plus" role="status" aria-label="Алдаагаа засаж ${g} од нэмлээ">${leo()}${'⭐'.repeat(g)}</div>`); }
      const last1 = k + 1 >= d.items.length, said = !last1 && window.Praise.ok({ hard: d.w === 'pro' || pr.stars >= 3, w: p.w && !had, el: root });
      const go = () => { if (my !== gen) return; if (k + 1 < d.items.length) play(app, st, d, k + 1); else { gen++; finish(app, st, d); } };
      root.insertAdjacentHTML('beforeend', '<button class="lt-next" aria-label="Дараагийнх">➜</button>'); root.querySelector('.lt-next').onclick = go;
      later(() => { if (!(st.party && st.party(go))) later(go, said ? 2700 : 1700); }, 900);
    }
  });
  later(() => speak(pr.q), 250); scrollTo(0, 0); window.Praise.warm(d.w === 'pro' || pr.stars >= 3);
}
// Дуусдаггүй сорил: 3 дараалан алдаагүй (хурдан бол 2) → түвшин өснө; 2 дараалан олон алдвал буурна
let run = null;
function playMax(app, st, pr) {
  if (!allowed(st, maxKey())) return full(app, st);
  const my = ++gen, G = window.LittleGen, D = maxDay(st); run = run || { up: 0, down: 0, seen: [] };
  if (!pr) { pr = G.make(D.lv, run.seen); run.seen = [...run.seen, pr.type].slice(-4); }
  const d = { w: 'pro', lv: D.lv < 5 ? 1 : D.lv < 9 ? 2 : 3, sticker: '🎢' };
  const show = () => demo(app, st, { ...d, demo: G.build(pr.type, G.RANGE[pr.type][0]) }, 0, () => playMax(app, st, pr));
  let known = []; try { known = JSON.parse(localStorage.getItem('mt_lx')) || []; } catch (e) {}
  if (!known.includes(pr.type)) { try { localStorage.setItem('mt_lx', JSON.stringify([...known, pr.type])); } catch (e) {} return show(); } // шинэ төрлийг эхлээд үзүүлнэ
  app.innerHTML = `<div class="lt"${tint(d)}><div class="lt-top"><a class="lt-ic" href="#/little" aria-label="Гарах">✕</a><div class="lt-mx" role="img" aria-label="${D.lv}-р түвшин, өнөөдөр ${D.e}/${MAXS} од"><b>⚡${D.lv}</b><span><i style="width:${D.e / MAXS * 100}%"></i></span><b>${D.e >= MAXS ? '🏅' : '⭐' + D.e}</b></div>${soundBtn()}</div>
    <div class="lt-q"><p>${esc(pr.q)}</p><button class="lt-say" id="ltd" aria-label="Жишээ үзэх">👀</button></div><main class="lt-task k-${pr.kind}" id="ltt"></main></div>`;
  bindMute(); document.getElementById('ltd').onclick = show;
  const root = app.firstElementChild, t0 = Date.now(), later = (fn, ms) => setTimeout(() => { if (my === gen) fn(); }, ms); let w = 0, over = false;
  K[pr.kind](document.getElementById('ltt'), pr, {
    later, mix: true, bad() { if (!over) { snd.no(); w++; } },
    ok() {
      if (over) return; over = true; snd.good(); confetti(root); root.classList.add('won');
      const m = maxDay(st), star = m.e < MAXS; let lv = m.lv;
      if (!w) { run.up++; run.down = 0; if (run.up >= 3 || (run.up >= 2 && Date.now() - t0 < 15000)) { lv = Math.min(G.MAX, lv + 1); run.up = 0; } }
      else { run.up = 0; if (w > 1 && ++run.down >= 2) { lv = Math.max(1, lv - 1); run.down = 0; } }
      st.set(maxKey(), { ...m, ok: Date.now(), n: m.n + 1, e: Math.min(MAXS, m.e + 1), lv, best: Math.max(m.best || 1, lv) });
      root.insertAdjacentHTML('beforeend', `<div class="lt-plus" role="status">${leo()}${star ? '⭐' : '👏'}${lv > m.lv ? `<b class="lt-up">⚡${lv}</b>` : ''}</div><button class="lt-next" aria-label="Дараагийнх">➜</button>`);
      const said = window.Praise.ok({ hard: m.n % 2 === 0, w, el: root }), go = () => { if (my === gen) playMax(app, st); };
      root.querySelector('.lt-next').onclick = go; later(() => { if (!(st.party && st.party(go))) later(go, said ? 2700 : 1700); }, 900);
    }
  });
  scrollTo(0, 0); window.Praise.warm(D.n % 2 === 0);
}
// Хөдөлгөөнт жишээ: гар нь зөв хариуг өөрөө дарж үзүүлнэ, үг хэрэггүй.
function demo(app, st, d, k, back) {
  if (!back && !allowed(st, d.items[k].id)) return full(app, st);
  const my = ++gen, pr = d.demo;
  app.innerHTML = `<div class="lt demo"${tint(d)}><div class="lt-top"><a class="lt-ic" href="#/little" aria-label="Гарах">✕</a><h1>${d.sticker} 👀</h1>${soundBtn()}</div><div class="lt-q"><p>${esc(pr.q)}</p></div><main class="lt-task k-${pr.kind}" id="ltt" inert></main><span class="lt-hand" aria-hidden="true">👆</span><button class="lt-next" aria-label="Би өөрөө оролдъё">▶</button></div>`;
  bindMute(); app.querySelector('.lt-next').onclick = back || (() => play(app, st, d, k));
  const el = document.getElementById('ltt'), hand = app.querySelector('.lt-hand'), later = (fn, ms) => setTimeout(() => { if (my === gen) fn(); }, ms);
  const run = () => {
    K[pr.kind](el, pr, { later, bad() {}, ok() { snd.good(); later(run, 3200); } });
    const at = (x, y) => { hand.style.left = x + 'px'; hand.style.top = y + scrollY + 'px'; };
    const over = b => { const r = b.getBoundingClientRect(); at(r.left + r.width / 2, r.top + r.height * .6); };
    const press = () => { hand.classList.remove('tap'); void hand.offsetWidth; hand.classList.add('tap'); };
    const tap = (sel, t) => { later(() => over(el.querySelector(sel)), t); later(() => { press(); el.querySelector(sel).click(); }, t + 850); };
    if (pr.kind === 'maze') {
      const box = el.querySelector('.lt-maze'), cell = c => { const r = box.getBoundingClientRect(); at(r.left + (c % pr.w + .5) * r.width / pr.w, r.top + (Math.floor(c / pr.w) + .6) * r.height / pr.w); };
      cell(0); pr.path.slice(1).forEach((c, i) => later(() => { cell(c); const s = c - pr.path[i]; box.onkeydown({ key: s === 1 ? 'ArrowRight' : s === -1 ? 'ArrowLeft' : s > 0 ? 'ArrowDown' : 'ArrowUp', preventDefault() {} }); }, 1200 + i * 550));
    } else if (pr.kind === 'pairs') pr.cards.map((c, i) => [c, i]).sort((a, b) => pr.cards.indexOf(a[0]) - pr.cards.indexOf(b[0]) || a[1] - b[1]).forEach(([, i], n) => tap(`.lt-card[data-i="${i}"]`, 700 + n * 1300));
    else if (pr.kind === 'fill') pr.seq.forEach((h, i) => tap(`.lt-opt[data-i="${pr.ans[h]}"]`, 1300 + i * 1500));
    else if (pr.kind === 'sum') pr.sol.forEach((c, i) => tap(`.lt-opt[data-i="${c}"]`, 1300 + i * 1500));
    else if (pr.kind === 'hop' || pr.kind === 'trail') pr.path.slice(pr.kind === 'trail' ? 1 : 0).forEach((c, i) => tap(`.lt-opt[data-i="${c}"]`, 1300 + i * 1500));
    else if (pr.kind === 'order') pr.items.forEach((_, i) => tap(`.lt-opt[data-i="${i}"]`, 900 + i * 1500));
    else tap(`.lt-opt[data-i="${pr.answer}"]`, 1500);
  };
  run(); later(() => speak(pr.q), 250); scrollTo(0, 0);
}
window.Little = {
  leo: '', // app.js ирвэсний зургийг өгнө
  cheer(el) { confetti(el); snd.win(); },
  stop() { gen++; hush(); window.Praise.stop(); document.documentElement.classList.remove('lt-on'); },
  async view(app, parts, st) {
    gen++; hush(); document.documentElement.classList.add('lt-on');
    if (!book) { app.innerHTML = '<p class="loading">Ачаалж байна…</p>'; book = await fetch('data/iq5.json').then(r => { if (!r.ok) throw new Error('Дасгал ачаалж чадсангүй'); return r.json(); }); }
    if (parts[0] === 'fix') { run = null; last = 0; return full(app, st); } // алдсан даалгаврууд, зургаар
    if (parts[0] === 'max') { run = null; last = 0; return playMax(app, st); }
    const d = book.days[+parts[0] - 1]; if (!d) return map(app, st);
    last = d.n; lw.set(worldOf(d).id);
    if (d.items[+parts[1] - 1]) return play(app, st, d, +parts[1] - 1);
    const k = d.items.findIndex(it => !(st.get(it.id) || {}).ok); (k < 1 ? demo : play)(app, st, d, k < 0 ? 0 : k);
  }
};
try { speechSynthesis.addEventListener('voiceschanged', () => { const b = document.getElementById('lts'); if (b && voice()) b.hidden = false; }); } catch (e) {}
})();
