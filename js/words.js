/* Хадаас үг: англи үгийг мнемоник аргаар (зураг, хадаас үг, богино түүх) цээжлүүлнэ (css/words.css). Хоёр ном:
   #/words data/words.json (Checkpoint-ийн 430 үг, үг бүр 0,5 од), #/easy data/easy.json (бүх хүнд хялбар 300 үг, нийт 500 од, уралдаантай).
   Хичээл бүр 7–8 үг: эхлээд картууд, дараа нь үг бүрээр хоёр асуулт (англи → монгол, зураг → англи). Хоёуланд нь зөв хариулбал
   үг цээжлэгдэж, од өгнө. Алдвал карт нь дахин гарч, хоёр асуулт нь дарааллын төгсгөлд орно: таагаад од авахгүй, од ч хасагдахгүй.
   Цээжилсэн үг 1, 3, 7, 21 хоногийн дараа «Давтлага»-д гарна (одгүй). Явц: w алдсан тоо, ok, e, r, rv давтсан тоо, rn дараагийн давтлагын цаг.
   window.WordsUI.view(app, parts, store) — store: { load, get, set, may, full, limitNote, now, home, name, sayBtn(text), say(text), voice(), party(), fmt(n), base, icon, title, lead, tip, board?() } */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mix = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const DAY = 864e5, GAPS = [1, 3, 7, 21], ROUND = 12;
const KIND = { s: ['🔨', 'Хадаас үг'], p: ['🧩', 'Үгийг задалбал'], c: ['💡', 'Танил үг'] };
let gen = 0, ST, app, BOOK;
const later = (f, ms) => { const g = gen; setTimeout(() => { if (g === gen) f(); }, ms); };
const P = it => ST.get(it.id) || {};
const all = () => BOOK.days.flatMap(d => d.items);
const known = L => L.filter(it => P(it).ok).length;
const due = () => all().filter(it => { const p = P(it); return p.ok && (p.rv || 0) < GAPS.length && (p.rn || 0) <= ST.now(); }).sort((a, b) => (P(a).rn || 0) - (P(b).rn || 0));

const tile = (h, c) => `<div class="w-pic ${c}">${h.startsWith('<svg') ? h : `<span${h.replace(/<[^>]+>/g, '').length > 12 ? ' class="long"' : ''}>${h}</span>`}</div>`;
const pegBox = pr => { const [i, t] = KIND[pr.kind]; return `<p class="w-peg"><small>${i} ${t}</small><b>${esc(pr.peg)}</b></p>`; };
const card = pr => `<div class="w-pics">${tile(pr.a, 'peg')}<i aria-hidden="true">🔨</i>${tile(pr.b, 'mean')}</div>
  <h2 class="w-word" lang="en">${esc(pr.w)} ${ST.sayBtn(pr.w)}</h2><p class="w-mn">${esc(pr.mn)}</p>${pegBox(pr)}<p class="w-story">${pr.story}</p>
  <p class="w-ex">${ST.sayBtn(pr.say)}<span><b lang="en">${esc(pr.ex)}</b><br>${esc(pr.exm)}</span></p>`;
const frame = (top, body) => { app.innerHTML = `<main class="wd"><div class="w-top"><a href="${ST.base}" aria-label="Бүх хичээл рүү буцах">✕</a>${top}</div>${body}</main>`; scrollTo(0, 0); };
const bar = (n, max) => `<div class="w-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}"><i style="width:${max ? n / max * 100 : 0}%"></i></div>`;

