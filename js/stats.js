/* Админы статистик (#/parent/stats): оноо, алдаа, «Гацлаа» хаанаас, аль сэдвээс. Зөвхөн админд: явцыг сервер admin_progress-оор (_need_admin) өгнө. */
'use strict';
(() => {
const { API, Admin, Data, esc, fmtT, ubDay, now, errText, progOf, itemsOf, began, startOf, earned } = window.MT;
const $ = (s, r = document) => r.querySelector(s);
const strip = s => String(s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const sum = (L, f) => L.reduce((a, x) => a + f(x), 0), pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const TEST = 'dtest', TIME = 'ztime', TOP = 12;
const PERIODS = [['all', 'Бүх хугацаа'], ['30', 'Сүүлийн 30 хоног'], ['7', 'Сүүлийн 7 хоног'], ['1', 'Өнөөдөр']];

// Материалын анги: дэвтрийн бүлэг, тайлбарт бичсэн ангиар. «4-р анги» → 3–4, «7-р анги» → 7–8.
const BANDS = [['5n', '5 нас'], ['34', '3–4-р анги'], ['56', '5–6-р анги'], ['78', '7–8-р анги'], ['any', 'Ангигүй']];
const ofGrade = g => g <= 4 ? '34' : g <= 6 ? '56' : '78';
function bandOf(bm) {
  for (const t of [bm.group, bm.sub]) { const m = /(\d+)(?:\s*[–-]\s*\d+)?\s*-р анги/.exec(t || ''); if (m) return ofGrade(+m[1]); }
  return /5 нас/.test(bm.sub || '') ? '5n' : 'any';
}
const bandName = b => BANDS.find(x => x[0] === b)[1];

// Алдаа = буруу хариулсан бодлого. Нэг бодлогыг хэдэн ч удаа алдсан нэг алдаа (долоо хоногийн тайлантай ижил).
const isWrong = p => !!(p.w || p.self === 0);

// Хүүхэд бүрийн явцыг нэг хэлбэрт: {kid, bm, band, topic, p}
async function load(kids) {
  const rows = await Promise.all(kids.map(k => API.adminProgress(Admin.token, k.id)));
  const P = rows.map(progOf), used = Data.catalog.filter(b => P.some(p => p[b.id]));
  await Promise.all(used.map(b => Data.book(b.id)));
  const titles = Object.fromEntries(used.map(b => [b.id, new Map(itemsOf([b], { [b.id]: {} }, id => Data.books[id]).map(x => [x.key, strip(x.d.title)]))]));
  const out = [];
  kids.forEach((kid, i) => {
    for (const id in P[i]) {
      if (id === TIME) continue;
      const bm = id === TEST ? { id, title: 'Өдрийн шалгалт', icon: '🎯' } : Data.meta(id) || { id, title: 'Устгасан дэвтэр', icon: '📕' };
      for (const key in P[i][id]) {
        const p = P[i][id][key], endless = key.startsWith('max-');
        out.push({ kid, bm, p, band: id === TEST ? (p.tg ? ofGrade(p.tg) : 'any') : bandOf(bm), topic: titles[id]?.get(key) || 'Бусад', task: id !== TEST && !endless });
      }
    }
  });
  return out;
}

// from: энэ өдрөөс хойших (Улаанбаатарын өдөр). Одыг бодсон өдрөөр, алдааг эхэлсэн өдрөөр, «Гацлаа»-г дарсан өдрөөр тооцно.
function analyze(all, kids, from) {
  const inP = t => !!t && ubDay(t) >= from;
  const S = all.map(x => ({ ...x, st: inP(x.p.ok) ? earned(x.p) : 0 })).filter(x => x.st);
  const T = all.filter(x => x.task && began(x.p) && inP(startOf(x.p)));
  const G = all.filter(x => x.task && x.p.gk).map(x => ({ ...x, at: x.p.gk.filter(inP) })).filter(x => x.at.length);
  const extra = new Map(kids.map(k => {
    const adj = k.adjust || [], got = sum(all.filter(x => x.kid === k), x => earned(x.p));
    return [k, from === -Infinity && adj.length >= 20 ? (+k.stars || 0) - got : sum(adj.filter(a => inP(Date.parse(a.at))), a => +a.n || 0)]; // сервер сүүлийн 20-ыг л өгдөг
  }));
  return { S, T, G, extra };
}
const group = (L, key) => { const m = new Map(); L.forEach(x => { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return [...m.values()]; };
const topicKey = x => x.band + '|' + (x.bm.id === 'chess' || x.bm.play ? x.bm.id + '|' : '') + x.topic;
const who = (L, n) => group(L, x => x.kid.id).map(g => [g[0].kid.name, n(g)]).sort((a, b) => b[1] - a[1]);
const whoHtml = (L, n) => { const w = who(L, n); return w.slice(0, 3).map(([k, c]) => `${esc(k)} ${c}`).join(', ') + (w.length > 3 ? ` +${w.length - 3}` : ''); };
const books = L => [...new Set(L.map(x => x.bm))].map(b => `${esc(b.icon || '📘')} ${esc(b.title)}`).join(', ');

const cell = (v, c = '') => `<td class="n${c ? ' ' + c : ''}">${v}</td>`;
const none = '<span class="hint">–</span>';
// rows: [html]. Урт хүснэгтийн эхний TOP мөр харагдаж, үлдсэн нь товчоор нээгдэнэ.
const table = (head, rows, foot = '') => `<div class="tw"><table class="stt sx"><thead><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''} scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr${i >= TOP ? ' class="more" hidden' : ''}>${r}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${foot}</tr></tfoot>` : ''}</table></div>${rows.length > TOP ? `<button class="btn sm sxm">Бүгдийг харах (${rows.length})</button><p class="hint sxn">Эхний ${TOP}-ыг харуулав, нийт ${rows.length}.</p>` : ''}`;
const th = t => `<th scope="row">${t}</th>`;
const errCell = L => { const w = L.filter(x => isWrong(x.p)).length; return cell(L.length ? `<b>${pct(w, L.length)}%</b><small>${w} / ${L.length}</small>` : none, L.length >= 5 && w / L.length >= .4 ? 'bad' : ''); };

function starsHtml(a, kids, one) {
  const bands = BANDS.filter(([b]) => a.S.some(x => x.band === b)), anyX = kids.some(k => a.extra.get(k));
  const total = L => sum(L, x => x.st), of = k => a.S.filter(x => x.kid === k), all = k => total(of(k)) + a.extra.get(k);
  const K = kids.filter(k => all(k) || of(k).length).sort((x, y) => all(y) - all(x)), grand = sum(K, all);
  if (!K.length) return '<section class="panel"><h2>⭐ Оноо хаанаас</h2><p>Энэ хугацаанд од цуглуулаагүй байна.</p></section>';
  const star = n => n ? fmtT(n) : none;
  const byBand = table(['Хүүхэд', ...bands.map(b => b[1]), ...(anyX ? ['Админ нэмсэн'] : []), 'Нийт ★'],
    K.map(k => th(esc(k.name)) + bands.map(([b]) => { const n = total(of(k).filter(x => x.band === b)); return cell(n ? `${fmtT(n)}<small>${pct(n, all(k))}%</small>` : none); }).join('') + (anyX ? cell(star(a.extra.get(k))) : '') + cell(`<b>${fmtT(all(k))}</b>`)),
    K.length > 1 ? th('Бүгд') + bands.map(([b]) => cell(fmtT(total(a.S.filter(x => x.band === b))))).join('') + (anyX ? cell(star(sum(K, k => a.extra.get(k)))) : '') + cell(fmtT(grand)) : '');
  const B = group(a.S, x => x.bm.id).sort((x, y) => total(y) - total(x)), KS = one ? [] : K.filter(k => of(k).length);
  const byBook = table(['Дэвтэр', 'Нийт ★', 'Хувь', ...KS.map(k => esc(k.name))],
    B.map(L => th(`${esc(L[0].bm.icon || '📘')} ${esc(L[0].bm.title)}<small>${L[0].bm.id === TEST ? 'ангиар нь дээр тооцсон' : bandName(L[0].band)}</small>`) + cell(`<b>${fmtT(total(L))}</b>`) + cell(pct(total(L), total(a.S)) + '%') + KS.map(k => cell(star(total(L.filter(x => x.kid === k))))).join('')));
  return `<section class="panel"><h2>⭐ Оноо: аль ангийн материалаас</h2>${byBand}</section><section class="panel"><h2>⭐ Оноо: аль дэвтрээс</h2>${B.length ? byBook : '<p>Дэвтрээс од цуглуулаагүй.</p>'}</section>`;
}

function errorsHtml(a, kids, one) {
  if (!a.T.length) return '<section class="panel"><h2>✏️ Алдаа хаанаас</h2><p>Энэ хугацаанд бодлого эхлээгүй байна.</p></section>';
  const bad = L => L.filter(x => isWrong(x.p)), bands = BANDS.filter(([b]) => a.T.some(x => x.band === b)), of = k => a.T.filter(x => x.kid === k);
  const K = kids.filter(k => of(k).length).sort((x, y) => bad(of(y)).length - bad(of(x)).length);
  const byBand = table(['Хүүхэд', ...bands.map(b => b[1]), 'Нийт'], K.map(k => th(esc(k.name)) + bands.map(([b]) => errCell(of(k).filter(x => x.band === b))).join('') + errCell(of(k))), K.length > 1 ? th('Бүгд') + bands.map(([b]) => errCell(a.T.filter(x => x.band === b))).join('') + errCell(a.T) : '');
  const list = (key, name, h) => {
    const L = group(a.T, key).filter(g => bad(g).length).sort((x, y) => bad(y).length - bad(x).length || bad(y).length / y.length - bad(x).length / x.length);
    if (!L.length) return '<p>🌟 Нэг ч алдаа алга.</p>';
    return table([h, 'Алдсан', 'Хувь', 'Давтан', 'Зассан', ...(one ? [] : ['Хэн'])], L.map(g => { const w = bad(g); return th(name(g)) + cell(`<b>${w.length}</b> / ${g.length}`) + cell(pct(w.length, g.length) + '%', g.length >= 5 && w.length / g.length >= .4 ? 'bad' : '') + cell(w.filter(x => x.p.w > 1).length || none) + cell(w.filter(x => x.p.r).length || none) + (one ? '' : cell(whoHtml(w, q => q.length), 'who')); }));
  };
  return `<section class="panel"><h2>✏️ Алдаа: аль ангийн материалд</h2><p class="hint">Алдсан хувь, доор нь алдсан / эхэлсэн бодлогын тоо.</p>${byBand}</section>
    <section class="panel"><h2>✏️ Алдаа: аль дэвтэрт</h2>${list(x => x.bm.id, g => `${esc(g[0].bm.icon || '📘')} ${esc(g[0].bm.title)}<small>${bandName(g[0].band)}</small>`, 'Дэвтэр')}</section>
    <section class="panel"><h2>✏️ Алдаа: аль сэдэвт</h2>${list(topicKey, g => `${esc(g[0].topic)}<small>${bandName(g[0].band)} · ${books(g)}</small>`, 'Сэдэв')}
    <p class="hint">Давтан: нэг бодлогыг 2 ба түүнээс олон удаа алдсан. Зассан: дараа нь алдаагүй дахин бодсон.</p></section>`;
}

function stuckHtml(a, kids, one) {
  if (!a.G.length) return '<section class="panel"><h2>🆘 «Гацлаа»</h2><p>Энэ хугацаанд «Гацлаа» товч дараагүй байна.</p></section>';
  const times = L => sum(L, x => x.at.length), after = L => L.filter(x => x.p.ok && x.p.ok >= x.at[0]).length, gift = L => L.filter(x => x.p.gb).length;
  const cols = ['Дарсан', 'Бодлого', 'Дараа нь бодсон', '+0.1 ★'], cells = L => cell(`<b>${times(L)}</b>`) + cell(L.length) + cell(`${after(L)}<small>${pct(after(L), L.length)}%</small>`) + cell(gift(L) || none);
  const sort = L => L.sort((x, y) => times(y) - times(x) || y.length - x.length);
  const byKid = table(['Хүүхэд', ...cols], sort(group(a.G, x => x.kid.id)).map(L => th(esc(L[0].kid.name)) + cells(L)), one ? '' : th('Бүгд') + cells(a.G));
  const silent = one ? [] : kids.filter(k => a.T.some(x => x.kid === k && isWrong(x.p)) && !a.G.some(x => x.kid === k));
  const byTopic = table(['Сэдэв', ...cols, ...(one ? [] : ['Хэн'])], sort(group(a.G, topicKey)).map(L => th(`${esc(L[0].topic)}<small>${bandName(L[0].band)} · ${books(L)}</small>`) + cells(L) + (one ? '' : cell(whoHtml(L, times), 'who'))));
  return `<section class="panel"><h2>🆘 «Гацлаа»: хэн хэрэглэсэн</h2>${byKid}${silent.length ? `<p class="hint">Алдсан ч «Гацлаа» дараагүй: ${silent.map(k => `<b>${esc(k.name)}</b>`).join(', ')}.</p>` : ''}</section>
    <section class="panel"><h2>🆘 «Гацлаа»: аль сэдэвт</h2>${byTopic}<p class="hint">Дараа нь бодсон: зааврыг нээснийхээ дараа тэр бодлогыг бодож дуусгасан. +0.1 ★: алдсаныхаа дараа зааврыг дуустал үзээд өөрөө зөв бодсон.</p></section>`;
}

const today = () => new Date(ubDay(now()) * 864e5).toISOString().slice(0, 10);

window.Stats = {
  sel: { kid: '', per: 'all' },
  async view(m, kids) {
    const hash = location.hash, f = this.sel; if (!kids.some(k => k.id === f.kid)) f.kid = '';
    m.innerHTML = '<p class="loading">Ачаалж байна…</p>';
    let all;
    try { all = await load(kids); } catch (e) { if (e.code === 'NOT_ADMIN') throw e; if (m.isConnected) m.innerHTML = `<p class="panel">${esc(errText(e))}</p>`; return; }
    if (location.hash !== hash || !m.isConnected) return;
    const opt = (L, v) => L.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
    m.innerHTML = `<div class="filters"><select id="sxk" aria-label="Хүүхэд">${opt([['', 'Бүх хүүхэд'], ...kids.map(k => [k.id, k.name])], f.kid)}</select><select id="sxp" aria-label="Хугацаа">${opt(PERIODS, f.per)}</select><button class="btn pri" id="sxpdf">📄 PDF татах</button></div><p class="hint np">🔒 Зөвхөн админ харна. PDF: дээрээс хүүхдээ сонгоод «PDF татах» дарж, гарсан цонхон дээр «Save as PDF» сонгоно.</p><div id="sxb" class="sxr"></div>`;
    const draw = () => {
      f.kid = $('#sxk').value; f.per = $('#sxp').value;
      const K = f.kid ? kids.filter(k => k.id === f.kid) : kids, one = K.length === 1, A = all.filter(x => K.includes(x.kid));
      const a = analyze(A, K, f.per === 'all' ? -Infinity : ubDay(now()) - f.per + 1), w = a.T.filter(x => isWrong(x.p)).length;
      const tile = (v, t) => `<div class="tile"><b>${v}</b><span>${t}</span></div>`;
      $('#sxb').innerHTML = `<div class="sxh"><h1>${one ? esc(K[0].name) : 'Бүх хүүхэд'}</h1><p>Статистик · ${PERIODS.find(x => x[0] === f.per)[1]} · ${today()}</p></div><div class="tiles">${tile(fmtT(sum(a.S, x => x.st) + sum(K, k => a.extra.get(k))) + ' ★', 'цуглуулсан од')}${tile(a.T.length, 'эхэлсэн бодлого')}${tile(`${w} <small>(${pct(w, a.T.length)}%)</small>`, 'алдсан бодлого')}${tile(sum(a.G, x => x.at.length), `🆘 «Гацлаа» дарсан (${a.G.length} бодлого)`)}</div>
        ${starsHtml(a, K, one)}${errorsHtml(a, K, one)}${stuckHtml(a, K, one)}
        <p class="hint">Нэг бодлогыг олон удаа алдсан ч нэг алдаагаар тооцно. Өдрийн шалгалт, ∞ Сорилын од оноонд орсон, алдаанд ороогүй. Ангигүй: шатар, анги заагаагүй дэвтэр.</p>`;
      $('#sxb').querySelectorAll('.sxm').forEach(b => { b.onclick = () => { b.previousElementSibling.querySelectorAll('.more').forEach(r => { r.hidden = false; }); b.nextElementSibling.remove(); b.remove(); }; });
    };
    $('#sxk').onchange = $('#sxp').onchange = draw; draw();
    // Хэвлэх цонхоор PDF болгоно (7 хоногийн тайлантай ижил). Файлын нэр нь хуудасны гарчгаас гарна.
    $('#sxpdf').onclick = () => { const t = document.title; addEventListener('afterprint', () => { document.title = t; }, { once: true }); document.title = `${$('.sxh h1').textContent} - статистик ${today()}`; window.print(); };
  }
};
})();
