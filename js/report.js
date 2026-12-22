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

function analyze(items, max, w, R) {
  const L = items.filter(x => R.began(x.p)).map(x => ({ ...x, at: R.startOf(x.p), slip: R.slipped(x.p) || !x.p.ok }));
  const M = max.filter(R.began).map(p => ({ p, at: R.startOf(p), n: +p.n || 0 }));
  const inW = (t, k) => !!t && weekOf(t) === k;
  const stat = k => {
    const T = L.filter(x => inW(x.at, k)), S = M.filter(x => inW(x.at, k));
    const days = Array(7).fill(0); T.forEach(x => days[ubDay(x.at) + 3 - k * 7]++); S.forEach(x => days[ubDay(x.at) + 3 - k * 7] += x.n);
    return { T, n: T.length, soril: sum(S, x => x.n), clean: T.filter(x => !x.slip).length, days, active: days.filter(Boolean).length,
      stars: sum(L.filter(x => inW(x.p.ok, k)), x => R.earned(x.p)) + sum(S, x => R.earned(x.p)), fixed: L.filter(x => inW(x.p.r, k)).length };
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
  const first = Math.min(...L.map(x => x.at), ...M.map(x => x.at));
  return { w, cur, prev, up, help, good, fixed, books, topics, rate, oldRate, open: L.filter(x => R.needFix(x.p) && weekOf(x.at) <= w).length, first: isFinite(first) ? weekOf(first) : null };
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

function html(kid, items, max, w, R) {
  const cw = weekOf(R.now()), a = analyze(items, max, w, R), c = a.cur, p = a.prev, total = c.n + c.soril, over = w < cw;
  const nav = `<div class="wk-nav"><button class="btn sm" data-wk="${w - 1}" aria-label="Өмнөх долоо хоног" ${a.first != null && w > a.first ? '' : 'disabled'}>‹</button><b>${range(w)}</b><button class="btn sm" data-wk="${w + 1}" aria-label="Дараагийн долоо хоног" ${over ? '' : 'disabled'}>›</button></div>`;
  const head = `<div class="wk-head"><div><small>Долоо хоногийн тайлан${over ? '' : ' · үргэлжилж байна'}</small><h1>${esc(kid)}</h1></div>${nav}</div>`;
  if (!total && !c.fixed) return `<article class="wk">${head}<p class="wk-none">Энэ долоо хоногт бодлого бодоогүй байна.${a.first != null && w > a.first ? ' Өмнөх долоо хоногийг ‹ товчоор үзнэ үү.' : ''}</p></article>`;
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
    <section class="todo"><h2>Ирэх өдрүүдэд юу хийх вэ</h2><ol>${advice(a, R, over).map(t => `<li>${esc(t)}</li>`).join('')}</ol></section>
    <div class="wk-2">${chart}<section><h2>Юу бодсон</h2><table class="wk-bk"><thead><tr><th>Дэвтэр</th><th>Бодлого</th><th>Нэг дор зөв</th></tr></thead><tbody>${books.map(b => `<tr><td>${esc(b.bm.icon || '')} ${esc(b.bm.title)}</td><td>${b.n}</td><td>${pct(b.clean, b.n)}%</td></tr>`).join('')}${a.books.length > 5 ? `<tr><td>Бусад</td><td>${sum(a.books.slice(5), b => b.n)}</td><td>${pct(sum(a.books.slice(5), b => b.clean), sum(a.books.slice(5), b => b.n))}%</td></tr>` : ''}${c.soril ? `<tr><td>∞ Сорил</td><td>${c.soril}</td><td>–</td></tr>` : ''}</tbody></table></section></div>
    <p class="hint wk-foot">«Нэг дор зөв» гэдэг нь алдаагүй, сэжүүр, бодолт хараагүй бодсоныг хэлнэ. Долоо хоног Даваа гарагт эхэлнэ.</p></article>`;
}
window.Report = { weekOf, analyze,
  // el дотор тайланг зурж, долоо хоног сольж үзүүлнэ. Эхлээд хамгийн сүүлд бодсон долоо хоног нээгдэнэ.
  show(el, kid, items, max, R, w) {
    const all = [...items.map(x => x.p), ...max].filter(R.began).map(R.startOf), cw = weekOf(R.now());
    if (w == null) w = all.length ? Math.min(cw, weekOf(Math.max(...all))) : cw;
    el.innerHTML = html(kid, items, max, w, R);
    el.querySelectorAll('[data-wk]').forEach(b => { b.onclick = () => this.show(el, kid, items, max, R, +b.dataset.wk); });
  }
};
})();
