/* Админы панел: Самбар, бүртгэлийн нэмэлт удирдлага, нөөц ба үйлдлийн түүх. Эрхийг сервер дээр (_need_admin) шалгана. */
'use strict';
(() => {
const { API, Admin, Data, esc, toast, route, fmtS, fmtN, fmtTime, avatar, loadBoard, errText, CLOUD, now } = window.MT;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const when = t => t ? fmtTime(t) : '—';
const FIELDS = { name: 'нэр', books: 'дэвтэр', rewards: 'шагнал', role: 'төрөл', day_limit: 'өдрийн хязгаар', in_race: 'уралдаан' };
const SETTINGS = { unlockPct: 'дэвтэр нээгдэх хувь', dayLimit: 'өдрийн бодлогын тоо', familyOnly: 'нэрсийг нуух' };
const nm = d => `<b>${esc(d.name || '?')}</b>`;
const LOG = {
  kid_new: d => ['➕', `${nm(d)} бүртгэл нэмсэн`], kid_delete: d => ['🗑️', `${nm(d)} бүртгэл устгасан`],
  kid_edit: d => ['✏️', `${nm(d)}: ${(d.fields || []).map(f => esc(FIELDS[f] || f)).join(', ')} зассан`],
  kid_on: d => ['✅', `${nm(d)} бүртгэл нээсэн`], kid_off: d => ['⛔', `${nm(d)} бүртгэл хаасан`],
  pin: d => ['🔑', `${nm(d)}: PIN-ийг ${d.by === 'kid' ? 'өөрөө' : 'админ'} сольсон`],
  stars: d => ['⭐', `${nm(d)}: ${fmtN(+d.n)} од${d.note ? ' · ' + esc(d.note) : ''}`],
  signout: d => ['🚪', `${nm(d)}: бүх төхөөрөмжөөс гаргасан`], unlock: d => ['🔓', `${nm(d)}: PIN-ий түгжээ тайлсан`],
  reset: d => ['🧹', `${nm(d)}: ${d.book ? '«' + esc(Data.meta(d.book)?.title || d.book) + '» дэвтрийн' : 'бүх'} явц арилгасан`],
  book_new: d => ['📚', `«${esc(d.name)}» дэвтэр нэмсэн`], book_edit: d => ['📚', `«${esc(d.name)}» дэвтэр зассан`], book_delete: d => ['📚', `«${esc(d.name)}» дэвтэр устгасан`],
  setting: d => ['⚙️', `Тохиргоо: ${esc(SETTINGS[d.key] || d.key)} → ${esc(d.value === true ? 'асаалттай' : d.value === false ? 'унтраалттай' : String(d.value))}`],
  admin_login: () => ['👤', 'Админ нэвтэрсэн'], admin_name: () => ['👤', 'Админы нэвтрэх нэр сольсон'], admin_pass: () => ['👤', 'Админы нууц үг сольсон'],
  locked: d => ['🔒', `${d.name ? nm(d) + ': PIN' : 'Админы нууц үг'} олон удаа буруу оруулж түгжигдсэн${d.known ? '' : ' (танихгүй төхөөрөмж)'}`],
  backup: () => ['💾', 'Нөөц авсан'], restore: d => ['♻️', `Нөөцөөс буцаасан: ${+d.kids || 0} бүртгэл, ${+d.rows || 0} бодлого`]
};
const logHtml = L => L.length ? `<ul class="alog">${L.map(x => { const [i, t] = (LOG[x.action] || (() => ['•', esc(x.action)]))(x.detail || {}); return `<li><span aria-hidden="true">${i}</span><span>${t}</span><time>${fmtTime(x.at)}</time></li>`; }).join('')}</ul>` : '<p class="hint">Одоохондоо бичлэг алга.</p>';
// Хоёр удаа дарж баталгаажуулна. Санамсаргүй даралтаас хамгаална.
const twice = (b, ask, run) => { const t = b.textContent; let arm = 0; b.onclick = async () => { if (!arm) { arm = setTimeout(() => { arm = 0; b.textContent = t; }, 6000); b.textContent = ask; return; } clearTimeout(arm); arm = 0; b.textContent = t; b.disabled = true; try { await run(); } finally { b.disabled = false; } }; };
const KIND = { auto: 'Өдөр тутмын', manual: 'Гараар авсан', before: 'Өөрчлөлтийн өмнөх', file: 'Файлаас оруулсан' };

// Нээлттэй хуудас минут тутам (Prog.alive) сервертэй холбогдож last_seen_at-ийг шинэчилдэг: 3 минутаас шинэ бол одоо сайтад байна.
const ONLINE = 3 * 6e4;
let off = 0; // серверийн цаг − энэ төхөөрөмжийн цаг
const clock = () => fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(r => { const d = Date.parse(r.headers.get('date')) + (+r.headers.get('age') || 0) * 1000; if (d) off = d - Date.now(); }).catch(() => {});
const ago = ms => { const n = Math.max(1, Math.round(ms / 6e4)); return n < 60 ? `${n} минутын өмнө` : n < 1440 ? `${Math.floor(n / 60)} цагийн өмнө` : `${Math.floor(n / 1440)} хоногийн өмнө`; };
function presence(k) {
  const ms = k.last_seen_at ? Math.max(0, Date.now() + off - new Date(k.last_seen_at)) : Infinity;
  if (k.active === false) return { c: 'off', t: 'Бүртгэл хаалттай', o: 3, ms };
  if (!+k.devices) return { c: 'out', t: 'Нэвтрээгүй' + (ms < Infinity ? `, сүүлд ${ago(ms)}` : ''), o: 2, ms };
  return ms < ONLINE ? { c: 'on', t: 'Одоо сайтад байна', o: 0, ms } : { c: 'in', t: 'Нэвтэрсэн' + (ms < Infinity ? `, сүүлд ${ago(ms)}` : ''), o: 1, ms };
}
const names = L => L.map(k => `<b>${esc(k.name)}</b>`).join(', ');

const UI = {
  // Хэн идэвхтэй, нэр нуухыг асааж болох эсэх. 30 секунд тутам өөрөө шинэчлэгдэнэ.
  live(el, kids, isParent) {
    const L = kids.map((k, i) => ({ k, i, p: presence(k) })).sort((a, b) => a.p.o - b.p.o || a.p.ms - b.p.ms), n = c => L.filter(x => x.p.c === c).length;
    const out = L.filter(x => x.p.c === 'out').map(x => x.k), ko = out.filter(k => !isParent(k)), po = out.filter(isParent), hide = Data.settings.familyOnly === true;
    const who = [ko.length ? `Хүүхэд: ${names(ko)}.` : '', po.length ? `Эцэг эх: ${names(po)}.` : ''].filter(Boolean).join(' ');
    el.innerHTML = `<section class="panel"><h2>Хэн идэвхтэй байна</h2><p class="hint">🟢 ${n('on')} одоо сайтад · 🔵 ${n('in')} нэвтэрсэн · ⚪ ${n('out')} нэвтрээгүй. Өөрөө шинэчлэгдэнэ.</p>
        ${L.map(({ k, i, p }) => `<div class="krow">${avatar(k.name, i)}<div class="nm">${esc(k.name)} <span class="pres ${p.c}">${p.t}</span><small>өнөөдөр ${+k.today || 0} бодлого · нийт ${+k.solved || 0} · ${fmtS(+k.stars || 0)} ★${+k.devices > 1 ? ` · ${+k.devices} нэвтрэлт` : ''}</small></div><a class="btn sm" href="#/parent/kids/${esc(k.id)}">Удирдах</a></div>`).join('') || '<p>Бүртгэл алга.</p>'}
        <p class="abtns"><a class="btn pri" href="#/parent/kids/new">+ Бүртгэл нэмэх</a></p></section>
      <section class="panel"><h2>👁️ Нэр нуух: ${hide ? 'асаалттай' : 'унтраалттай'}</h2>
        <p>${hide ? 'Гадны хүн нэрсийг харахгүй.' + (out.length ? ` Нэвтрээгүй байна. ${who} Танигдаагүй төхөөрөмжөөс орох бол нэр нуухыг түр унтраана.` : ' Бүгд нэвтэрсэн.')
          : 'Сайт руу орсон хэн ч нэрсийг харна.' + (out.length ? ` Асаахаас өмнө дараах хүмүүс PIN-ээрээ орох хэрэгтэй. ${who}` : ' <b>Бүгд нэвтэрсэн, одоо асааж болно.</b>')}</p>
        <div class="abtns"><button class="btn ${!hide && !out.length ? 'pri' : ''}" id="ahide">${hide ? 'Түр унтраах' : 'Нэр нуухыг асаах'}</button></div><p class="err" id="ahe"></p></section>`;
    const set = async () => { try { await API.adminSetSetting(Admin.token, 'familyOnly', !hide); Data.settings.familyOnly = !hide; toast(hide ? 'Нэр нуухыг унтраалаа.' : 'Нэр нуухыг асаалаа.'); this.live(el, kids, isParent); } catch (err) { $('#ahe').textContent = errText(err); } };
    if (!hide && !out.length) $('#ahide').onclick = set; else twice($('#ahide'), hide ? 'Нэрс ил болно. Дахин дар' : `${out.length} хүн ороогүй байна. Дахин дар`, set);
  },
  async home(m, kids) {
    m.innerHTML = '<p class="loading">Ачаалж байна…</p>';
    const [log, bk, fam] = CLOUD ? await Promise.all([API.adminLog(Admin.token), API.backups(Admin.token), API.adminFamily(Admin.token).catch(() => []), clock()]) : [[], [], []];
    if (!m.isConnected) return;
    const on = kids.filter(k => k.active !== false), sum = f => on.reduce((a, k) => a + (+k[f] || 0), 0), last = bk[0];
    const warn = [
      ...kids.filter(k => k.locked_until).map(k => [`🔒 ${esc(k.name)}: PIN түгжигдсэн (${when(k.locked_until)} хүртэл)`, `#/parent/kids/${esc(k.id)}`, 'Тайлах']),
      ...on.filter(k => (k.role || 'kid') === 'kid' && !(k.books || []).length).map(k => [`📚 ${esc(k.name)}: дэвтэр оноогоогүй`, `#/parent/kids/${esc(k.id)}`, 'Оноох']),
      ...(CLOUD && (!last || now() - new Date(last.at) > 3 * 864e5) ? [['💾 Сүүлийн 3 хоногт нөөц аваагүй', '#/parent/safe', 'Нөөц авах']] : [])
    ];
    m.innerHTML = `<div class="tiles"><div class="tile"><b>${sum('today')}</b><span>өнөөдөр бодсон бодлого</span></div><div class="tile"><b>${on.filter(k => +k.today).length} / ${on.length}</b><span>өнөөдөр бодсон хүн</span></div><div class="tile"><b>${fmtS(sum('stars'))} ★</b><span>нийт од</span></div>${CLOUD ? `<div class="tile"><b style="font-size:18px">${last ? fmtTime(last.at) : '—'}</b><span>сүүлийн нөөц</span></div>` : ''}</div>
      ${warn.length ? `<section class="panel"><h2>Анхаарах зүйл</h2>${warn.map(([t, h, b]) => `<div class="krow"><div class="nm awarn">${t}</div><a class="btn sm" href="${h}">${b}</a></div>`).join('')}</section>` : ''}
      ${CLOUD ? '<div id="alive"></div>' : `<section class="panel"><h2>Хэн юу хийж байна</h2>${kids.map((k, i) => `<div class="krow">${avatar(k.name, i)}<div class="nm">${esc(k.name)}${k.active === false ? ' <span class="badge trying">Хаалттай</span>' : ''}<small>өнөөдөр ${+k.today || 0} · нийт ${+k.solved || 0} бодлого · ${fmtS(+k.stars || 0)} ★</small></div><a class="btn sm" href="#/parent/kids/${esc(k.id)}">Удирдах</a></div>`).join('') || '<p>Бүртгэл алга.</p>'}
      <p class="abtns"><a class="btn pri" href="#/parent/kids/new">+ Бүртгэл нэмэх</a></p></section>`}
      <section class="panel lb" id="alb"><h2>🏆 Уралдаан</h2></section>
      ${CLOUD ? `<section class="panel"><h2>Сүүлийн үйлдлүүд</h2>${logHtml(log.slice(0, 6))}<p class="abtns"><a class="btn sm" href="#/parent/safe">Бүгдийг харах</a></p></section>` : ''}`;
    loadBoard($('#alb'), Admin.token, null);
    const box = $('#alive'); if (!box) return;
    const isParent = k => (k.role || 'kid') !== 'kid' || fam.some(f => f.parent === k.id);
    this.live(box, kids, isParent);
    clearInterval(this.timer);
    this.timer = setInterval(async () => {
      if (!box.isConnected) return clearInterval(this.timer);
      if (document.hidden) return;
      try {
        const [L, st] = await Promise.all([API.adminKids(Admin.token), API.settings()]);
        if (!box.isConnected || $('#ahide', box)?.textContent.includes('Дахин дар')) return; // баталгаажуулж байх үед товчийг солихгүй
        Data.settings.familyOnly = st?.familyOnly; this.live(box, L, isParent);
      } catch (e) { if (e.code === 'NOT_ADMIN') { clearInterval(this.timer); route(); } }
    }, 3e4);
  },

  // Бүртгэл засах маягтын доор: од, нэвтрэлт
  account(m, kid) {
    const off = kid.active === false;
    m.innerHTML = `<form class="panel form" id="asf"><h2>⭐ Од нэмэх, хасах</h2><p class="hint">Одоо ${fmtS(+kid.stars || 0)} ★. Хасах бол хасах тэмдэгтэй бичнэ (жишээ: -5). Хүүхэд нүүр хуудсандаа шалтгааныг нь харна.</p>
        <div class="arow"><label>Од<input type="number" id="asn" min="-5000" max="5000" step="1" required></label><label class="grow">Шалтгаан<input type="text" id="ast" maxlength="100" placeholder="жишээ: Гэрийн даалгавраа сайн хийсэн"></label></div><p class="err" id="ase"></p><div><button class="btn pri">Хадгалах</button></div>
        ${(kid.adjust || []).length ? `<ul class="alog">${kid.adjust.map(a => `<li><span aria-hidden="true">⭐</span><span><b>${fmtN(+a.n)}</b>${a.note ? ' · ' + esc(a.note) : ''}</span><time>${fmtTime(a.at)}</time></li>`).join('')}</ul>` : ''}</form>
      <section class="panel"><h2>🔐 Нэвтрэлт</h2><p>${off ? '⛔ Бүртгэл хаалттай: нэвтэрч чадахгүй, нэр нь жагсаалтад гарахгүй. Од, явц нь хэвээрээ.' : '✅ Бүртгэл нээлттэй.'}${CLOUD ? ` ${+kid.devices || 0} нэвтрэлт идэвхтэй. Сүүлд орсон: ${when(kid.last_seen_at)}.` : ''}${kid.locked_until ? ` 🔒 PIN ${when(kid.locked_until)} хүртэл түгжээтэй.` : ''}</p>
        <div class="abtns">${kid.locked_until ? '<button class="btn pri" data-act="unlock">Түгжээг тайлах</button>' : ''}${CLOUD && +kid.devices ? '<button class="btn" data-act="signout">Бүх төхөөрөмжөөс гаргах</button>' : ''}<button class="btn ${off ? 'pri' : 'no'}" data-act="${off ? 'on' : 'off'}">${off ? 'Бүртгэлийг нээх' : 'Бүртгэлийг хаах'}</button></div><p class="err" id="aae"></p></section>`;
    $('#asf').onsubmit = async e => {
      e.preventDefault(); const n = Math.trunc(+$('#asn').value), b = $('#asf button'); if (!n) { $('#ase').textContent = 'Одны тоогоо бичнэ үү.'; return; }
      b.disabled = true;
      try { await API.adminStars(Admin.token, kid.id, n, $('#ast').value.trim()); toast(`${kid.name}: ${fmtN(n)} од.`); route(); } catch (err) { $('#ase').textContent = errText(err); b.disabled = false; }
    };
    const act = a => async () => { try { await API.adminAction(Admin.token, kid.id, a); toast('Боллоо.'); route(); } catch (err) { $('#aae').textContent = errText(err); } };
    $$('[data-act]', m).forEach(b => ['on', 'unlock'].includes(b.dataset.act) ? b.onclick = act(b.dataset.act) : twice(b, 'Итгэлтэй юу? Дахин дар', act(b.dataset.act)));
  },

  async safe(m) {
    m.innerHTML = '<p class="loading">Ачаалж байна…</p>';
    const [log, L] = await Promise.all([API.adminLog(Admin.token), API.backups(Admin.token)]);
    if (!m.isConnected) return;
    m.innerHTML = `<section class="panel"><h2>💾 Нөөц</h2><p>Бүртгэл, явц, од, таны нэмсэн дэвтрүүдийг өдөр бүр өөрөө нөөцөлнө (сүүлийн 14 хоног). Устгах, арилгахын өмнө бас нөөц авна.</p>
        <p class="hint">Сард нэг удаа «Татах» дарж файлыг компьютертоо хадгалаарай: мэдээллийн сан өөрөө эвдэрсэн ч сэргээж болно. Файлд PIN, дэвтрийн зураг орохгүй.</p>
        <div class="abtns"><button class="btn pri" id="bmk">Одоо нөөц авах</button><label class="btn" for="bfi">📥 Файлаас оруулах</label><input type="file" id="bfi" accept=".json,application/json" class="vh"></div><p class="hint" id="bms" role="status" aria-live="polite"></p>
        ${L.map(b => `<div class="krow" data-b="${+b.id}"><div class="nm">${fmtTime(b.at)}<small>${KIND[b.kind] || ''}${b.note ? ' · ' + esc(b.note) : ''} · ${(b.who || []).length} бүртгэл · ${(b.who || []).reduce((a, w) => a + (+w.solved || 0), 0)} бодсон бодлого</small></div><button class="btn sm" data-x="get">Татах</button><button class="btn sm" data-x="back">Буцаах…</button><div class="aback" hidden></div></div>`).join('') || '<p class="hint">Нөөц алга.</p>'}</section>
      <section class="panel"><h2>📋 Үйлдлийн түүх</h2><p class="hint">Сүүлийн 200 үйлдэл. PIN, нууц үг хэзээ ч бичигдэхгүй.</p>${logHtml(log)}</section>`;
    const say = t => { const el = $('#bms'); if (el) el.textContent = t; };
    $('#bmk').onclick = async e => { e.target.disabled = true; say('Нөөцөлж байна…'); try { await API.backupMake(Admin.token, ''); toast('Нөөц авлаа.'); await this.safe(m); } catch (err) { say(errText(err)); e.target.disabled = false; } };
    $('#bfi').onchange = async e => {
      const f = e.target.files[0]; if (!f) return; say('Оруулж байна…');
      let d; try { d = JSON.parse(await f.text()); } catch (err) { return say(errText({ code: 'BACKUP_BAD' })); }
      try { await API.backupPut(Admin.token, d); await this.safe(m); $('#bms').textContent = 'Файл жагсаалтад орлоо. Сэргээхийн тулд «Буцаах…» дарна уу.'; } catch (err) { say(errText(err)); }
    };
    $$('[data-b]', m).forEach(row => {
      const b = L.find(x => +x.id === +row.dataset.b), box = $('.aback', row);
      $('[data-x=get]', row).onclick = async () => {
        try { const d = await API.backupGet(Admin.token, b.id), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' })); a.download = `learnod-nuuts-${new Date(b.at).toISOString().slice(0, 10)}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
        catch (err) { say(errText(err)); }
      };
      $('[data-x=back]', row).onclick = () => {
        if (!box.hidden) { box.hidden = true; return; }
        box.hidden = false;
        box.innerHTML = `<p class="hint">Одоо байгаа зүйлийг устгахгүй. Дутуу бүртгэл, явц, одыг л буцааж нэмнэ.</p><div class="filters"><select aria-label="Хэнийг буцаах"><option value="">Бүгдийг</option>${(b.who || []).map(w => `<option value="${esc(w.id)}">${esc(w.name)} (${+w.solved || 0} бодлого)</option>`).join('')}</select><button class="btn pri sm">Буцаах</button></div>`;
        const go = $('button', box);
        twice(go, 'Итгэлтэй юу? Дахин дар', async () => {
          try {
            const r = await API.restore(Admin.token, b.id, $('select', box).value), np = r.nopin || [];
            await this.safe(m); $('#bms').textContent = `✅ Буцаалаа: ${r.kids} бүртгэл, ${r.rows} бодлого${r.books ? `, ${r.books} дэвтэр` : ''}.${np.length ? ` Шинэ PIN тавина уу: ${np.join(', ')}.` : ''}`; $('#bms').scrollIntoView({ block: 'center' });
          } catch (err) { say(errText(err)); }
        });
      };
    });
  }
};
window.AdminUI = UI;
})();