function map() {
  const L = all(), n = known(L), D = due().length, next = BOOK.days.find(d => known(d.items) < d.items.length);
  app.innerHTML = `<main class="wd"><section class="w-hero"><div class="w-top"><a href="${ST.home}" aria-label="Буцах">‹</a><h1>${ST.icon} ${esc(ST.title)}</h1></div>
      <p>${ST.lead}</p><div class="w-total"><b>${n}</b><span>/ ${L.length} үг · ${ST.fmt(L.reduce((s, it) => s + (P(it).ok ? P(it).e || 0 : 0), 0))} ⭐</span></div>${bar(n, L.length)}
      <div class="w-acts">${next ? `<a class="w-go" href="${ST.base}/${next.n}">▶ ${n ? 'Үргэлжлүүлэх' : 'Эхлэх'}: ${esc(next.title)}</a>` : ''}${D ? `<a class="w-go alt" href="${ST.base}/review">🔁 Давтлага: ${D} үг</a>` : ''}</div></section>
    ${ST.board ? '<section class="w-race" aria-label="Уралдаан"></section>' : ''}
    <details class="w-how"><summary>Яаж цээжлэх вэ?</summary><ol><li><b>Хадаас үг.</b> Англи үгтэй адилхан сонсогддог, эсвэл чиний мэддэг үг. ${ST.tip[0]}</li><li><b>Зураг.</b> Хадаас үгээ утгатай нь нэг инээдтэй зурагт холбо: ${ST.tip[1]}</li><li><b>Төсөөл.</b> Нүдээ аниад тэр зургаа 3 секунд хар, үгээ чангаар хэл.</li><li><b>Давт.</b> 1, 3, 7, 21 хоногийн дараа «Давтлага» гарч ирнэ. Од өгөхгүй ч үгийг удаан тогтооно.</li></ol><p>🔨 дуудлага нь төстэй үг, 🧩 үгийн бүрдэл хэсэг, 💡 чиний аль хэдийн мэддэг үг.</p><p>Хоёр асуултад хоёуланд нь зөв хариулбал үг цээжлэгдэнэ. Алдвал од хасагдахгүй, тэр үг дахин гарна.${ST.limitNote ? ' ' + ST.limitNote() : ''}</p></details>
    ${BOOK.secs.map(s => { const days = BOOK.days.filter(d => d.sec === s.id), W = days.flatMap(d => d.items); return `<section class="w-sec" style="--c:${s.color}"><h2>${s.icon} ${esc(s.name)} <small>${known(W)} / ${W.length}</small></h2><div class="w-grid">${days.map((d, i) => { const k = known(d.items), t = d.items.length; return `<a href="${ST.base}/${d.n}" class="${k === t ? 'done' : ''}" aria-label="${esc(d.title)}, ${k} / ${t} үг"><b>${k === t ? '✓' : i + 1}</b><small>${k} / ${t}</small><span lang="en">${esc(d.items.slice(0, 2).map(x => x.pr.w).join(', '))}…</span></a>`; }).join('')}</div></section>`; }).join('')}</main>`;
  if (ST.board) race(n, L.length);
}

// Уралдаан: өөрийнхийгөө шууд, бусдыг серверээс ирэхэд нь зурна. Холбоогүй бол зөвхөн өөрийнх нь харагдана.
function race(n, max) {
  const el = app.querySelector('.w-race'), g = gen, mine = ST.name ? [{ name: ST.name, n, me: true }] : [];
  const draw = L => { el.hidden = !L.length; el.innerHTML = `<h2>🏁 Уралдаан</h2><ol>${L.map(x => `<li class="${x.me ? 'me' : ''}"><b>${L.filter(y => y.n > x.n).length + 1}</b><span class="nm">${esc(x.name)}${x.me ? ' (чи)' : ''}</span><span class="tr"><i style="width:${Math.min(100, x.n / max * 100)}%"></i></span><small>${x.n} / ${max}</small></li>`).join('')}</ol>`; };
  draw(mine);
  Promise.resolve(ST.board()).then(L => { if (g === gen && Array.isArray(L)) draw([...mine, ...L.filter(x => !x.me).map(x => ({ name: x.name, n: Math.min(max, +x.n || 0) }))].sort((a, b) => b.n - a.n)); }).catch(() => {});
}

