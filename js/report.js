/* Долоо хоногийн тайлан: нэг хүүхэд, нэг хуудас. app.js анх нээхэд л ачаална.
   items: [{bm, d, it, p}] (дэвтэр, сэдэв, бодлого, явц), max: дуусдаггүй сорилын өдрийн бичлэгүүд. */
(() => {
'use strict';
const DAY = 864e5, WD = ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = s => String(s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const sum = (L, f) => L.reduce((a, x) => a + f(x), 0);
// Улаанбаатарын өдөр, Даваагаас эхэлсэн долоо хоног
const ubDay = t => Math.floor((t + 8 * 36e5) / DAY);
const weekOf = t => Math.floor((ubDay(t) + 3) / 7);
const dm = day => { const d = new Date(day * DAY); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const range = w => `${dm(w * 7 - 3)} – ${dm(w * 7 + 3)}`;
const cut = (s, n) => s.length > n ? s.slice(0, s.lastIndexOf(' ', n)) + '…' : s;

// Алдааны ангилал: дэвтрээр, эс бөгөөс сэдвийн нэрээр. Танихгүй сэдэв өөрийн нэрээр гарна.
const BOOK_CAT = { chess: '♞ Шатар', talk100: '💬 Англи хэл', easy300: '🔤 Англи үг', eq4: '🟰 Тэгшитгэл', quest4: '🧩 Оньсого', phys7: '⚙️ Физик', wb4: '📐 Дүрс, геометр' };
const CATS = [[/^Давтлага/, '🔁 Холимог давтлага'], [/Хуваагд|үлдэгдэл|ХИЕХ/i, '➗ Хуваагдал, үлдэгдэл'], [/Бутархай|^Дундаж$/, '🍕 Бутархай, дундаж'], [/^Хөдөлгөөн|Хамтын ажил|Текст бодлого/, '🚗 Хөдөлгөөн, ажил'],
  [/үнийн бодлого|Тахиа|Насны|Завсрын|Илүүдэл/, '📖 Үгтэй бодлого'], [/Периметр|Шоо|Орон зайн|гурвалжин|Өнцөг/, '📐 Дүрс, геометр'], [/^Жагсааж|^Тоолох арга/, '🔢 Тоолох арга'],
  [/Зүй тогтол|Цаг, календарь/, '📅 Дараалал, цаг'], [/^Логик|^Тэгш|Давхцал|Дирихле|Утга зүй|стратеги/, '💡 Логик'], [/тооцоолол|Цифр|ребус|Урвуугаар|томьёо|бага утга/, '🧮 Тоо, тооцоолол']];
const catOf = x => BOOK_CAT[x.bm.id] || (/^iq\d/.test(x.bm.id) ? '🧠 IQ' : (CATS.find(([re]) => re.test(strip(x.d.title))) || [0, strip(x.d.title)])[1]);
const FIX_DAY = ubDay(Date.UTC(2026, 11, 22)); // алдаагаа засах боломж нээгдсэн өдөр

// Алдаа = буруу хариулсан бодлого. Хэдэн ч удаа алдсан нэг бодлого нэг л алдаа; давтан алдсан эсэхийг нь тусад нь тоолно.
const isWrong = p => !!(p && (p.w || p.self === 0)), again = x => (x.p.w || 0) > 1;

function analyze(items, max, w, R) {
  const L = items.filter(x => R.began(x.p)).map(x => ({ ...x, at: R.startOf(x.p), slip: R.slipped(x.p) || !x.p.ok }));
  const M = max.filter(R.began).map(p => ({ p, at: R.startOf(p), n: +p.n || 0 }));
  const inW = (t, k) => !!t && weekOf(t) === k;
  const stat = k => {
    const T = L.filter(x => inW(x.at, k)), S = M.filter(x => inW(x.at, k));
    const days = Array(7).fill(0); T.forEach(x => days[ubDay(x.at) + 3 - k * 7]++); S.forEach(x => days[ubDay(x.at) + 3 - k * 7] += x.n);
    return { T, n: T.length, soril: sum(S, x => x.n), clean: T.filter(x => !x.slip).length, days, active: days.filter(Boolean).length,
      stars: sum(L.filter(x => inW(x.p.ok, k)), x => R.earned(x.p)) + sum(S, x => R.earned(x.p)) + sum(R.tests.filter(r => inW(r.ok, k)), R.earned), fixed: L.filter(x => inW(x.p.r, k)).length, miss: T.filter(x => isWrong(x.p)), aid: T.filter(x => !isWrong(x.p) && R.slipped(x.p)).length };
  };
  const cur = stat(w), prev = stat(w - 1);
  // Ижил нэртэй сэдвийг (жишээ нь Аялал 1, 2, 3) нэг бүлгээр тооцно
  const G = new Map();
  L.forEach(x => { const key = (x.bm.group || x.bm.id) + '|' + strip(x.d.title); if (!G.has(key)) G.set(key, { title: strip(x.d.title), bm: x.bm, d: x.d, L: [] }); G.get(key).L.push(x); });
  const topics = [...G.values()].map(g => {
    const now = g.L.filter(x => inW(x.at, w)), old = g.L.filter(x => weekOf(x.at) < w), bad = now.filter(x => x.slip && !x.p.r);
    return { ...g, now, old, n: now.length, clean: now.filter(x => !x.slip).length, oldClean: old.filter(x => !x.slip).length, bad,
      fixed: g.L.filter(x => inW(x.p.r, w)).length };
  });
  const rate = t => pct(t.clean, t.n), oldRate = t => pct(t.oldClean, t.old.length);
  const up = topics.filter(t => t.n >= 3 && t.old.length >= 3 && rate(t) >= 60 && rate(t) - oldRate(t) >= 15).sort((a, b) => (rate(b) - oldRate(b)) - (rate(a) - oldRate(a)));
  const help = topics.filter(t => t.n >= 3 && t.bad.length >= 2 && t.bad.length / t.n >= .4 && !up.includes(t)).sort((a, b) => b.bad.length * b.bad.length / b.n - a.bad.length * a.bad.length / a.n).slice(0, 3);
  const good = topics.filter(t => t.n >= 4 && rate(t) >= 80 && !up.includes(t)).sort((a, b) => b.clean - a.clean);
  const fixed = topics.filter(t => t.fixed).sort((a, b) => b.fixed - a.fixed);
  const books = [...new Set(cur.T.map(x => x.bm))].map(bm => { const T = cur.T.filter(x => x.bm === bm); return { bm, n: T.length, clean: T.filter(x => !x.slip).length }; }).sort((a, b) => b.n - a.n);
  const C = new Map(); cur.T.forEach(x => { const k = catOf(x), c = C.get(k) || { name: k, all: 0, n: 0, multi: 0, fixed: 0 }; c.all++; if (isWrong(x.p)) { c.n++; if (again(x)) c.multi++; if (x.p.r) c.fixed++; } C.set(k, c); });
  const cats = [...C.values()].filter(c => c.n).sort((a, b) => b.n - a.n || b.fixed - a.fixed), oldFixed = L.filter(x => isWrong(x.p) && inW(x.p.r, w) && weekOf(x.at) < w).length;
  // «Гацлаа» товч: нээсэн тоо, бодлого, сэдэв. Зөвхөн заавар үзээд бодож эхлээгүй бодлого ч орно.
  const K = items.map(x => ({ x, n: (x.p.gk || []).filter(t => inW(t, w)).length })).filter(k => k.n), kt = new Map(); K.forEach(({ x }) => { const t = strip(x.d.title); kt.set(t, (kt.get(t) || 0) + 1); });
  const stuck = { times: sum(K, k => k.n), n: K.length, ok: K.filter(k => k.x.p.ok).length, topics: [...kt].sort((a, b) => b[1] - a[1]) };
  const first = Math.min(...L.map(x => x.at), ...M.map(x => x.at), ...R.tests.map(r => r.ok));
  return { w, cur, prev, up, help, good, fixed, books, topics, cats, oldFixed, stuck, rate, oldRate, open: L.filter(x => R.needFix(x.p) && weekOf(x.at) <= w).length, first: isFinite(first) ? weekOf(first) : null };
}

function advice(a, R, over) {
  const out = [], c = a.cur;
  if (a.help[0]) out.push(`«${a.help[0].title}» сэдвийн алдсан бодлогуудыг өдөрт 10–15 минут хамт үзээрэй. Хариуг нь хэлж өгөхийн оронд «Чи яаж бодсон бэ?» гэж асуугаарай.`);
  if (a.open) out.push(`Засаагүй ${a.open} алдаа байна. Хүүхэд нүүр хуудасныхаа «📝 Өнөөдрийн алдсан бүх бодлогууд» хэсгээс дахин бодож, од нэмж болно.`);
  const seen = c.T.filter(x => x.p.v && x.p.self == null).length;
  if (c.n >= 5 && seen / c.n >= .3) out.push('Бодолтыг олон удаа харсан байна. Эхлээд 5 минут өөрөөр нь бодуулаад, дараа нь бодолтыг нээлгээрэй.');
  if (over && c.active < 3) out.push(`Энэ долоо хоногт ${c.active} өдөр бодсон байна. Нэг дор олон биш, өдөр бүр 15–20 минут бодвол илүү үр дүнтэй.`);
  if (!out.length) out.push('Одоогийн хэмнэлээрээ үргэлжлүүлээрэй. Хүссэн бол арай өндөр одтой бодлого сонгуулж үзээрэй.');
  return out.slice(0, 3);
}

// Тусламж хүссэнийг алдаа биш, сайн зуршил гэж харуулна
const stuckHtml = s => s.n ? `<section class="wk-gz"><h2>🆘 «Гацлаа» товч</h2><p><b>${s.times}</b> удаа дарж, <b>${s.n}</b> бодлогын төстэй зааврыг үзсэн. Үүнээс <b>${s.ok}</b>-ийг нь бодож дууссан.</p><p>Тусламж хүссэн сэдэв: ${s.topics.slice(0, 5).map(([t, n]) => `${esc(t)} (${n})`).join(', ')}${s.topics.length > 5 ? ` болон өөр ${s.topics.length - 5}` : ''}.</p></section>` : '';

// Өдрийн шалгалт: оноо, хүүхдийн бичсэн бодолт
function testsHtml(R, w) {
  const L = R.tests.filter(r => weekOf(r.ok) === w); if (!L.length) return '';
  const A = L.filter(r => !r.ta), B = L.filter(r => r.ta), avg = X => X.length ? Math.round(sum(X, r => r.sc) / X.length) : null, a = avg(A), b = avg(B);
  return `<section class="wk-dt"><h2>🎯 Өдрийн шалгалт</h2><p>${[a != null ? `📘 Заавартай: <b>${A.length}</b> шалгалт, дунджаар <b>${a}</b> / 100` : '', b != null ? `✍️ Зааваргүй: <b>${B.length}</b> шалгалт, дунджаар <b>${b}</b> / 100` : ''].filter(Boolean).join('<br>')}</p>
    ${a != null && b != null ? `<p class="tip">💡 ${a - b >= 20 ? 'Заавраар сайн бодож байгаа ч өөрөө бодоход хэцүү байна. Алдсан бодлогыг нь хамт дахин бодоорой.' : b >= 70 ? 'Зааваргүй ч сайн бодож байна: аргыг нь ойлгосон.' : 'Хоёуланд нь хэцүү байна. Заавартай бодлогынх нь тайлбарыг хамт уншаарай.'}</p>` : ''}
    <p class="hint">Өдрийг нь дарж бичсэнийг нь хараарай.</p>
    ${L.map(r => `<details><summary><b>${WD[ubDay(r.ok) + 3 - w * 7]}, ${dm(ubDay(r.ok))}</b><span>${r.ta ? '✍️ Зааваргүй' : '📘 Заавартай'}</span><span>${r.tg ? r.tg + '-р анги, ' : ''}${r.sc} / 100 оноо</span>${r.tl ? `<span>⏱ ${Math.min(r.tl, Math.max(1, Math.round((r.ok - r.ts) / 6e4)))} / ${r.tl} минут${r.to ? ', цаг дууссан' : ''}</span>` : ''}</summary>${R.testHtml(r)}</details>`).join('')}</section>`;
}

function mistakes(a, hasP) {
  const c = a.cur, M = c.miss, n = M.length; if (!c.n) return '';
  const done = M.filter(x => x.p.r).length, multi = M.filter(again), hard = multi.slice().sort((x, y) => y.p.w - x.p.w).slice(0, 3);
  const top = a.cats.length > 6 ? a.cats.slice(0, 5) : a.cats, rest = a.cats.slice(top.length), S = f => sum(rest, x => x[f]);
  const row = (c, k) => `<tr><td><button class="wk-c" data-cat="${k}">${esc(c.name)}</button></td><td>${c.n} / ${c.all}</td><td>${c.n - c.multi}</td><td>${c.multi}</td><td>${c.fixed} (${pct(c.fixed, c.n)}%)</td></tr>`;
  const extra = `${c.aid ? `<p>Мөн ${c.aid} бодлогыг алдаагүй ч сэжүүр эсвэл бодолт харж бодсон.</p>` : ''}${a.oldFixed ? `<p>Өмнөх долоо хоногуудын ${a.oldFixed} алдаагаа зассан.</p>` : ''}`;
  if (!n) return `<section class="wk-ms"><h2>✏️ Алдаа, засвар</h2><p>🌟 Энэ долоо хоногт нэг ч буруу хариулаагүй.</p>${extra}</section>`;
  return `<section class="wk-ms"><h2>✏️ Алдаа, засвар</h2><div><div><p class="big"><b>${pct(n, c.n)}%</b> алдсан: ${c.n} бодлогоос <b>${n}</b></p><p class="big">Зассан: <b>${done}</b> (${pct(done, n)}%)</p>
    <ul class="wk-sp"><li><b>${n - multi.length}</b> нэг удаа алдсан</li><li><b>${multi.length}</b> давтан алдсан</li></ul>
    <p class="hint">Нэг бодлогыг олон удаа алдсан ч нэг алдаагаар тооцов.${hasP ? ` Өмнөх 7 хоногт ${pct(a.prev.miss.length, a.prev.n)}% алдсан.` : ''}</p>${extra}${a.w <= weekOf(FIX_DAY * DAY) ? '<p class="tip">💡 Алдаагаа засах боломж 12/22-нд шинээр нээгдсэн тул зассан хувь одоохондоо бага байх нь хэвийн.</p>' : ''}</div>
    <div><table class="wk-bk"><thead><tr><th>Сэдэв</th><th>Алдсан</th><th>1 удаа</th><th>Давтан</th><th>Зассан</th></tr></thead><tbody>${top.map(c => row(c, a.cats.indexOf(c))).join('')}${rest.length ? row({ name: 'Бусад', n: S('n'), all: S('all'), multi: S('multi'), fixed: S('fixed') }, 'rest') : ''}</tbody></table>
    ${hard.length ? `<h3>Хамгийн олон алдсан бодлого</h3><ol class="wk-hd">${hard.map(x => `<li><b>${x.p.w} удаа</b> · ${esc(strip(x.d.title))}, №${x.k + 1}${x.it.pr.q ? `: ${esc(cut(strip(x.it.pr.q), 70))}` : ''}${x.p.r ? ' ✓ зассан' : ''}</li>`).join('')}</ol>` : ''}</div></div>
    <button class="btn wk-all np" data-cat="">📋 Алдсан ${n} бодлогыг харах</button></section>`;
}

// Алдсан бодлогуудын жагсаалт: тайлангийн доор тусдаа нээгдэнэ, хэвлэгдэхгүй. Засаагүй нь эхэндээ.
function listHtml(a, cat, max, R) {
  const top = a.cats.length > 6 ? a.cats.slice(0, 5) : a.cats, names = cat === '' || cat === 'multi' ? null : cat === 'rest' ? a.cats.slice(top.length).map(c => c.name) : [a.cats[cat].name];
  const L = a.cur.miss.filter(x => cat === 'multi' ? again(x) : !names || names.includes(catOf(x))).sort((x, y) => cat === 'multi' ? y.p.w - x.p.w : !!x.p.r - !!y.p.r || y.at - x.at);
  const nm = a.cur.miss.filter(again).length;
  const chip = (k, t, n) => `<button class="btn sm${String(k) === String(cat) ? ' pri' : ''}" data-cat="${k}">${esc(t)} (${n})</button>`;
  return `<section class="panel wk-list np"><div class="wk-lh"><h2 tabindex="-1">📋 Алдсан бодлогууд</h2><button class="btn sm" data-close>Хаах</button></div>
    <p class="hint">Зөв хариу, бодолт харагдана. Хүүхэд дахин бодохоосоо өмнө эндээс харвал засвар нь үр дүнгүй болно.</p>
    <div class="wk-chips">${chip('', 'Бүгд', a.cur.miss.length)}${nm ? chip('multi', 'Давтан алдсан', nm) : ''}${a.cats.map((c, i) => chip(i, c.name, c.n)).join('')}</div>
    ${L.slice(0, max).map(x => `<article class="wk-p"><div class="ih"><span class="badge ${x.p.r ? 'fixed' : 'trying'}">${x.p.r ? '✓ Зассан' : x.p.ok ? 'Засаагүй' : 'Дуусаагүй'}</span><b>${esc(strip(x.d.title))}</b><span class="hint">${esc(x.bm.title)} · №${x.k + 1} · ${R.fmtTime(x.at)}</span></div>
      <p class="hint">${[x.p.w ? `${x.p.w} удаа буруу хариулсан` : '', x.p.self === 0 ? 'өөрөө буруу гэж тэмдэглэсэн' : '', x.p.h ? 'сэжүүр авсан' : '', x.p.gk ? `«Гацлаа» ${x.p.gk.length} удаа дарсан` : '', x.p.v && x.p.self == null ? 'бодолт харсан' : '', x.p.r ? `${R.fmtTime(x.p.r)}-д зассан` : ''].filter(Boolean).join(', ')}</p>${R.problem(x)}</article>`).join('')}
    ${L.length > max ? `<button class="btn" data-more>Дараагийн ${Math.min(20, L.length - max)}-г харах (нийт ${L.length})</button>` : ''}</section>`;
}

function html(kid, items, max, w, R) {
  const cw = weekOf(R.now()), a = analyze(items, max, w, R), c = a.cur, p = a.prev, total = c.n + c.soril, over = w < cw;
  const nav = `<div class="wk-nav"><button class="btn sm" data-wk="${w - 1}" aria-label="Өмнөх долоо хоног" ${a.first != null && w > a.first ? '' : 'disabled'}>‹</button><b>${range(w)}</b><button class="btn sm" data-wk="${w + 1}" aria-label="Дараагийн долоо хоног" ${over ? '' : 'disabled'}>›</button></div>`;
  const head = `<div class="wk-head"><div><small>Долоо хоногийн тайлан${over ? '' : ' · үргэлжилж байна'}</small><h1>${esc(kid)}</h1></div>${nav}</div>`;
  const tests = testsHtml(R, w);
  if (!total && !c.fixed && !a.stuck.n && !tests) return `<article class="wk">${head}<p class="wk-none">Энэ долоо хоногт бодлого бодоогүй байна.${a.first != null && w > a.first ? ' Өмнөх долоо хоногийг ‹ товчоор үзнэ үү.' : ''}</p></article>`;
  const was = (v, has) => has ? `<small>өмнөх 7 хоногт ${v}</small>` : '';
  const hasP = p.n + p.soril > 0;
  const tile = (v, t, s) => `<div class="wk-tile"><b>${v}</b><span>${t}</span>${s}</div>`;
  const tiles = `<div class="wk-tiles">${tile(total, 'бодлого оролдсон', was(p.n + p.soril, hasP))}${c.n ? tile(pct(c.clean, c.n) + '%', 'нэг дор, тусламжгүй зөв', was(pct(p.clean, p.n) + '%', p.n > 0)) : ''}${tile('+' + R.fmtT(c.stars) + ' ★', 'цуглуулсан од', was('+' + R.fmtT(p.stars), hasP))}${tile(c.fixed, 'алдаагаа зассан', was(p.fixed, hasP))}</div>`;
  const top = Math.max(1, ...c.days), today = ubDay(R.now()) + 3 - w * 7;
  const chart = `<section><h2>Өдөр бүр оролдсон бодлого</h2><ol class="wk-days">${c.days.map((n, i) => `<li${n ? '' : ' class="z"'} title="${WD[i]}, ${dm(w * 7 - 3 + i)}: ${n} бодлого"><span class="v">${!over && i > today ? '' : n}</span><i style="height:${n ? Math.max(4, n / top * 72) : 2}px"></i><span class="d">${WD[i]}</span></li>`).join('')}</ol></section>`;
  const name = t => `<b>${esc(t.title)}</b> <span class="bk">${esc(t.bm.icon || '')} ${esc(t.bm.title)}</span>`;
  const plus = [
    ...a.up.slice(0, 3).map(t => ['Ахисан', name(t), `Нэг дор зөв: өмнө нь ${a.oldRate(t)}% (${t.oldClean} / ${t.old.length}), одоо ${a.rate(t)}% (${t.clean} / ${t.n}).`]),
    ...a.fixed.filter(t => !a.up.includes(t)).slice(0, 2).map(t => ['Зассан', name(t), `${t.fixed} алдаагаа дахин бодож зөв болгосон.`]),
    ...a.good.filter(t => !t.fixed).map(t => ['Сайн', name(t), `${t.n} бодлогын ${t.clean} нь нэг дор зөв.`])].slice(0, 4);
  const minus = a.help.map(t => {
    const see = t.bad.filter(x => x.p.v && x.p.self == null).length, un = t.bad.filter(x => !x.p.ok).length, tip = cut(strip(t.d.idea || t.d.tip || ''), 170);
    return [name(t), `${t.n} бодлого оролдсон: ${t.bad.length} нь алдаатай эсвэл тусламжтай${see ? `, ${see} удаа бодолт харсан` : ''}${un ? `, ${un} нь дуусаагүй` : ''}.`, tip];
  });
  const few = c.n < 3 ? 'Дүгнэлт хийхэд бодсон бодлого хараахан цөөн байна.' : '';
  const books = a.books.slice(0, 5);
  return `<article class="wk">${head}${tiles}
    <div class="wk-2"><section class="up"><h2>🌱 Юунд ахисан, сайн байна</h2>${plus.length ? `<ul>${plus.map(x => `<li><em>${x[0]}</em>${x[1]}<p>${x[2]}</p></li>`).join('')}</ul>` : `<p>${few || 'Энэ долоо хоногт онцгойрон ахисан сэдэв алга.'}</p>`}${w === a.first ? '<p class="hint">Анхны долоо хоног тул ахицыг дараагийн долоо хоногоос харьцуулна.</p>' : ''}</section>
    <section class="hlp"><h2>🤝 Юун дээр тусламж хэрэгтэй</h2>${minus.length ? `<ul>${minus.map(x => `<li>${x[0]}<p>${x[1]}</p>${x[2] ? `<p class="tip">💡 ${esc(x[2])}</p>` : ''}</li>`).join('')}</ul>` : `<p>${few || 'Тусгайлан анхаарах сэдэв алга.'}</p>`}</section></div>
    ${tests}${mistakes(a, p.n > 0)}${stuckHtml(a.stuck)}
    <section class="todo"><h2>Ирэх өдрүүдэд юу хийх вэ</h2><ol>${advice(a, R, over).map(t => `<li>${esc(t)}</li>`).join('')}</ol></section>
    <div class="wk-2">${chart}<section><h2>Юу бодсон</h2><table class="wk-bk"><thead><tr><th>Дэвтэр</th><th>Бодлого</th><th>Нэг дор зөв</th></tr></thead><tbody>${books.map(b => `<tr><td>${esc(b.bm.icon || '')} ${esc(b.bm.title)}</td><td>${b.n}</td><td>${pct(b.clean, b.n)}%</td></tr>`).join('')}${a.books.length > 5 ? `<tr><td>Бусад</td><td>${sum(a.books.slice(5), b => b.n)}</td><td>${pct(sum(a.books.slice(5), b => b.clean), sum(a.books.slice(5), b => b.n))}%</td></tr>` : ''}${c.soril ? `<tr><td>∞ Сорил</td><td>${c.soril}</td><td>–</td></tr>` : ''}</tbody></table></section></div>
    <p class="hint wk-foot">Зассан: алдсан бодлогоо дараа нь алдаагүй дахин бодсон. «Нэг дор зөв» гэдэг нь алдаагүй, сэжүүр, бодолт хараагүй бодсоныг хэлнэ. Долоо хоног Даваа гарагт эхэлнэ.</p></article>`;
}
window.Report = { weekOf, analyze,
  // el дотор тайланг зурж, долоо хоног сольж үзүүлнэ. Эхлээд хамгийн сүүлд бодсон долоо хоног нээгдэнэ.
  show(el, kid, items, max, R, w) {
    const all = [...items.map(x => x.p), ...max, ...R.tests].filter(R.began).map(R.startOf), cw = weekOf(R.now());
    if (w == null) w = all.length ? Math.min(cw, weekOf(Math.max(...all))) : cw;
    el.innerHTML = html(kid, items, max, w, R) + '<div class="wk-ls"></div>';
    const ls = el.querySelector('.wk-ls'), a = analyze(items, max, w, R);
    const open = (cat, n = 20) => {
      ls.innerHTML = listHtml(a, cat, n, R); R.fill(ls); bind(ls);
      ls.querySelector('[data-close]').onclick = () => { ls.innerHTML = ''; el.querySelector('.wk-ms').scrollIntoView({ block: 'center' }); };
      const more = ls.querySelector('[data-more]'); if (more) more.onclick = () => { const y = scrollY; open(cat, n + 20); scrollTo(0, y); };
    };
    const bind = root => root.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => { const c = b.dataset.cat; open(/^\d+$/.test(c) ? +c : c); ls.scrollIntoView({ block: 'start' }); ls.querySelector('h2').focus({ preventScroll: true }); }; });
    bind(el);
    el.querySelectorAll('[data-wk]').forEach(b => { b.onclick = () => this.show(el, kid, items, max, R, +b.dataset.wk); });
  }
};
})();