// items: асуух үгс, mode: learn (одтой), again (цээжилсэн хичээлийг дахин, одгүй), review (давтлага)
function lesson(d) {
  const left = d.items.filter(it => !P(it).ok), mode = left.length ? 'learn' : 'again', L = left.length ? left : d.items;
  if (mode === 'learn' && !L.some(it => ST.may(it.id))) return void (app.innerHTML = ST.full(ST.base));
  let i = 0;
  const show = () => {
    const pr = L[i].pr;
    frame(`${bar(i + 1, L.length)}<b>${i + 1} / ${L.length}</b>`, `<section class="w-card" style="--c:${d.color}">${card(pr)}</section>
      ${i ? '' : '<p class="w-tip">👀 Нүдээ аниад энэ зургийг 3 секунд төсөөл. Дараа нь үгийг чангаар хэл.</p>'}
      <div class="w-nav">${i ? '<button data-a="p" aria-label="Өмнөх үг">‹</button>' : ''}<button class="pri" data-a="n">${i < L.length - 1 ? 'Тогтоолоо, цааш ▶' : '🎯 Шалгаж үзье'}</button></div>`);
    app.querySelector('.w-nav').onclick = e => { const a = e.target.closest('button')?.dataset.a; if (!a) return; gen++; if (a === 'p') i--; else if (++i >= L.length) return quiz(L, mode, d); show(); };
    app.querySelector('.pri').focus({ preventScroll: true }); later(() => ST.say(pr.w), 350);
  };
  show();
}

function quiz(L, mode, d) {
  const kinds = mode === 'review' ? ['A', 'B', ...(ST.voice() ? ['L'] : [])] : null, before = L.filter(it => P(it).ok);
  let Q = kinds ? L.map(it => ({ it, t: kinds[Math.floor(Math.random() * kinds.length)] })) : [...mix(L).map(it => ({ it, t: 'A' })), ...mix(L).map(it => ({ it, t: 'B' }))];
  const slip = new Set(), done = new Set();
  const ask = () => {
    if (!Q.length) return finish();
    const { it, t } = Q[0], pr = it.pr, toEn = t === 'B', good = toEn ? pr.w : pr.mn, opts = mix(toEn ? [pr.w, ...pr.alt] : pr.choices);
    if (mode === 'learn' && !ST.may(it.id)) return void (app.innerHTML = ST.full(ST.base));
    const head = t === 'A' ? `<h2 class="w-word" lang="en">${esc(pr.w)} ${ST.sayBtn(pr.w)}</h2><p>Энэ ямар утгатай вэ?</p>` : toEn ? `${tile(pr.b, 'mean')}<p class="w-mn">${esc(pr.mn)}</p><p>Англиар юу гэдэг вэ?</p>` : `<div class="w-ear">${ST.sayBtn(pr.w)}</div><p>Сонсоод утгыг нь ол.</p>`;
    frame(`${bar(done.size, L.length)}<b>${done.size} / ${L.length}</b>`, `<section class="w-card w-q"${d ? ` style="--c:${d.color}"` : ''}>${head}<div class="w-help"><button data-h="1">🔨 Хадаасыг нь санацгаая</button></div>
      <div class="w-opts" role="group" aria-label="Хариултын сонголт">${opts.map((o, i) => `<button data-i="${i}"${toEn ? ' lang="en"' : ''}>${esc(o)}</button>`).join('')}</div><div class="w-msg" role="status"></div></section>`);
    let shut = false; const box = app.querySelector('.w-card'), msg = app.querySelector('.w-msg');
    // Сануулга: зөвхөн хадаас, утга ба англи үгийг нь хэлэхгүй. Од хасахгүй.
    box.querySelector('[data-h]').onclick = e => { e.target.parentNode.innerHTML = `${tile(pr.a, 'peg')}${toEn && pr.kind !== 's' ? '' : pegBox(pr)}`; };
    box.querySelector('.w-opts').onclick = e => {
      const b = e.target.closest('button'); if (!b || shut) return; shut = true;
      const ok = opts[+b.dataset.i] === good; box.querySelectorAll('.w-opts button').forEach((x, i) => { x.disabled = true; if (opts[i] === good) x.classList.add('ok'); }); if (!ok) b.classList.add('no');
      ok ? right(it, msg) : wrong(it, pr, msg);
    };
    if (!toEn) later(() => ST.say(pr.w), 300);
  };
  const right = (it, msg) => {
    Q.shift(); let plus = 0;
    if (!Q.some(q => q.it === it)) {
      done.add(it); const p = { ...P(it) };
      if (mode === 'learn' && !p.ok) { p.ok = ST.now(); p.e = plus = it.pr.stars; if (p.w) p.r = p.ok; p.rv = 0; p.rn = p.ok + GAPS[0] * DAY; ST.set(it.id, p); }
      else if (mode === 'review') { p.rv = slip.has(it) ? 0 : (p.rv || 0) + 1; p.rn = ST.now() + GAPS[Math.min(p.rv, GAPS.length - 1)] * DAY; ST.set(it.id, p); }
    }
    msg.innerHTML = plus ? `<b class="yes">✓ Цээжиллээ! +${ST.fmt(plus)} ⭐</b>` : '<b class="yes">✓ Зөв!</b>'; ST.say(it.pr.w); later(ask, plus ? 1300 : 1000);
  };
  const wrong = (it, pr, msg) => {
    const p = { ...P(it) }; slip.add(it);
    if (mode === 'learn') { p.w = (p.w || 0) + 1; ST.set(it.id, p); }
    Q = Q.filter(q => q.it !== it); Q.push(...(kinds ? [{ it, t: 'A' }] : [{ it, t: 'A' }, { it, t: 'B' }]));
    msg.innerHTML = `<b class="oops">Дахиад нэг хараарай, удахгүй ахин асууна.</b><div class="w-again">${card(pr)}</div><div class="w-nav"><button class="pri">Тогтоолоо, цааш ▶</button></div>`;
    const b = msg.querySelector('.pri'); b.onclick = () => { gen++; ask(); }; msg.scrollIntoView({ block: 'start', behavior: 'smooth' }); b.focus({ preventScroll: true }); later(() => ST.say(pr.w), 300);
  };
  const finish = () => {
    const got = L.filter(it => P(it).ok && !before.includes(it)).length, stars = L.reduce((s, it) => s + (before.includes(it) ? 0 : P(it).e || 0), 0), next = d && BOOK.days.slice(d.n).concat(BOOK.days).find(x => known(x.items) < x.items.length), D = due().length;
    frame('<h1>🎉 Мундаг!</h1>', `<section class="w-card w-end"><p class="w-big">${mode === 'learn' ? `+${ST.fmt(stars)} ⭐` : `${L.length} үг ✓`}</p><p>${mode === 'learn' ? `${got} шинэ үг цээжиллээ. Маргааш давтлагад гарч ирнэ.` : mode === 'review' ? (slip.size ? `${L.length - slip.size} үгийг шууд саналаа. Бусад нь маргааш дахин гарна.` : 'Бүгдийг нь шууд саналаа!') : 'Энэ хичээлийн үгсийг дахин давтлаа.'}</p>
      <ul>${L.map(it => `<li>${slip.has(it) ? '🔁' : '⭐'} <b lang="en">${esc(it.pr.w)}</b> ${esc(it.pr.mn)} ${ST.sayBtn(it.pr.w)}</li>`).join('')}</ul>
      <div class="w-nav">${mode === 'review' && D ? `<button class="pri" data-go="review">🔁 Дахиад ${D} үг давтах</button>` : next ? `<button class="pri" data-go="${next.n}">Дараагийн хичээл ▶</button>` : ''}<button data-go="">Бүх хичээл</button></div></section>`);
    app.querySelector('.w-nav').onclick = e => { const g = e.target.closest('button')?.dataset.go; if (g == null) return; const h = ST.base + (g && '/' + g); if (location.hash === h) start([g]); else location.hash = h; };
    if (got) ST.party();
  };
  ask();
}

function start(parts) {
  gen++;
  if (parts[0] === 'review') { const L = due().slice(0, ROUND); if (L.length) return quiz(L, 'review'); location.replace(ST.base); return; }
  const d = BOOK.days.find(x => x.n === +parts[0]); d ? lesson(d) : map();
}
window.WordsUI = {
  async view(el, parts, store) { const g = ++gen; BOOK = await store.load(); if (g !== gen) return; app = el; ST = store; start(parts); },
  stop() { gen++; }
};
})();
