/* Математикийн аялал — хүүхдийн бодлогын вэб.
   Өгөгдөл: data/catalog.json (дэвтрүүдийн жагсаалт), data/<id>.json (дэвтэр бүр).
   Хадгалалт: config.js-д Supabase тохируулсан бол үүлэнд, үгүй бол энэ төхөөрөмжид. */
(() => {
'use strict';
// Өөр сайт энэ вэбийг дотроо нууж, товч даруулахаас хамгаална.
if (window.top !== window.self) { document.body.innerHTML = '<p style="padding:20px"><a href="https://learnod.club" target="_blank" rel="noopener">learnod.club нээх</a></p>'; return; }
// index.html-ийн ?v= тоо: дараа нь ачаалах css, js мөн ижил хувилбартай хосоороо ирнэ.
const VER = new URL(document.currentScript.src).search;
const CFG = window.APP_CONFIG || {};
const CLOUD = !!(CFG.supabaseUrl && CFG.supabaseKey);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = s => String(s ?? '').replace(/<[^>]+>/g, '');
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const SS = {
  get(k, d) { try { const v = sessionStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
};
async function hash(s) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mt:' + s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    let h = 2166136261; for (const c of 'mt:' + s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return 'f' + (h >>> 0).toString(16);
  }
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2));
// Энэ төхөөрөмжийн нууц дугаар. Танил төхөөрөмжийг гадны хүний буруу оролдлого түгжихгүй.
const DEVICE = (() => {
  let d = LS.get('mt_dev', null);
  if (typeof d !== 'string' || d.length < 32) { d = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join(''); LS.set('mt_dev', d); }
  return d;
})();
let toastT;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------------- Икон ---------------- */
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" fill="#ffd54a" stroke="#17203d" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#0c8f84" stroke="#17203d" stroke-width="1.5"/><path d="M7 12.5l3.2 3L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BULB = '<svg viewBox="0 0 34 40" aria-hidden="true"><circle cx="17" cy="15" r="12" fill="var(--sun)" stroke="var(--ink)" stroke-width="2"/><rect x="11" y="27" width="12" height="9" rx="3" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/></svg>';
const LEO = '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M14 26 L10 8 L28 18Z M66 26 L70 8 L52 18Z" fill="#e9edf3" stroke="#17203d" stroke-width="2.5" stroke-linejoin="round"/><circle cx="40" cy="44" r="30" fill="#f1f4f8" stroke="#17203d" stroke-width="2.5"/><g fill="#5b6478"><circle cx="24" cy="30" r="3"/><circle cx="31" cy="23" r="2.5"/><circle cx="49" cy="23" r="2.5"/><circle cx="56" cy="30" r="3"/><circle cx="19" cy="46" r="2.5"/><circle cx="61" cy="46" r="2.5"/><circle cx="40" cy="19" r="2.5"/></g><ellipse cx="30" cy="42" rx="5" ry="6" fill="#7fc6a4" stroke="#17203d" stroke-width="2"/><ellipse cx="50" cy="42" rx="5" ry="6" fill="#7fc6a4" stroke="#17203d" stroke-width="2"/><circle cx="31" cy="43" r="2.4" fill="#17203d"/><circle cx="51" cy="43" r="2.4" fill="#17203d"/><path d="M36 53 h8 l-4 5z" fill="#e88a8a" stroke="#17203d" stroke-width="1.5" stroke-linejoin="round"/><path d="M40 58 q-6 6 -12 2 M40 58 q6 6 12 2" fill="none" stroke="#17203d" stroke-width="2" stroke-linecap="round"/><path d="M8 22 q-6 10 0 16" fill="none" stroke="#2563d9" stroke-width="5" stroke-linecap="round"/><path d="M8 16 q32 -20 64 0" fill="none" stroke="#e2412f" stroke-width="6" stroke-linecap="round"/></svg>';
const AV_COLORS = ['#ffd54a', '#8fd3c9', '#ffb3a8', '#b9cdfa', '#c8e6a0', '#f5c2e7'];
// Нэр эможигоор эхэлбэл тэр нь зураг болно: уншиж чадахгүй хүүхэд өөрийгөө танина.
const avatar = (name, i) => {
  const n = (name || '?').trim(), em = n.match(/^\p{Extended_Pictographic}(\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/u);
  return `<span class="avatar" style="background:${AV_COLORS[i % AV_COLORS.length]}">${esc(em ? em[0] : n.charAt(0).toUpperCase())}</span>`;
};
const starsTxt = n => '★'.repeat(Math.max(0, n));

/* ---------------- Цол ---------------- */
const RANKS = [[0, 'Шинэ аялагч', '🌱'], [20, 'Тоо сонирхогч', '🔢'], [60, 'Ухаалаг ирвэс', '🐆'], [120, 'Бодлогын баатар', '🦸'], [250, 'Сэтгэгч', '🧠'], [400, 'Мастер', '🎓'], [600, 'Аварга', '🏆'], [900, 'Олимпиадын од', '🌟'], [1300, 'Академич', '👑'], [1800, 'Их эрдэмтэн', '🚀'], [2200, 'Домогт бодогч', '🐉'], [2700, 'Сансрын суут ухаантан', '🌌']];
function rankOf(s) { let r = RANKS[0], next = null; for (let i = 0; i < RANKS.length; i++) { if (s >= RANKS[i][0]) { r = RANKS[i]; next = RANKS[i + 1] || null; } } return { name: r[1], icon: r[2], from: r[0], i: RANKS.indexOf(r), next }; }

/* ---------------- Сервер ---------------- */
// Нууц үг: 4 оронтой PIN эсвэл 6-40 тэмдэгт. Серверийн _pass_ok-той ижил.
const passOk = s => /^\d{4}$/.test(s || '') || ([...(s || '')].length >= 6 && [...s].length <= 40 && new TextEncoder().encode(s).length <= 72);
async function rpc(fn, args) {
  const h = { 'Content-Type': 'application/json', apikey: CFG.supabaseKey };
  if (/^eyJ/.test(CFG.supabaseKey)) h.Authorization = 'Bearer ' + CFG.supabaseKey;
  const base = CFG.supabaseUrl.replace(/\/+$/, '') + (CFG.restPath ?? '/rest/v1');
  const r = await fetch(base + '/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(args || {}) });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) { const e = new Error((j && j.message) || ('HTTP ' + r.status)); e.code = j && j.message; throw e; }
  return j;
}
const Cloud = {
  signin: (name, pass) => rpc('kid_signin', { p_name: name, p_pass: pass, p_device: DEVICE }),
  me: t => rpc('kid_me', { p_token: t, p_device: DEVICE }),
  logout: t => rpc('kid_logout', { p_token: t }).catch(() => {}),
  changePin: (t, o, n) => rpc('kid_change_pin', { p_token: t, p_old: o, p_new: n }),
  load: t => rpc('progress_load', { p_token: t }),
  save: (t, rows) => rpc('progress_save', { p_token: t, p_rows: rows }),
  leaderboard: t => rpc('leaderboard', { p_token: t }),
  easyBoard: t => rpc('easy_board', { p_token: t }),
  talkBoard: t => rpc('talk_board', { p_token: t }),
  customBooks: () => rpc('books_custom'),
  bookGet: (t, id) => rpc('book_get', { p_token: t, p_id: id }),
  picsGet: (t, ids) => rpc('pics_get', { p_token: t, p_ids: ids }),
  adminSavePics: (t, p) => rpc('admin_save_pics', { p_token: t, p_pics: p }),
  settings: () => rpc('settings_get'),
  adminLogin: (u, p) => rpc('admin_login', { p_user: u, p_pass: p, p_device: DEVICE }),
  adminSetUser: (t, u) => rpc('admin_set_username', { p_token: t, p_user: u }),
  adminSetPass: (t, p, o) => rpc('admin_set_password', { p_token: t, p_new: p, p_old: o ?? null }),
  adminForget: t => rpc('admin_forget_devices', { p_token: t, p_device: DEVICE }),
  adminKids: t => rpc('admin_kids', { p_token: t }),
  adminSaveKid: (t, k) => rpc('admin_save_kid', { p_token: t, p_kid: k }),
  adminDeleteKid: (t, id) => rpc('admin_delete_kid', { p_token: t, p_id: id }),
  adminProgress: (t, id) => rpc('admin_progress', { p_token: t, p_kid: id }),
  adminReset: (t, id, b) => rpc('admin_reset_progress', { p_token: t, p_kid: id, p_book: b }),
  adminSaveBook: (t, b) => rpc('admin_save_book', { p_token: t, p_book: b }),
  adminDeleteBook: (t, id) => rpc('admin_delete_book', { p_token: t, p_id: id }),
  adminFamily: t => rpc('admin_family', { p_token: t }),
  adminSaveFamily: (t, id, kids) => rpc('admin_save_family', { p_token: t, p_parent: id, p_kids: kids }),
  familyKids: t => rpc('family_kids', { p_token: t }),
  familyReport: t => rpc('family_report', { p_token: t }),
  adminSetSetting: (t, k, v) => rpc('admin_set_setting', { p_token: t, p_key: k, p_value: v }),
  adminAction: (t, id, a) => rpc('admin_kid_action', { p_token: t, p_kid: id, p_action: a }),
  adminStars: (t, id, n, note) => rpc('admin_stars', { p_token: t, p_kid: id, p_n: n, p_note: note }),
  adminLog: t => rpc('admin_log_get', { p_token: t }),
  backups: t => rpc('admin_backups', { p_token: t }),
  backupMake: (t, note) => rpc('admin_backup_make', { p_token: t, p_note: note }),
  backupGet: (t, id) => rpc('admin_backup_get', { p_token: t, p_id: id }),
  backupPut: (t, d) => rpc('admin_backup_put', { p_token: t, p_data: d }),
  restore: (t, id, kid) => rpc('admin_restore', { p_token: t, p_id: id, p_kid: kid || null })
};
const Local = {
  db() { return LS.get('mt_db', { admin: null, kids: [], prog: {}, books: [], settings: {} }); },
  put(d) { LS.set('mt_db', d); },
  pub(k) { return { id: k.id, name: k.name, books: k.books || [], rewards: k.rewards || [], role: k.role || 'kid', day_limit: k.day_limit ?? null, bonus: (k.adjust || []).reduce((a, x) => a + x.n, 0), gifts: (k.adjust || []).slice(0, 3), resets: {} }; },
  async signin(name, pass) { const n = s => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), h = await hash(pass), k = this.db().kids.find(x => x.active !== false && n(name) && n(x.name) === n(name) && x.pin === h); return k ? { token: 'L:' + k.id, kid: this.pub(k) } : { error: 'SIGNIN_WRONG' }; },
  async me(t) { const k = this.db().kids.find(x => 'L:' + x.id === t); if (!k) { const e = new Error('NO_SESSION'); e.code = 'NO_SESSION'; throw e; } return this.pub(k); },
  async logout() {},
  async changePin(t, o, n) { const d = this.db(), k = d.kids.find(x => 'L:' + x.id === t); if (!k) return { error: 'NO_SESSION' }; if (!passOk(n)) return { error: 'PIN_FORMAT' }; if (k.pin !== await hash(o)) return { error: 'PIN_WRONG' }; if (o === n) return { error: 'PIN_SAME' }; k.pin = await hash(n); k.pinAt = new Date().toISOString(); k.pinBy = 'kid'; this.put(d); return { ok: true }; },
  async load(t) { const p = this.db().prog[t.slice(2)] || {}; return Object.entries(p).map(([k, v]) => { const i = k.indexOf('|'); return { book: k.slice(0, i), item: k.slice(i + 1), data: v }; }); },
  async save(t, rows) { const d = this.db(), id = t.slice(2), p = d.prog[id] || (d.prog[id] = {}); rows.forEach(r => { p[r.book + '|' + r.item] = r.data; }); this.put(d); return rows.length; },
  async leaderboard(t) {
    const d = this.db(), me = t && t.startsWith('L:') ? t.slice(2) : null, wk = Date.now() - 7 * 864e5;
    return d.kids.filter(k => k.active !== false && k.in_race !== false).map(k => { let stars = this.pub(k).bonus, week = 0, solved = 0; const p = d.prog[k.id] || {}; for (const key in p) { const x = p[key]; if (x.ok) { solved++; stars += x.e || 0; if (x.ok >= wk) week += x.e || 0; } } return { id: k.id, name: k.name, me: k.id === me, stars, week, solved }; }).sort((a, b) => b.stars - a.stars);
  },
  async easyBoard(t) { const d = this.db(); return d.kids.filter(k => k.active !== false && k.in_race !== false).map(k => ({ name: k.name, me: 'L:' + k.id === t, n: Object.entries(d.prog[k.id] || {}).filter(([i, x]) => i.startsWith('easy300|') && x.ok).length })); },
  async talkBoard(t) { const d = this.db(); return d.kids.filter(k => k.active !== false && k.in_race !== false).map(k => { const L = Object.entries(d.prog[k.id] || {}).filter(([i, x]) => i.startsWith('talk100|') && x.ok).map(x => x[0]), b = L.filter(i => i.endsWith('-b')).length; return { name: k.name, me: 'L:' + k.id === t, n: L.length - b, b }; }).filter(x => x.n); },
  async customBooks() { return this.db().books; },
  async bookGet(t, id) { return this.db().books.find(b => b.id === id) || null; },
  async picsGet(t, ids) { const p = this.db().pics || {}; return Object.fromEntries(ids.filter(i => p[i]).map(i => [i, p[i]])); },
  async adminSavePics(t, p) { const d = this.db(); d.pics = { ...(d.pics || {}), ...p }; this.put(d); },
  async settings() { return this.db().settings; },
  async adminLogin(u, p) { const d = this.db(); u = (u || '').trim().toLowerCase(); if (!d.admin) { if (u.length < 3) return { error: 'USER_SHORT' }; if (p.length < 10) return { error: 'PASS_SHORT' }; d.admin = await hash(p); d.adminUser = u; this.put(d); return { token: 'LA', created: true }; } if (d.admin !== await hash(p) || (d.adminUser || 'admin') !== u) return { error: 'LOGIN_WRONG' }; return { token: 'LA' }; },
  async adminSetUser(t, u) { if ((u || '').trim().length < 3) throw Object.assign(new Error('USER_SHORT'), { code: 'USER_SHORT' }); const d = this.db(); d.adminUser = u.trim().toLowerCase(); this.put(d); },
  async adminForget() {},
  async adminSetPass(t, p, o) { const d = this.db(); if (d.admin !== await hash(o || '')) return { error: 'PASS_WRONG' }; d.admin = await hash(p); this.put(d); },
  async adminKids() {
    const d = this.db();
    return d.kids.map(k => { const L = Object.values(d.prog[k.id] || {}).filter(x => x.ok), b = this.pub(k); return { ...b, pin_changed_at: k.pinAt || null, pin_changed_by: k.pinBy || null, active: k.active !== false, in_race: k.in_race !== false, adjust: k.adjust || [], solved: L.length, today: L.filter(x => ubDay(x.ok) === ubDay(now())).length, stars: L.reduce((a, x) => a + (x.e || 0), b.bonus) }; });
  },
  async adminAction(t, id, a) { const d = this.db(), k = d.kids.find(x => x.id === id); if (a === 'on' || a === 'off') k.active = a === 'on'; this.put(d); },
  async adminStars(t, id, n, note) { const d = this.db(), k = d.kids.find(x => x.id === id); k.adjust = [{ n, note, at: new Date().toISOString() }, ...(k.adjust || [])]; this.put(d); },
  async adminSaveKid(t, k) { const d = this.db(); let x = k.id && d.kids.find(y => y.id === k.id); if (!x) { if (!passOk(k.pin)) throw Object.assign(new Error('PIN_FORMAT'), { code: 'PIN_FORMAT' }); x = { id: uid() }; d.kids.push(x); } x.name = k.name.trim(); x.books = k.books; x.rewards = k.rewards; for (const f of ['role', 'day_limit', 'in_race']) if (f in k) x[f] = k[f]; if (k.pin) { x.pin = await hash(k.pin); x.pinAt = new Date().toISOString(); x.pinBy = 'parent'; } this.put(d); return x.id; },
  async adminDeleteKid(t, id) { const d = this.db(); d.kids = d.kids.filter(k => k.id !== id); delete d.prog[id]; this.put(d); LS.del('mt_p_' + id); LS.del('mt_q_' + id); },
  async adminProgress(t, id) { return this.load('L:' + id); },
  async adminReset(t, id, b) { const d = this.db(), p = d.prog[id] || {}; for (const k of Object.keys(p)) if (!b || k.startsWith(b + '|')) delete p[k]; this.put(d); const c = LS.get('mt_p_' + id, {}); if (b) delete c[b]; LS.set('mt_p_' + id, b ? c : {}); },
  async adminSaveBook(t, b) { const d = this.db(); d.books = d.books.filter(x => x.id !== b.id); d.books.push(b); this.put(d); },
  async adminDeleteBook(t, id) { const d = this.db(); d.books = d.books.filter(x => x.id !== id); this.put(d); },
  async adminFamily() { return this.db().family || []; },
  async adminSaveFamily(t, id, kids) { const d = this.db(); d.family = (d.family || []).filter(f => f.parent !== id).concat(kids.filter(k => k !== id).map(kid => ({ parent: id, kid }))); this.put(d); },
  mine(t) { const d = this.db(); return d.kids.filter(k => (d.family || []).some(f => 'L:' + f.parent === t && f.kid === k.id)); },
  async familyKids(t) { return this.mine(t).map(k => k.name); },
  async familyReport(t) { return { books: this.db().books, kids: await Promise.all(this.mine(t).map(async k => ({ name: k.name, rows: await this.load('L:' + k.id) }))) }; },
  async adminSetSetting(t, k, v) { const d = this.db(); d.settings[k] = v; this.put(d); }
};
const API = CLOUD ? Cloud : Local;
const ERR = {
  PIN_WRONG: 'Одоогийн нууц үг буруу байна.', SIGNIN_WRONG: 'Нэр эсвэл нууц үг буруу байна. Дахин оролдоорой.', NAME_TAKEN: 'Ийм нэртэй бүртгэл байна. Ялгаатай нэр өгнө үү.', PASS_WRONG: 'Нууц үг буруу байна.', LOGIN_WRONG: 'Нэвтрэх нэр эсвэл нууц үг буруу байна.', USER_SHORT: 'Нэвтрэх нэр дор хаяж 3 тэмдэгт байна.', NO_KID: 'Ийм хүүхэд олдсонгүй.',
  PASS_SHORT: 'Нууц үг дор хаяж 10 тэмдэгт байх ёстой.', PASS_LONG: 'Нууц үг хэт урт байна.', PASS_OLD: 'Одоогийн нууц үгээ оруулна уу.',
  PIN_FORMAT: 'Нууц үг 4 цифр эсвэл 6-40 тэмдэгт байна.', PIN_SAME: 'Шинэ нууц үг хуучнаасаа өөр байх ёстой.', NAME_EMPTY: 'Нэрээ бичнэ үү.',
  NOT_ADMIN: 'Админы нэвтрэлт дууссан байна. Дахин нэвтэрнэ үү.', NO_SESSION: 'Дахин нэвтэрнэ үү.', BOOK_ID: 'Дэвтрийн дугаар буруу.', BAD_VALUE: 'Оруулсан утга буруу байна.', BACKUP_BAD: 'Нөөц файл буруу эсвэл гэмтсэн байна.', PIC_BAD: 'Зураг хэт том эсвэл буруу байна.'
};
const errText = e => { const c = (e && (e.code || e.error || e.message)) || ''; if (c === 'LOCKED') { const m = +e.minutes || 10; return `Олон удаа буруу оруулсан тул ${m > 90 ? Math.ceil(m / 60) + ' цаг' : m + ' минут'} түр хаагдлаа.`; }; return ERR[c] || ('Алдаа гарлаа: ' + c + (navigator.onLine ? '' : ' (интернэт холболтоо шалгана уу)')); };

/* ---------------- Өгөгдөл ---------------- */
const Data = {
  catalog: null, books: {}, settings: {}, custom: [],
  async init() {
    if (this.catalog) return;
    syncClock();
    const [cat, custom, settings] = await Promise.all([
      fetch('data/catalog.json').then(r => r.json()),
      API.customBooks().catch(() => LS.get('mt_custom_cache', [])),
      API.settings().catch(() => LS.get('mt_settings_cache', {}))
    ]);
    LS.set('mt_custom_cache', custom || []); LS.set('mt_settings_cache', settings || {});
    this.custom = custom || []; this.settings = settings || {};
    this.builtin = cat;
    // Хуучин сервер дэвтрийг бүтнээр нь, шинэ сервер зөвхөн товч мэдээллийг (days = тоо) буцаана.
    for (const b of this.custom) if (Array.isArray(b.days) && !this.stale(b)) this.books[b.id] = b;
    this.rebuild();
  },
  // Эцэг эх зассан дэвтэр (ижил id-тай) анхныхаа оронд орно.
  // Сайтын дэвтэр шинэчлэгдэж rev нь өссөн бол санд хадгалсан хуучин хуулбарын зөвхөн зассан хэсгийг шинэ дээр нь тавина.
  stale(c) { const m = this.builtin.find(x => x.id === c.id); return !!m && (m.rev || 0) > (c.rev || 0); },
  rebuild() {
    this.catalog = this.builtin.map(m => { const c = this.custom.find(x => x.id === m.id); if (!c) return m; if (this.stale(c)) return { ...m, title: c.title, custom: true, edited: true, stale: true }; const z = summarize(c); return { ...m, title: z.title, count: z.count, maxStars: z.maxStars, days: z.days, custom: true, edited: true }; })
      .concat(this.custom.filter(c => !this.builtin.some(m => m.id === c.id)).map(b => ({ ...summarize(b), custom: true })));
  },
  token() { return (location.hash.startsWith('#/parent') && Admin.token) || Session.get()?.token || Admin.token; },
  meta(id) { return this.catalog.find(b => b.id === id); },
  file: m => fetch(m.file).then(r => { if (!r.ok) throw new Error('Дэвтэр ачаалж чадсангүй'); return r.json(); }),
  async book(id) {
    if (this.books[id]) return this.books[id];
    const m = this.meta(id); if (!m) throw new Error('Дэвтэр олдсонгүй');
    if (m.custom) { const c = await API.bookGet(this.token(), id); if (!c) throw new Error('Дэвтэр олдсонгүй'); return (this.books[id] = m.stale ? { ...Bank.merge(c, await this.file(m)), sub: m.sub } : c); }
    return (this.books[id] = await this.file(m));
  },
  unlockPct() { const v = this.settings.unlockPct; return v == null ? 70 : +v; },
  // Нэг хүүхэд өдөрт хэдэн шинэ бодлого эхэлж болох вэ. 0 = хязгааргүй. Эхний өдөр (2026-12-22) FREE.
  // Админ тухайн хүүхдэд тусад нь тоо тавьсан бол тэр нь үйлчилнэ.
  baseLimit(kid = Prog.kid) { return +(kid?.day_limit ?? this.settings.dayLimit ?? 100); },
  dayLimit(kid) { const n = this.baseLimit(kid); return n && ubDay(now()) === FIRST_DAY ? Math.max(n, FREE) : n; }
};
function summarize(b) {
  let count = b.count || 0, maxStars = b.maxStars || 0;
  const full = Array.isArray(b.days);
  if (full) { count = 0; maxStars = 0; }
  if (full) b.days.forEach(d => (d.items || []).forEach(it => { if (it.pr) { count++; maxStars += it.pr.stars || 1; } }));
  return { id: b.id, title: b.title, sub: b.sub || '', icon: b.icon || '📘', file: null, color: b.color || '#1d4fc2', group: b.group || 'Нэмэлт', after: b.after || null, count, maxStars, unit: b.unit || 'өдөр', days: full ? b.days.length : (b.days || 0), order: b.order || 100, ...(b.play === 'coach' ? { play: 'coach' } : {}) };
}

/* ---------------- Хамгаалалттай зураг: нэвтэрсэн хүүхэд, эцэг эхэд л ирнэ ---------------- */
const Pics = {
  cache: {},
  html: pid => `<img data-pid="${esc(pid)}" alt="Бодлогын зураг" class="ppic">`,
  async fill(root) {
    const els = $$('img[data-pid]', root).filter(e => !e.src);
    const need = [...new Set(els.map(e => e.dataset.pid))].filter(i => !this.cache[i]);
    try { for (let i = 0; i < need.length; i += 20) Object.assign(this.cache, await API.picsGet(Data.token(), need.slice(i, i + 20))); }
    catch (e) { els.forEach(x => { x.alt = 'Зураг ачаалж чадсангүй. Интернэтээ шалгаад дахин нээгээрэй.'; }); return; }
    els.forEach(e => { const u = this.cache[e.dataset.pid]; if (u) e.src = u; else e.alt = 'Зураг олдсонгүй.'; });
  }
};
const picHtml = pr => pr.pid ? Pics.html(pr.pid) : (pr.pic || '');

/* ---------------- Өдрийн хязгаар, алдаагаа засах ---------------- */
// Төхөөрөмжийн цагийг урагшлуулж шинэ өдөр эхлүүлэхээс сэргийлж, сайтын цагтай тулгана.
let skew = 0;
const now = () => Date.now() + skew;
const syncClock = () => fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(r => {
  const d = Date.parse(r.headers.get('date')) + (+r.headers.get('age') || 0) * 1000 - Date.now(); skew = Math.abs(d) > 15 * 6e4 ? d : 0;
}).catch(() => {});
const ubDay = t => Math.floor((t + 8 * 36e5) / 864e5); // Улаанбаатарын өдөр (UTC+8)
const FIRST_DAY = ubDay(Date.UTC(2026, 11, 22));
// Онол унших, жишээ харах нь бодлого эхэлсэнд тооцогдохгүй.
const began = d => !!(d && (d.ok || d.w || d.h || d.v || d.pk));
// s: анх оролдсон цаг. Хуучин бичлэгт байхгүй тул бусад цагаас нь тооцно.
const startOf = d => { if (d.s) return d.s; const L = [d.ok, d.h, d.v, (d.at || [])[0]].filter(Boolean); return L.length ? Math.min(...L) : d.f || d.u || 0; };
// Хүүхэд бүрийн эхний FREE бодлого өдрийн хязгааргүй, түүнээс хойш өдөрт dayLimit.
const FREE = 500;
const TEST = 'dtest'; // өдрийн шалгалтын явц: шинэ бодлогын тоонд орохгүй
// Англи хэл: өдрийн хязгаар үйлчлэхгүй, хязгаарт ч, эхний FREE-д ч тоологдохгүй. Зугааны булан нээх тоонд орно. Шинэ англи дэвтрийн id-г энд нэмнэ.
const ENGLISH = ['c_ebe9', 'words', 'easy300', 'talk100'], limited = b => b !== TEST && !ENGLISH.includes(b);
function allUsed(all) { let n = 0; for (const b in all) if (limited(b)) for (const i in all[b]) if (began(all[b][i])) n += i.startsWith('max-') ? +all[b][i].n || 0 : 1; return n; }
const freeLeft = () => Math.max(0, FREE - allUsed(Prog.data));
const overUsed = () => Math.min(dayUsed(Prog.data), Math.max(0, allUsed(Prog.data) - FREE)); // өнөөдөр чөлөөт тооноос цааш эхэлсэн нь
// has: ямар дэвтрийг тоолох. dayUsed хязгаарт орох нь, dayDid өнөөдөр эхэлсэн бүгд (англи хэл орно).
function dayUsed(all, has = limited) {
  const t = ubDay(now()); let n = 0;
  for (const b in all) if (has(b)) for (const i in all[b]) { const d = all[b][i]; if (began(d) && ubDay(startOf(d)) === t) n += i.startsWith('max-') ? +d.n || 0 : 1; }
  return n;
}
const dayDid = all => dayUsed(all, b => b !== TEST);
// Эхний өдөр нийт n (FREE): чөлөөт бодлогоо дуусгасан хүүхдэд дахин n нэмж өгөхгүй.
const dayLeft = () => { const n = Data.dayLimit(), first = ubDay(now()) === FIRST_DAY; return n ? Math.max(0, first ? n - dayUsed(Prog.data) : 0, freeLeft() || (first ? 0 : n - overUsed())) : Infinity; };
// Эхэлсэн бодлогыг хэзээ ч үргэлжлүүлж болно. Дуусдаггүй сорил (max-) бүр шинэ бодлого.
const may = (b, i) => ENGLISH.includes(b) || (!i.startsWith('max-') && began(Prog.get(b, i))) || dayLeft() > 0;
const fullText = () => `Өнөөдрийн ${Data.dayLimit()} шинэ бодлогоо бодож дууслаа. Маргааш шинэ бодлого нээгдэнэ. Англи хэл хязгааргүй хэвээр. Алдаагаа засаж од нэмээрэй, эсвэл Зугааны буланд тоглоорой!`;
const fullHtml = back => `<main class="wrap"><section class="panel center dayfull"><div class="hero-leo">${LEO}</div><h2>Өнөөдөр мундаг ажиллалаа!</h2><p>${fullText()}</p><p><a class="btn pri" href="#/fix">📝 Өнөөдрийн алдсан бүх бодлогууд</a> <a class="btn ok" href="#/fun">🎡 Зугааны булан</a> <a class="btn" href="${esc(back)}">Буцах</a></p></section></main>`;
// Алдсан, сэжүүр эсвэл бодолт харсан бодлогыг хэсэг хугацааны дараа алдаагүй дахин бодвол алдсан одны тал нь буцаж ирнэ (нэг удаа).
const FIX_WAIT = 10 * 6e4;
const fixGain = (d, stars, whole) => { if (!d || !d.ok || d.r) return 0; const g = Math.max(0, stars - (d.e || 0)) / 2; return whole ? Math.ceil(g) : g; };
// Зугааны булан (js/fun.js): өнөөдөр need() шинэ бодлого эхэлсэн, эсвэл өдрийн тоогоо дуусгасан хүүхдэд шөнийн 12 хүртэл нээлттэй.
// Эхний FREE бодлогоо дуусгаагүй, хязгааргүй хүүхдэд ч мөн адил тоо үйлчилнэ.
const FunDay = {
  need: () => Data.baseLimit() || 100,
  open: () => dayDid(Prog.data) >= FunDay.need() || dayLeft() === 0,
  btn: () => FunDay.open() ? homeBar('pur funbtn', '#/fun', '🎡', '<b>Зугааны булан</b><small>Нээлттэй!</small>', 'Тоглох ▶') : homeBar('funbtn shut', '#/fun', '🔒', `<b>Зугааны булан</b><small>Өнөөдөр ${Math.min(dayDid(Prog.data), FunDay.need())} / ${FunDay.need()} бодлого</small>`)
};
const slipped = d => !!(d && (d.w || d.h || d.v && d.self == null || d.self === 0));
const needFix = d => !!(d && d.ok && !d.r && slipped(d)); // нэг од бодлогод нэмэх од гарахгүй ч дахин бодож засна
const slipToday = d => [d.ok, d.h, d.v, ...(d.at || []).slice(-1), startOf(d)].some(t => t && ubDay(t) === ubDay(now()));
const fixWait = d => Math.max(0, Math.ceil((Math.max(d.ok, d.rt || 0) + FIX_WAIT - Date.now()) / 6e4)); // үлдсэн минут
function mend(b, i, stars, clean, whole) {
  const d = Prog.get(b, i), g = fixGain(d, stars, whole); if (!needFix(d)) return 0;
  if (!clean) { Prog.set(b, i, { ...d, rt: Date.now() }); return 0; }
  if (fixWait(d)) return 0;
  Prog.set(b, i, { ...d, e: (d.e || 0) + g, r: Date.now() }); return g;
}
// Нэг бодлогын нийт алдсан, зөв бодсон тоо. rw, rn: дахин бодоход алдсан, зөв бодсон нь (хуучин бичлэгт байхгүй бол rt, r-ээс нь тооцно). Од, тайлангийн алдаанд (w) нөлөөлөхгүй.
const redoCnt = p => ({ bad: p?.rw ?? (p?.rt ? 1 : 0), good: p?.rn ?? (p?.r ? 1 : 0) });
const triesOf = p => { const c = redoCnt(p); return { bad: (p?.w || 0) + (p?.self === 0 ? 1 : 0) + c.bad, good: (p?.ok && p.self !== 0 ? 1 : 0) + c.good }; };
const cntHtml = p => { const c = triesOf(p); return c.bad || c.good ? `<span class="cnt" role="img" title="Алдсан ${c.bad}, зөв ${c.good}" aria-label="Алдсан ${c.bad}, зөв ${c.good}"><i>✗${c.bad}</i> <b>✓${c.good}</b></span>` : ''; };
function tally(b, i, good) { const d = Prog.get(b, i), c = redoCnt(d); c[good ? 'good' : 'bad']++; Prog.set(b, i, { ...d, rw: c.bad, rn: c.good }); }
function giftToast(before) { const after = myTotal(), r = (Prog.kid.rewards || []).filter(x => before < x.stars && after >= x.stars); if (r.length) toast('🎁 ' + r.map(x => x.text).join(', '), 5000); }
// Тоглоомын хэсгүүдэд (little, chess, quest) өгөх нийтлэг функцүүд
const rules = (id, whole) => ({ limitNote: () => { const n = Data.baseLimit(); return n && limited(id) ? `Хүүхэд бүрийн эхний ${FREE} даалгавар хязгааргүй, түүнээс хойш өдөрт ${n} шинэ даалгавар нээгдэнэ. Алдаагаа засах нь үүнд орохгүй.` : ''; }, may: k => may(id, k), full: fullHtml, canFix: (k, stars) => { const d = Prog.get(id, k); return needFix(d) && !fixWait(d) ? (slipToday(d) ? 2 : 1) : 0; }, mend(k, stars, clean) { const before = myTotal(), g = mend(id, k, stars, clean, whole); if (g) giftToast(before); return g; } });

/* ---------------- «Гацлаа»: төстэй бодлогыг алхам алхмаар заана, од хасахгүй ---------------- */
// Заавар: data/help/<дэвтэр>.json = {түлхүүр: [асуулт, [алхам…], хариу, зураг?]}. Заавар бичээгүй бодлогод дэвтрийн төстэй жишээг (ex) хэрэглэнэ.
// Явцад: gk нээсэн цагууд, gd алдсаныхаа дараа нээж дуустал үзсэн цаг, gb нэмэлт од авсан цаг.
// Амьд AI нэмэх бол of()-той ижил бүтэцтэй заавар буцаахад л хангалттай.
const Help = {
  books: {}, open: {}, GIFT: 0.1, MAX: 20,
  async load(id) {
    const m = Data.meta(id); if (!m || !m.help || this.books[id]) return;
    try {
      const get = f => fetch(f).then(r => { if (!r.ok) throw 0; return r.json(); }), H = await get(`data/help/${id}.json`);
      // Админ дэвтрийг өөрчилсөн бол асуулт нь хэвээр үлдсэн бодлогын зааврыг л үлдээнэ
      if (m.custom) {
        const at = b => Object.fromEntries(b.days.flatMap(d => d.items.map((it, k) => [ikey(d, it, k), it.pr?.q]))), a = at(await get(m.file)), b = at(await Data.book(id));
        for (const k in H) if (a[k] !== b[k]) delete H[k];
      }
      this.books[id] = H;
    } catch (e) { /* заавар ачаалагдаагүй бол товч гарахгүй, бодлого хэвээр ажиллана */ }
  },
  of(id, key, it) {
    const h = it.help || this.books[id]?.[key]; if (h) return { q: h[0], steps: h[1], ans: h[2], pic: h[3] || '' };
    const ex = it.ex; if (!ex || !ex.q || !ex.sol) return null;
    const steps = /<p[ >]/.test(ex.sol) ? ex.sol.split(/(?=<p[ >])/).filter(s => strip(s)) : [ex.sol];
    return { q: ex.q, steps, ans: '', pic: ex.pic || '' };
  },
  put(id, key, f) { const p = { ...(Prog.get(id, key) || {}) }; f(p); Prog.set(id, key, p); },
  // el дотор товч, дарвал алхамтай заавар. back: бодлого руугаа буцах
  mount(el, id, key, it, back) {
    const L = el && this.of(id, key, it); if (!L) return;
    if (DayTest.hides(id, key)) { el.innerHTML = '<p class="hint">🎯 Энэ бодлогын заавар өнөөдрийн шалгалтад чинь орсон тул шалгалтаа дуусгасны дараа нээгдэнэ.</p>'; el.onclick = null; return; }
    const rk = id + '|' + key, n = L.steps.length, again = () => this.mount(el, id, key, it, back), s = this.open[rk];
    if (!s) {
      el.innerHTML = '<button class="solbtn gzbtn" data-g="open">🆘 Гацлаа <span class="free">од хасагдахгүй</span></button>';
    } else {
      const end = s.n >= n;
      el.innerHTML = `<section class="gz" aria-label="Төстэй бодлогын заавар"><div class="gzh"><b tabindex="-1">🆘 Хамтдаа төстэйг нь бодъё</b><button data-g="close" aria-label="Зааврыг хаах">✕</button></div>
        <p class="q">${L.q}</p>${L.pic ? `<div class="pic">${L.pic}</div>` : ''}<ol aria-live="polite">${L.steps.slice(0, s.n).map(t => `<li>${t}</li>`).join('')}</ol>
        ${end ? `${L.ans ? `<p class="gza">✔ Хариу: ${L.ans}</p>` : ''}<p>Чиний бодлого яг ийм аргаар бодогдоно. Одоо өөрөө хийгээд үзээрэй!</p><button class="btn pri" data-g="back">Одоо өөрийнхөө бодлогыг бодъё ▶</button>`
          : `<button class="btn pri" data-g="next">${s.n ? `Дараагийн алхам ▶ <small>${s.n} / ${n}</small>` : 'Эхний алхмыг харъя ▶'}</button>`}</section>`;
    }
    el.onclick = e => {
      const a = e.target.closest('[data-g]')?.dataset.g; if (!a) return;
      if (a === 'open') {
        const p = Prog.get(id, key) || {}; this.open[rk] = { n: 0, tried: !!(p.w && !p.ok) };
        this.put(id, key, p => { p.gk = [...(p.gk || []), now()].slice(-20); });
      } else if (a === 'next') {
        if (++s.n >= n && s.tried && !(Prog.get(id, key) || {}).ok) this.put(id, key, p => { p.gd = now(); });
      } else delete this.open[rk];
      again();
      if (a === 'back') back(); else el.querySelector(a === 'open' ? '.gzh b' : '[data-g]:not([data-g=close])')?.focus({ preventScroll: a !== 'open' });
    };
  },
  giftsToday() { const t = ubDay(now()); let n = 0; for (const b in Prog.data) for (const i in Prog.data[b]) { const g = Prog.data[b][i].gb; if (g && ubDay(g) === t) n++; } return n; },
  // Алдсаныхаа дараа зааврыг дуустал үзээд өөрөө зөв бодвол +0.1. Нэг одтой бодлогод алдах нь од хасдаггүй тул өгөхгүй: эс бөгөөс зориуд алдах нь ашигтай болно.
  gift(p, stars) { if (p.gd && !p.gb && !p.v && p.w && stars > 1 && this.giftsToday() < this.MAX) { p.gb = now(); p.e += this.GIFT; } return p; }
};
const GIFT_TXT = 'Зааврыг үзээд өөрөө бодлоо! +0.1 ⭐';

/* ---------------- Хүүхдийн явц ---------------- */
const Prog = {
  kid: null, token: null, data: {}, q: {}, timer: null, state: 'ok', synced: false,
  init(kid, token) { Spent.acc = 0; this.synced = false; for (const k in REDO) delete REDO[k]; Help.open = {}; this.kid = kid; this.token = token; this.data = LS.get('mt_p_' + kid.id, {}); this.q = LS.get('mt_q_' + kid.id, {}); },
  get(b, i) { return (this.data[b] || {})[i]; },
  set(b, i, v) {
    const old = this.get(b, i), fresh = b !== TEST && began(v) && !began(old), wasFree = fresh && freeLeft() > 0, shut = !FunDay.open(); if (began(v) && !(began(old) && v.s)) v.s = began(old) ? startOf(old) : now();
    v.u = now(); (this.data[b] || (this.data[b] = {}))[i] = v; if (fresh && limited(b)) limitNotice(wasFree); if (shut && FunDay.open() && (dayLeft() || littleOnly())) setTimeout(() => toast('🎡 Зугааны булан нээгдлээ! 🎉', 7000), 2600);
    LS.set('mt_p_' + this.kid.id, this.data); this.q[b + '|' + i] = 1; LS.set('mt_q_' + this.kid.id, this.q);
    clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 600);
  },
  async pull() {
    const rows = await API.load(this.token);
    for (const r of rows || []) {
      const loc = this.get(r.book, r.item);
      // Серверт бодсон, энд бодоогүй бол бодсоныг нь үлдээнэ
      if (!loc || (r.data.ok && !loc.ok) || ((r.data.u || 0) >= (loc.u || 0) && !(loc.ok && !r.data.ok))) (this.data[r.book] || (this.data[r.book] = {}))[r.item] = r.data;
      else this.q[r.book + '|' + r.item] = 1;
    }
    const on = new Set((rows || []).map(r => r.book + '|' + r.item)), rs = this.kid.resets || {};
    for (const b in this.data) for (const i in this.data[b]) if (!on.has(b + '|' + i)) {
      // Админ арилгасан явц энэ төхөөрөмжөөс буцаж орохгүй
      if ((this.data[b][i].u || 0) < Math.max(rs['*'] || 0, rs[b] || 0)) { delete this.data[b][i]; delete this.q[b + '|' + i]; }
      else this.q[b + '|' + i] = 1;
    }
    LS.set('mt_p_' + this.kid.id, this.data); LS.set('mt_q_' + this.kid.id, this.q);
    this.synced = true;
    this.flush();
  },
  async flush() {
    const keys = Object.keys(this.q); if (!keys.length || !this.token) return;
    const rows = keys.slice(0, 400).map(k => { const i = k.indexOf('|'), b = k.slice(0, i), it = k.slice(i + 1); return { book: b, item: it, data: this.get(b, it) }; }).filter(r => r.data);
    const sent = rows.map(r => [r.book + '|' + r.item, r.data.u]);
    try {
      await API.save(this.token, rows);
      sent.forEach(([k, u]) => { const i = k.indexOf('|'); const d = this.get(k.slice(0, i), k.slice(i + 1)); if (!d || d.u === u) delete this.q[k]; });
      LS.set('mt_q_' + this.kid.id, this.q); this.setState('ok');
      if (Object.keys(this.q).length) this.flush();
    } catch (e) {
      this.setState('off');
      if (e.code === 'NO_SESSION') return this.signedOut();
      clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 20000);
    }
  },
  // Админ гаргасан бол нээлттэй хуудас өөрөө нэвтрэх хэсэг рүү шилжинэ. Илгээгээгүй явц (mt_q_) энэ төхөөрөмжид үлдэж, дахин ороход илгээгдэнэ.
  signedOut() {
    clearTimeout(this.timer); const mine = Session.get()?.token === this.token; this.token = null;
    if (mine) Session.clear(); // өөр цонхонд шинээр нэвтэрсэн бол түүнийг нь хөндөхгүй
    toast('Нэвтрэлт дууссан байна. Нэр, нууц үгээрээ дахин орно уу, бодсон бодлого чинь хадгалагдсан.', 5000);
    setTimeout(() => { history.replaceState(null, '', location.pathname + '#/'); location.reload(); }, 2500);
  },
  // Бодлого бодоогүй сууж байсан ч минут тутам шалгана
  async alive() {
    if (!this.token || !this.kid || document.hidden || !navigator.onLine) return;
    const t = this.token; try { await API.me(t); } catch (e) { if (e.code === 'NO_SESSION' && this.token === t) this.signedOut(); }
  },
  setState(s) { this.state = s; const el = $('#sync'); if (el) el.textContent = s === 'ok' ? '' : 'Офлайн: дараа хадгална'; },
  bookStars(b) { let s = 0; for (const i in this.data[b] || {}) s += earned(this.data[b][i]); return s; },
  bookSolved(b) { let s = 0; for (const i in this.data[b] || {}) if (this.data[b][i].ok) s++; return s; },
  total(books) { return books.reduce((s, b) => s + this.bookStars(b), 0); }
};
window.addEventListener('online', () => Prog.flush());
setInterval(() => Prog.alive(), 6e4);
// Зарцуулсан цаг: хуудас ил, сүүлийн 5 минутад дэлгэц, гар хөдөлсөн үед л тоолно (цаасан дээр бодох хугацаа багтана).
// Явцын хамт "ztime" дэвтэрт өдөр, төхөөрөмж тус бүр нэг мөрөөр хадгална: {t: мс}. Од, бодлогын тоонд орохгүй.
const Spent = {
  BOOK: 'ztime', IDLE: 5 * 6e4, last: Date.now(), tick: Date.now(), acc: 0,
  id() { let v = LS.get('mt_tid', ''); if (!v) LS.set('mt_tid', v = Math.random().toString(36).slice(2, 8)); return v; },
  step() {
    const t = Date.now(), d = t - this.tick; this.tick = t;
    if (!document.hidden && Prog.token && Prog.kid && !/^#\/(parent|fun)/.test(location.hash) && d > 0 && t - this.last < this.IDLE) this.acc += Math.min(d, 3e4);
    if (this.acc >= 6e4) this.save();
  },
  save() {
    if (this.acc < 5000 || !Prog.token || !Prog.kid) return;
    const k = new Date(ubDay(now()) * 864e5).toISOString().slice(0, 10).replace(/-/g, '') + '-' + this.id();
    const had = Math.max(Prog.get(this.BOOK, k)?.t || 0, LS.get('mt_p_' + Prog.kid.id, {})[this.BOOK]?.[k]?.t || 0);
    Prog.set(this.BOOK, k, { t: had + Math.round(this.acc) }); this.acc = 0;
  }
};
['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'].forEach(e => window.addEventListener(e, () => { Spent.last = Date.now(); }, { passive: true, capture: true }));
setInterval(() => Spent.step(), 15e3);
document.addEventListener('visibilitychange', () => { if (document.hidden) { Spent.step(); Spent.save(); } else { Spent.tick = Spent.last = Date.now(); } });
const earned = d => (d && d.ok ? (d.e || 0) : 0);
// Од: нэг дор зөв = бүтэн; буруу бүрд −1 (хамгийн багадаа 1); бодолт харсан бол хагас.
const calcE = (stars, p) => { const base = Math.max(1, stars - (p.w || 0)); return p.v ? base / 2 : p.h ? base * 0.75 : base; };
const fmtN = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtS(Math.abs(n));
// Цуглуулсан од: хаа сайгүй бүхлээр, доош нь (самбартай ижил, босгоос түрүүлж харагдахгүй). Хадгалсан од бутархайтайгаа. Нэг бодлогын авах, хасагдах од fmtS-ээр яг хэвээрээ гарна.
const whole = n => Math.floor(n + 1e-6), fmtT = n => String(whole(n));
const fmtS = n => (Math.round(n * 100) / 100).toString().replace('.', ',');
function wrongList(pr, p) {
  if (!p || !p.a) return [];
  return p.a.map((v, n) => {
    let t = '';
    if (typeof v === 'string' && v.includes(':')) { const [jx, i] = v.split(':').map(Number), pt = (pr.parts || [])[jx]; t = pt ? (pt.label ? pt.label + ' ' : '') + strip(pt.choices[i] || '') : ''; }
    else t = Typed.on(pr) && p.ty ? p.ty[n] || '' : strip(pr.choices ? pr.choices[v] || '' : '');
    return t + (p.at && p.at[n] ? ' (' + fmtTime(p.at[n]) + ')' : '');
  });
}
// Хүүхдийн төхөөрөмжөөс ирсэн явцад тоо, хариултын дугаараас өөр зүйл байвал тайланд гаргахгүй.
function cleanP(d) {
  const o = {};
  for (const k in d || {}) {
    const v = d[k];
    if (['a', 'at', 'xv', 'th', 'gk', 'tq', 'tx', 'tp', 'tt', 'ta'].includes(k)) { if (Array.isArray(v)) o[k] = v.filter(x => typeof x === 'number' || (typeof x === 'string' && /^\d+:\d+$/.test(x))); }
    else if (k === 'ty') { if (Array.isArray(v)) o.ty = v.filter(x => typeof x === 'string' && x.length < 15 && Typed.val(x) != null); }
    else if (k === 'pk') { if (v && typeof v === 'object') o.pk = Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'number')); }
    else if (typeof v === 'number') o[k] = v;
  }
  return o;
}
function statusOf(d) {
  if (!d) return 'none';
  if (d.ok && d.r) return 'fixed';
  if (d.ok && d.self === 1) return 'self_ok';
  if (d.ok && d.self === 0) return 'self_bad';
  if (d.ok && d.v) return 'withsol';
  if (d.ok && d.h) return 'withhint';
  if (d.ok && d.w) return 'tries';
  if (d.ok) return 'perfect';
  if (d.v) return 'viewed';
  if (d.w) return 'trying';
  return 'none';
}
const STATUS = { perfect: 'Нэг дор зөв', fixed: 'Алдаагаа зассан', tries: 'Оролдлогоор зөв', withsol: 'Бодолт харж бодсон', withhint: 'Сэжүүр авч бодсон', self_ok: 'Зөв бодсон (өөрөө шалгасан)', self_bad: 'Буруу бодсон (өөрөө шалгасан)', viewed: 'Бодолт харсан, хариулаагүй', trying: 'Алдсан, дуусаагүй', none: 'Бодоогүй' };
function streakOf(all) {
  const days = new Set(); for (const b in all) for (const i in all[b]) { const d = all[b][i]; if (d.ok) days.add(new Date(d.ok).toDateString()); }
  let n = 0; const t = new Date(); if (!days.has(t.toDateString())) t.setDate(t.getDate() - 1);
  while (days.has(t.toDateString())) { n++; t.setDate(t.getDate() - 1); }
  return n;
}
function bookOpen(meta, kidBooks, starsOf) {
  const pct = Data.unlockPct(); if (!meta.after || pct <= 0 || !kidBooks.includes(meta.after)) return { open: true };
  const prev = Data.meta(meta.after); if (!prev) return { open: true };
  const have = starsOf(prev.id), need = Math.ceil(prev.maxStars * pct / 100);
  return { open: have >= need, have, need, prev };
}

/* ---------------- Сесс ---------------- */
const Session = {
  get() { return LS.get('mt_session', null); },
  set(s) { LS.set('mt_session', s); },
  clear() { LS.del('mt_session'); }
};
// Энэ төхөөрөмжөөр нэвтэрсэн хүмүүс: гарсны дараа нэрээ дахин бичихгүй, нэг дараад нууц үгээ оруулна.
// Нууц үг хадгалахгүй, зөвхөн 4 оронтой эсэхийг (pin) тэмдэглэнэ.
const Known = {
  all() { const L = LS.get('mt_known', []); return Array.isArray(L) ? L.filter(x => x && x.id && x.name) : []; },
  add(kid, pin) { const L = this.all(), i = L.findIndex(x => x.id === kid.id), e = { id: kid.id, name: kid.name, pin: pin ?? (i < 0 ? true : L[i].pin) }; if (i < 0) L.push(e); else L[i] = e; LS.set('mt_known', L.slice(-12)); },
  clear() { LS.del('mt_known'); }
};
const Admin = { get token() { return SS.get('mt_admin', null); }, set(t) { SS.set('mt_admin', t); }, clear() { SS.del('mt_admin'); } };

/* ---------------- Апп болгож суулгах (#/app) ----------------
   Зөвхөн нэвтэрсэн хүнд: manifest-ийг нэвтэрсний дараа л холбоно, товч нь нүүрэнд гарна. Суулгасан апп нэвтрээгүй бол
   зөвхөн нэвтрэх хэсгийг харуулна. Service worker зориуд байхгүй: файлыг өөрөө хадгалбал хуучин хувилбар дээр үлдээж болно.
   Android-д апп хөтөчтэйгөө нэг санах ойтой. iPhone, iPad-д тусдаа тул нэг удаа дахин нэвтэрч, явцаа серверээс авна. */
const Install = {
  ask: null,
  inApp: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  android: /Android/.test(navigator.userAgent),
  sync(on) {
    const el = $('link[rel=manifest]');
    if (on && !el) document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: 'manifest.webmanifest' }));
    if (!on) { el?.remove(); this.ask = null; }
  },
  can() { return !this.inApp && (this.ios || this.android); },
  btn() { return this.can() && !LS.get('mt_app', 0) ? homeBar('blu', '#/app', '📲', '<b>Апп болгох</b><small>Утас, таблетад</small>', this.ios ? 'Заавар ▶' : 'Суулгах ▶') : ''; },
  done() { LS.set('mt_app', 1); this.ask = null; }
};
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); if (!Session.get() && !Admin.token) return; Install.ask = e; LS.del('mt_app'); if (location.hash === '#/app') viewInstall(); });
window.addEventListener('appinstalled', () => { Install.done(); toast('📲 Апп суулаа! Утасныхаа дэлгэцээс нээгээрэй.', 6000); if (location.hash === '#/app') location.hash = Session.get() ? '#/' : '#/parent'; });
async function viewInstall() {
  document.documentElement.style.setProperty('--band', '#1d4fc2');
  const home = Session.get() ? '#/' : '#/parent', ua = navigator.userAgent, I = Install, steps = L => `<ol class="inst">${L.map(x => `<li><span>${x}</span></li>`).join('')}</ol>`;
  const share = '<svg class="ii" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 9H5v12h14V9h-3M12 15V2M7.5 6.5L12 2l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // iOS 26-аас Safari-гийн Share товч ••• цэсэнд орсон. Шинэ Safari iOS-ийн хувилбараа нуудаг тул Version-оор нь ялгана.
  const other = /CriOS|FxiOS|EdgiOS/.test(ua), pad = !/iPhone|iPod/.test(ua), dots = +(ua.match(/Version\/(\d+)/) || [])[1] >= 26;
  const bar = other || pad ? '' : `<div class="sbar" aria-hidden="true"><small>Safari-гийн доод мөр</small><div>${dots ? '<i>‹</i><em>learnod.club</em><b>•••</b>' : `<i>‹</i><i>›</i><b>${share}</b><i>▢</i><i>▢</i>`}</div></div>`;
  let h;
  if (I.inApp) h = '<p>Та аппыг аль хэдийн нээсэн байна. 🎉</p>';
  else if (/FBAN|FBAV|FB_IAB|Messenger|Instagram|; wv\)/.test(ua)) h = `<p>Энэ цонхноос суулгах боломжгүй.</p>${steps([`<b>${I.ios ? 'Safari' : 'Chrome'}</b> хөтчөө нээнэ.`, '<b>learnod.club</b> гэж бичээд нэвтэрнэ.', 'Нүүр хуудасны <b>📲 Апп болгох</b> товчийг дахин дарна.'])}`;
  else if (I.ios) h = `<p>iPhone, iPad дээр апп болгохыг ${other ? 'хөтчийн' : 'Safari-гийн'} өөрийнх нь цэснээс хийнэ. Энэ хуудсан дээрээ байгаад дараах 4 алхмыг дагаарай.</p>${bar}` + steps([
    other ? `Хаягийн мөрний хажуугийн эсвэл хөтчийн цэсэн дэх <b>Share</b> ${share} дарна.` : pad ? `Дэлгэцийн баруун дээд талын <b>Share</b> ${share} дарна.` : dots ? `Дэлгэцийн доод талын <b>•••</b> дараад <b>Share</b> ${share} сонгоно. ${share} шууд харагдаж байвал түүнийг дарна.` : `Дэлгэцийн доод талын дунд байгаа <b>Share</b> ${share} дарна. Доод мөр харагдахгүй бол хуудсыг бага зэрэг доош татаарай.`,
    'Гарч ирсэн жагсаалтыг доош гүйлгээд <b>Add to Home Screen</b> (Нүүр дэлгэцэд нэмэх) сонгоно. Харагдахгүй бол <b>View More</b> дарна.',
    '<b>Open as Web App</b> гэж гарвал асаалттай үлдээгээд <b>Add</b> дарна.',
    'Дэлгэц дээрх шинэ ⭐ дүрсээр нээгээд <b>нэр, нууц үгээрээ нэг удаа</b> нэвтэрнэ.'
  ]) + '<p class="hint">Од, бодсон бодлого чинь апп дээр хэвээрээ гарч ирнэ. Зугааны булангийн зураг, рекорд, дуусаагүй тоглоом л энэ хөтөч дээр үлдэнэ.</p>';
  else {
    const man = steps(['Хөтчийн <b>⋮</b> (эсвэл <b>≡</b>) цэсийг нээнэ.', '<b>Install app</b> (Апп суулгах) эсвэл <b>Add to Home screen</b> (Нүүр дэлгэцэд нэмэх) сонгоно.', '<b>Install</b> дарна. Дэлгэц дээр ⭐ дүрс гарч ирнэ.']);
    h = I.ask ? `<p>Доорх товчийг дараад, гарч ирэх цонхонд <b>Install</b> (Суулгах) дарна.</p><button class="btn pri" id="igo">📲 Суулгах</button><details><summary>Болохгүй байна уу?</summary>${man}</details>` : man;
    h += '<p class="hint">Дахин нэвтрэх шаардлагагүй. Од, бодсон бодлого чинь хэвээрээ.</p>';
  }
  app.innerHTML = topBar(`<a class="pill" href="${home}">Буцах</a>`) + `<main class="wrap"><section class="panel instp"><h2>📲 Апп болгож суулгах</h2><p class="err" id="iq" role="status"></p>${h}</section>
    ${I.can() ? '<p class="center"><button class="linkb" id="ihide">Суулгачихсан, нүүрний товчийг нуух</button></p>' : ''}</main>`;
  if ($('#ihide')) $('#ihide').onclick = () => { I.done(); location.hash = home; };
  if ($('#igo')) $('#igo').onclick = async () => {
    const e = I.ask; if (!e) return; I.ask = null; // нэг удаа л дуудаж болно
    try { await e.prompt(); await e.userChoice; } catch (x) { /* доорх зааврыг үзүүлнэ */ }
    if (location.hash === '#/app' && !I.ask) viewInstall();
  };
  // Илгээгээгүй явц байвал апп руу шилжихээс өмнө серверт хадгална
  await Prog.flush();
  if ($('#iq') && Object.keys(Prog.q).length) $('#iq').textContent = 'Бодсон бодлогын чинь зарим нь хараахан хадгалагдаагүй байна. Интернэтээ шалгаад, энэ хуудсыг дахин нээгээд дараа нь суулгаарай.';
}

/* ---------------- Чиглүүлэгч ---------------- */
async function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean); $('.rkup')?.remove(); $('.rulepop')?.remove();
  try {
    await Data.init();
    if (!QUEST[parts[0]]) window.Quest?.stop();
    if (parts[0] !== 'chess') window.ChessUI?.stop();
    if (parts[0] !== 'talk') window.TalkUI?.stop();
    if (parts[0] !== 'coach') window.CoachUI?.stop();
    window.Fun?.stop(); window.DTest?.view.leave(); window.WordsUI?.stop();
    Install.sync(!!(Session.get() || Admin.token));
    if (parts[0] === 'parent') { window.Little?.stop(); return await Parent.route(parts.slice(1)); }
    if (parts[0] === 'app' && !Session.get() && Admin.token) { window.Little?.stop(); return await viewInstall(); }
    const s = Session.get(), little = parts[0] === 'little' && !(Install.inApp && !Session.get());
    if (!little) window.Little?.stop();
    if (!s) return little ? await viewLittle(parts.slice(1)) : QUEST[parts[0]] && Admin.token ? await viewQuest(parts[0], parts.slice(1)) : parts[0] === 'fun' && Admin.token ? await viewFun(parts.slice(1)) : WORDS[parts[0]] && Admin.token ? await viewWords(parts[0], parts.slice(1)) : await viewLogin();
    if (!Prog.kid || Prog.kid.id !== s.kid.id) { Prog.init(s.kid, s.token); refreshMe(); }
    if (little) return await viewLittle(parts.slice(1));
    if (parts[0] === 'family') return await viewFamily();
    if (parts[0] === 'chess') return await viewChess(parts.slice(1));
    if (parts[0] === 'talk') return await viewTalk(parts.slice(1));
    if (parts[0] === 'coach') return await viewCoach(parts.slice(1));
    if (parts[0] === 'fun') return await viewFun(parts.slice(1));
    if (WORDS[parts[0]]) return await viewWords(parts[0], parts.slice(1));
    if (parts[0] === 'b' && parts[1]) return await viewBook(parts[1], parts[2] ? +parts[2] : null, parts[3] != null ? +parts[3] : null);
    if (QUEST[parts[0]]) return await viewQuest(parts[0], parts.slice(1));
    if (parts[0] === 'find') return await viewFind();
    if (parts[0] === 'fix') return await viewFix();
    if (parts[0] === 'test') return await viewTest();
    if (parts[0] === 'app') return await viewInstall();
    return viewHome();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="login"><h1>Уучлаарай</h1><p class="center">${esc(errText(e))}</p><p class="center"><button class="btn pri" data-reload="1">Дахин ачаалах</button></p></div>`;
  }
}
async function refreshMe() {
  const s = Session.get(); if (!s) return;
  try {
    const me = await API.me(s.token); s.kid = me; Session.set(s); Known.add(me); Prog.kid = me;
    await Prog.pull();
    if (!/^#\/(b|parent|little|chess|coach|talk|quest|eq|words|easy|fun|find|fix|family|test|app)(\/|$)/.test(location.hash)) viewHome();
    else if (location.hash.startsWith('#/b/')) updateBookScore();
    else if (/^#\/(little|chess|coach|talk|quest|eq|words|easy|fun)\/?$/.test(location.hash)) route();
  } catch (e) {
    if (e.code === 'NO_SESSION') { Session.clear(); Install.sync(false); Prog.kid = null; toast('Дахин нэвтэрнэ үү.'); route(); }
    else Prog.setState('off');
  }
}
window.addEventListener('hashchange', route);

/* ---------------- Шинэ хувилбар ----------------
   Хөтөч файлуудыг 10 минут санадаг. Сайт шинэчлэгдсэн бол санасан файлуудыг шинээр татаж, аль нэг нь өөрчлөгдсөн үед
   хуудсыг өөрөө дахин ачаална. Бодлого бодож, юм бичиж байх үед хүлээгээд, нүүр рүү буцахад нь ачаална. */
const Fresh = {
  at: 0, ready: false,
  calm: () => /^(#\/?|#\/(little|chess|talk|quest|eq|words|easy|fun)\/?|#\/family\/?|#\/app|#\/parent(\/(home|kids|report|week|bank))?\/?)?$/.test(location.hash) && !document.querySelector('dialog[open],[role=dialog]') && ![...document.querySelectorAll('input,textarea')].some(e => !/^(checkbox|radio|file|hidden)$/.test(e.type) && (e.value !== e.defaultValue || e === document.activeElement)),
  async apply() { if (!this.ready || !this.calm()) return; this.ready = false; if (Prog.kid) await Prog.flush(); location.reload(); },
  async check() {
    if (this.ready) return this.apply();
    if (document.hidden || Date.now() - this.at < 30000) return;
    this.at = Date.now();
    try {
      const page = location.pathname, r = await fetch(page, { method: 'HEAD', cache: 'no-store' }), rel = r.ok && r.headers.get('last-modified');
      if (!rel || rel === LS.get('mt_rel', '')) return;
      await Data.init();
      const own = [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e => e.src || e.href).filter(u => u.startsWith(location.origin + '/'));
      const more = this.files(Data.builtin).map(f => new URL(/\.(js|css)$/.test(f) ? f + VER : f, location.origin + page).href);
      const diff = await Promise.all([...new Set([location.origin + page, ...own, ...more])].map(async u => {
        const old = await fetch(u, { cache: 'only-if-cached', mode: 'same-origin' }).then(x => x.ok ? x.text() : null, () => null);
        if (old == null) return false;
        const now = await fetch(u, { cache: 'reload' }); if (!now.ok) throw new Error(u);
        return await now.text() !== old;
      }));
      LS.set('mt_rel', rel);
      if (LS.get('mt_rel', '') !== rel || !diff.includes(true)) return;
      this.ready = true; await this.apply();
    } catch (e) { /* интернэтгүй: дараа дахин шалгана */ }
  },
  files: cat => [...new Set(['data/catalog.json', 'js/fun.js', 'css/fun.css', 'js/test.js', 'css/test.css', ...DayTest.BOOKS.map(b => `data/test/${b}.json`), ...cat.flatMap(b => [b.file, b.help && `data/help/${b.id}.json`, ...(b.play ? [`js/${b.ui || b.play}.js`, `css/${b.ui || b.play}.css`] : [])]).filter(Boolean)])]
};
window.addEventListener('hashchange', () => Fresh.check());
document.addEventListener('visibilitychange', () => Fresh.check());

/* ---------------- IQ тоглоом (5 нас): js/little.js ---------------- */
// Дэвтэр оноосон хүүхэд нэвтэрсэн бол од нь түүнд очиж уралдаанд тооцогдоно. Нэвтрээгүй бол энэ төхөөрөмжид
// хадгалагдаж, дараа нь нэвтрэхэд шилжинэ. Дэвтэр оноогоогүй хүүхдийн тоглосон нь хадгалагдахгүй.
const LITTLE = 'iq5';
// Нийт од: уралдааны самбартай ижил, бодсон бүх дэвтрээр (одоо оноогоогүй болсон дэвтэр ч орно)
const myTotal = () => Math.max(0, Prog.total(Object.keys(Prog.data)) + (Prog.kid?.bonus || 0)); // bonus: админы нэмсэн, хассан од
function rankBar(total) { const r = rankOf(total); return r.next ? `<div class="rkbar" role="img" aria-label="${esc(r.next[1])} цол хүртэл ${fmtT(r.next[0] - whole(total))} од"><i style="width:${(total - r.from) / (r.next[0] - r.from) * 100}%"></i></div>` : ''; }
// Нүүрний товч бүр энэ нэг загвартай (.hbar, css/app.css): өндөр, дүрс, бичвэр, булан, зай нь ижил. Шинэ товчийг үүгээр нэмнэ.
const homeBar = (cls, href, icon, text, right = '') => `<a class="hbar ${cls}" href="${href}"><span class="hi" aria-hidden="true">${icon}</span><span class="ht">${text}</span>${right && `<span class="hgo">${right}</span>`}</a>`;
function rankCard(total, cls = '') {
  const r = rankOf(total);
  return `<section class="rkcard${cls}${r.next ? '' : ' rkmax'}" aria-label="Миний цол"><span class="rkic">${r.icon}</span><div><b>${esc(r.name)}</b>${r.next ? `<div class="rkgo">${rankBar(total)}<span aria-hidden="true">${r.next[2]}</span></div><small>${fmtT(total)} / ${r.next[0]} ⭐<span class="rknx"> · дараагийн цол: ${esc(r.next[1])}</span></small>` : '<small>Хамгийн дээд цол!</small>'}</div></section>`;
}
// Энэ төхөөрөмж дээр баяр хүргээгүй шинэ цол байвал дэлгэцээр дүүрэн харуулна. Хаахад л «үзсэн» гэж тэмдэглэнэ.
function rankParty(then) {
  if (!Prog.kid || $('.rkup')) return false;
  const key = 'mt_rank_' + Prog.kid.id, r = rankOf(myTotal()), seen = LS.get(key, 0);
  if (r.i <= seen) { if (r.i < seen && Prog.synced) LS.set(key, r.i); return false; }
  const el = document.createElement('div'), from = document.activeElement; el.className = 'rkup';
  el.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Шинэ цол: ${esc(r.name)}"><span class="rkic">${r.icon}</span><p>Чиний цол</p><h2>${esc(r.name)}</h2><button aria-label="Үргэлжлүүлэх">▶</button></div>`;
  document.body.append(el); window.Little?.cheer(el);
  const close = () => { LS.set(key, r.i); el.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); if (then) then(); };
  const b = $('button', el); b.onclick = close; b.focus(); el.onkeydown = e => { if (e.key === 'Escape') close(); else if (e.key === 'Tab') e.preventDefault(); };
  return true;
}
const littleOnly = () => { const L = kidBooks(); return L.some(b => b.play === 'little') && L.every(b => b.play === 'little' || b.all); };
const littleTmp = {};
async function viewLittle(parts) {
  window.Little.leo = LEO;
  const kid = Session.get() && Prog.kid;
  if (!kid) return window.Little.view(app, parts, { name: '', home: '#/', get: k => LS.get('mt_little', {})[k], set: (k, v) => { const g = LS.get('mt_little', {}); v.u = Date.now(); g[k] = v; LS.set('mt_little', g); } });
  if (!(kid.books || []).includes(LITTLE)) return window.Little.view(app, parts, { name: '', home: '#/', get: k => littleTmp[k], set: (k, v) => { littleTmp[k] = v; } });
  // Серверийн явцыг татсаны дараа л шилжүүлнэ: өмнө бодсон даалгаврыг хэзээ ч дарж бичихгүй.
  if (Prog.synced) {
    const guest = LS.get('mt_little', {});
    // Өдрийн хязгаараас илүүг нь дараагийн өдөр шилжүүлнэ.
    for (const k in guest) { if (guest[k].ok && !Prog.get(LITTLE, k)?.ok) { if (!may(LITTLE, k)) continue; Prog.set(LITTLE, k, guest[k]); } delete guest[k]; }
    if (Object.keys(guest).length) LS.set('mt_little', guest); else LS.del('mt_little');
  }
  await window.Little.view(app, parts, {
    ...rules(LITTLE, true), name: kid.name, home: littleOnly() ? null : '#/', get: k => Prog.get(LITTLE, k),
    set(k, v) {
      const before = myTotal(); Prog.set(LITTLE, k, v);
      const after = myTotal(), r = (kid.rewards || []).filter(x => before < x.stars && after >= x.stars);
      if (r.length) toast('🎁 ' + r.map(x => x.text).join(', '), 5000);
    },
    total: () => fmtT(myTotal()), rank: () => rankCard(myTotal()), chess: () => { const b = Data.meta('chess'); return b ? `<a class="lt-chess" href="#/chess" aria-label="Шатар"><img src="img/chess/wN.svg?2" width="46" height="46" alt=""><b>Шатар</b><small>${fmtT(Prog.bookStars('chess'))}/${b.maxStars} ⭐</small></a>` : ''; }, talk: () => talkOpen() ? `<a class="lt-chess lt-talk" href="#/talk" aria-label="Англиар ярья"><span aria-hidden="true">💬</span><b>Англи</b><small>${talkN()}/100</small></a>` : '', easy: () => { const b = Data.meta('easy300'); return b ? `<a class="lt-chess lt-easy" href="#/easy" aria-label="${esc(b.title)}"><span aria-hidden="true">🐣</span><b>300 үг</b><small>${Prog.bookSolved(b.id)}/${b.count}</small></a>` : ''; }, fun: FunDay.btn, party: rankParty, race: el => loadBoard(el, Session.get()?.token, kid.id), logout, install: Install.can()
  });
  if (!parts.length && Prog.synced) rankParty();
}

/* ---------------- Шатар: js/chess.js, css/chess.css. Анх нээхэд л ачаална ---------------- */
const chessBtn = () => { const b = Data.meta('chess'); return b ? homeBar('org', '#/chess', '<img src="img/chess/wN.svg?2" width="44" height="44" alt="">', `<b>Шатар</b><small>${fmtT(Prog.bookStars('chess'))} / ${b.maxStars} ⭐</small>`, 'Тоглох ▶') : ''; };
const loadOnce = {};
const need = (tag, attrs) => loadOnce[attrs.src || attrs.href] ||= new Promise((ok, no) => { const el = Object.assign(document.createElement(tag), attrs); if (attrs.src) el.src += VER; else el.href += VER; el.onload = ok; el.onerror = () => { delete loadOnce[attrs.src || attrs.href]; el.remove(); no(new Error('Хэсгийг ачаалж чадсангүй')); }; document.head.append(el); });
async function viewChess(parts) {
  const id = 'chess', kid = Prog.kid, hash = location.hash;
  if (!window.ChessUI) app.innerHTML = '<p class="loading">Ачаалж байна…</p>';
  await Promise.all([need('link', { rel: 'stylesheet', href: 'css/chess.css' }), need('script', { src: 'js/chess.js' })]);
  if (location.hash !== hash) return;
  await window.ChessUI.view(app, parts, {
    ...rules(id), name: kid.name, home: littleOnly() ? '#/little' : '#/', load: () => Data.book(id), calc: calcE, get: k => Prog.get(id, k), party: rankParty,
    set(k, v) {
      const before = myTotal(); Prog.set(id, k, v);
      const after = myTotal(), r = (kid.rewards || []).filter(x => before < x.stars && after >= x.stars);
      if (r.length) toast('🎁 ' + r.map(x => x.text).join(', '), 5000);
    }
  });
}

/* ---------------- Англиар ярья: js/talk.js, css/talk.css. Анх нээхэд л ачаална ---------------- */
const TALK = 'talk100';
const talkN = () => Object.entries(Prog.data[TALK] || {}).filter(([k, p]) => p.ok && !k.endsWith('-b')).length;
const talkOpen = () => mayBook(Prog.kid, Data.meta(TALK));
const talkBtn = () => talkOpen() ? homeBar('grn', '#/talk', '💬', `<b>Англиар ярья</b><small>${talkN()} / 100 асуулт</small>`, 'Ярих ▶') : '';
async function viewTalk(parts) {
  if (!talkOpen()) { location.replace('#/'); return; }
  const kid = Prog.kid, hash = location.hash;
  if (!window.TalkUI) app.innerHTML = '<p class="loading">Ачаалж байна…</p>';
  await Promise.all([need('link', { rel: 'stylesheet', href: 'css/talk.css' }), need('script', { src: 'js/talk.js' })]);
  if (location.hash !== hash) return;
  await window.TalkUI.view(app, parts, {
    ...rules(TALK), name: kid.name, home: littleOnly() ? '#/little' : '#/', load: () => Data.book(TALK), calc: calcE, get: k => Prog.get(TALK, k), party: () => { if (Prog.synced) rankParty(); },
    board: async () => { await Prog.flush(); return API.talkBoard(Session.get()?.token); },
    set(k, v) { const before = myTotal(); Prog.set(TALK, k, v); giftToast(before); }
  });
}

/* ---------------- Хувийн шатрын сургалт: js/coach.js. Агуулга нь баазын «coach» төрлийн дэвтэрт, зөвхөн оноосон бүртгэлд. Одгүй, хязгаарт орохгүй ---------------- */
const coachBook = () => Data.catalog.find(b => b.play === 'coach' && (Prog.kid?.books || []).includes(b.id));
const coachBtn = () => coachBook() ? homeBar('blu', '#/coach', '<img src="img/chess/wN.svg?2" width="44" height="44" alt="">', '<b>Миний шатар</b><small>Хувийн бэлтгэл</small>', 'Нээх ▶') : '';
async function viewCoach(parts) {
  const b = coachBook(), hash = location.hash; if (!b) { location.replace('#/'); return; }
  if (!window.CoachUI) app.innerHTML = '<p class="loading">Ачаалж байна…</p>';
  await Promise.all([need('link', { rel: 'stylesheet', href: 'css/chess.css' }), need('link', { rel: 'stylesheet', href: 'css/coach.css' }), need('script', { src: 'js/chess.js' }), need('script', { src: 'js/coach.js' })]);
  if (location.hash !== hash) return;
  await window.CoachUI.view(app, parts, { load: () => Data.book(b.id), top: topBar('<a class="pill" href="#/">Нүүр</a>'), day: () => ubDay(now()), get: k => Prog.get(b.id, k), set: (k, v) => Prog.set(b.id, k, v), all: () => Prog.data[b.id] || {} });
}

/* ---------------- Зугааны булан: js/fun.js, css/fun.css. Анх нээхэд л ачаална ---------------- */
async function viewFun(parts) {
  const kid = Session.get() && Prog.kid, hash = location.hash, open = !!Admin.token || FunDay.open(); // админ хэзээ ч үзэж болно
  if (parts.length && !open) { location.replace('#/fun'); return; }
  if (!window.Fun) app.innerHTML = '<p class="loading">Ачаалж байна…</p>';
  await Promise.all([need('link', { rel: 'stylesheet', href: 'css/chess.css' }), need('link', { rel: 'stylesheet', href: 'css/fun.css' }), need('script', { src: 'js/chess.js' }), need('script', { src: 'js/fun.js' })]);
  if (location.hash !== hash) return;
  const little = !!kid && littleOnly();
  window.Fun.view(app, parts, { open, used: kid ? dayDid(Prog.data) : 0, need: FunDay.need(), id: kid ? kid.id : 'try', leo: LEO, home: !kid ? '#/parent' : little ? '#/little' : '#/', fix: little ? '#/little/fix' : '#/fix' });
}

/* ---------------- Өдрийн шалгалт: js/test.js, css/test.css, data/test. Анх нээхэд л ачаална ---------------- */
const loadTest = () => Promise.all([need('link', { rel: 'stylesheet', href: 'css/test.css' }), need('script', { src: 'js/test.js' })]);
const DayTest = {
  BOOKS: ['wb1', 'wb2', 'wb3', 'phys7', 'olymp7'],
  id: () => new Date(ubDay(now()) * 864e5).toISOString().slice(0, 10).replace(/-/g, ''),
  row: (part = '') => Prog.get(TEST, DayTest.id() + part), // '-2': зааваргүй шалгалт
  // Анги: админ бүртгэлд нь сонгосон бол тэр (books дотор "g5" гэж хадгална), эс бөгөөс оноосон дэвтрээс нь таамаглана
  GRADES: [4, 5, 6, 7],
  set: kid => +((kid?.books || []).find(x => /^g\d$/.test(x)) || '').slice(1) || 0,
  grade() {
    const g = this.set(Prog.kid); if (g) return g; if (littleOnly()) return 0;
    const ids = kidBooks().map(b => b.id), n = L => L.filter(b => ids.includes(b)).reduce((a, b) => a + 1 + Object.values(Prog.data[b] || {}).filter(began).length, 0);
    const lo = n(['wb1', 'wb2', 'wb3', 'wb4', 'quest4', 'eq4', 'iq34']), mid = n(['iq56']), hi = n(['phys7', 'olymp7', 'iq78']);
    return hi > Math.max(lo, mid) ? 7 : lo ? 4 : mid ? 5 : 0;
  },
  books() { return { 4: ['wb1', 'wb2'], 5: ['wb2', 'wb3'], 6: ['wb3', 'olymp7'], 7: ['olymp7', 'phys7'] }[this.grade()] || []; },
  // Эхэлсэн, дуусгаагүй шалгалтын асуултын «Гацлаа» заавар хариуг нь хэлэх тул түр хаана. tb: (дэвтрийн дугаар)(өдөр 2 орон)(бодлого 3 орон)
  hides(id, key) {
    const n = this.BOOKS.indexOf(id) + 1, [d, k] = key.split('-').map(Number);
    return !!(Prog.kid && n && [this.row(), this.row('-2')].some(r => r?.tb && !r.ok && r.tb.includes(n * 1e5 + d * 1e3 + k)));
  },
  btn() {
    if (!this.books().length) return ''; const a = this.row(), b = this.row('-2'), r = a?.ok ? b : a, g = `${this.grade()}-р анги, `;
    return homeBar(b?.ok ? '' : 'org', '#/test', '🎯', `<b>Шалгалт</b><small>${b?.ok ? `📘 ${a.sc} · ✍️ ${b.sc} оноо` : g + (a?.ok ? '✍️ зааваргүй' : '📘 заавартай')}</small>`, b?.ok ? 'Харах' : r?.tq ? 'Цааш' : 'Эхлэх');
  }
};
async function viewTest() {
  document.documentElement.style.setProperty('--band', '#1d4fc2');
  const hash = location.hash; app.innerHTML = '<p class="loading">Ачаалж байна…</p>';
  await loadTest(); if (location.hash !== hash) return;
  await window.DTest.view.show(app, {
    head: topBar('<a class="pill" href="#/">Буцах</a>'), leo: LEO, ids: DayTest.books(), grade: DayTest.grade(), prog: () => Prog.data, today: DayTest.id, now,
    get: id => Prog.get(TEST, id), set: (id, v) => Prog.set(TEST, id, v), rows: () => Object.entries(Prog.data[TEST] || {}).sort(),
    here: () => location.hash === hash, sync: () => Prog.pull().catch(() => {}),
    done(e) { const after = myTotal(); giftToast(after - e); rankParty(); }
  });
}

function topBar(right = '') {
  return `<div class="top"><div class="wrap"><a class="brand" href="#/"><span class="logo">${STAR}</span><span>${esc(CFG.siteTitle || 'Математикийн аялал')}</span></a>${right}</div></div>`;
}

/* ---------------- Ухааны цамхаг: js/quest.js, css/quest.css. Анх нээхэд л ачаална ---------------- */
// «X-ийг ол» (js/eq.js, css/eq.css, #/eq) мөн энэ дэлгэцийг хэрэглэнэ.
const QUEST = { quest: 'quest4', eq: 'eq4' }, questTmp = {};
const eqBtn = () => { const b = kidBooks().find(x => x.play === 'eq'); return b ? homeBar('blu', '#/eq', '<i class="eqi">X</i>', `<b>${esc(b.title)}</b><small>${fmtT(Prog.bookStars(b.id))} / ${b.maxStars} ⭐</small>`, 'Бодох ▶') : ''; };
// Зөвхөн дэвтэр оноосон хүүхдэд нээгдэнэ. Эцэг эх нэвтэрсэн бол туршиж үзнэ: од, явц хадгалагдахгүй.
async function viewQuest(base, parts) {
  const id = QUEST[base], kid = Session.get() && Prog.kid, mine = !!kid && hasBook(kid, Data.meta(id)), hash = location.hash;
  if (!mine && !Admin.token) { location.hash = '#/'; return; }
  document.documentElement.style.setProperty('--band', '#5b2a86');
  if (!window.Quest || base === 'eq' && !window.Quest.K.eq) app.innerHTML = '<p class="loading">Ачаалж байна…</p>';
  await Promise.all([need('link', { rel: 'stylesheet', href: 'css/quest.css' }), need('script', { src: 'js/quest.js' })]);
  if (base === 'eq') await Promise.all([need('link', { rel: 'stylesheet', href: 'css/eq.css' }), need('script', { src: 'js/eq.js' })]);
  if (location.hash !== hash) return;
  const key = `mt_${base}_` + (mine ? kid.id : 'try');
  await window.Quest.view(app, parts, {
    ...(mine ? rules(id) : {}), base, name: mine ? kid.name : '', home: mine ? '#/' : '#/parent/bank', load: () => Promise.all([Data.book(id), Help.load(id)]).then(r => r[0]), calc: calcE,
    get: k => mine ? Prog.get(id, k) : questTmp[k],
    help: mine ? (el, it, back) => Help.mount(el, id, it.id, it, back) : null, gift: (p, stars) => mine ? Help.gift(p, stars) : p, giftTxt: GIFT_TXT,
    set(k, v) {
      if (!mine) { questTmp[k] = v; return; }
      const before = myTotal(); Prog.set(id, k, v);
      const after = myTotal(), r = (kid.rewards || []).filter(x => before < x.stars && after >= x.stars);
      if (r.length) toast('🎁 ' + r.map(x => x.text).join(', '), 5000);
    },
    // Дуусаагүй даалгаврын байрлал: зөвхөн энэ төхөөрөмжид
    keep(k, v) { const s = LS.get(key, {}); if (v === undefined) return s[k]; if (v === null) delete s[k]; else s[k] = v; LS.set(key, s); },
    party: () => { if (mine) rankParty(); }
  });
}

/* ---------------- Хадаас үг: js/words.js, css/words.css. Анх нээхэд л ачаална ---------------- */
const WORDS = { // зам: ном, гарчгийн доорх мөр, заавар дахь жишээ
  words: { id: 'words', lead: 'Зураг, түүхээр англи үг цээжилнэ. Үг бүр 0,5 ⭐', tip: ['Жишээ нь hazard → «хазаад».', 'нохой хазаад авна, аюул!'] },
  easy: { id: 'easy300', race: true, lead: 'Өдөр тутмын хялбар үгс. Эхний 100 үг 1 ⭐, дараагийн 200 үг 2 ⭐', tip: ['Жишээ нь door → «дор».', 'түлхүүр хаалганы дор байна!'] }
};
const wordsBtn = play => { const b = kidBooks().find(x => x.play === play); return b ? homeBar(play === 'easy' ? 'grn' : 'org', '#/' + play, b.icon, `<b>${esc(b.title)}</b><small>${Prog.bookSolved(b.id)} / ${b.count} англи үг</small>`, 'Цээжлэх ▶') : ''; };
const wordsTmp = {};
// words: Checkpoint English оноосон хүүхдэд ("with"), easy: бүгдэд ("all"). Админ туршиж үзнэ: од, явц хадгалагдахгүй.
async function viewWords(play, parts) {
  const { id, race, ...txt } = WORDS[play], meta = Data.meta(id), kid = Session.get() && Prog.kid, mine = !!kid && kidBooks().some(b => b.id === id), hash = location.hash;
  if (!mine && !Admin.token) { location.hash = '#/'; return; }
  document.documentElement.style.setProperty('--band', '#7c2d12');
  if (!window.WordsUI) app.innerHTML = '<p class="loading">Ачаалж байна…</p>';
  await Promise.all([need('link', { rel: 'stylesheet', href: 'css/words.css' }), need('script', { src: 'js/words.js' })]);
  if (location.hash !== hash) return;
  await window.WordsUI.view(app, parts, {
    may: () => true, ...(mine ? rules(id) : {}), home: !mine ? '#/parent/bank' : littleOnly() ? '#/little' : '#/', load: () => Data.book(id), now, base: '#/' + play, icon: meta.icon, title: meta.title, ...txt, name: mine ? kid.name : '',
    ...(race && mine ? { board: async () => { await Prog.flush(); return API.easyBoard(Session.get()?.token); } } : {}), fmt: fmtS, sayBtn: Say.btn, voice: () => Say.on && !!Say.voice(),
    // Өөрөө дуудах үед хоолойгүй төхөөрөмжид мэдэгдэл гаргахгүй
    say(t) { if (!Say.on || !Say.voice()) return; const b = document.createElement('button'); b.dataset.say = t; Say.play(b); },
    get: k => mine ? Prog.get(id, k) : wordsTmp[id + k],
    set(k, v) { if (!mine) { wordsTmp[id + k] = v; return; } const before = myTotal(); Prog.set(id, k, v); giftToast(before); },
    party: () => { if (mine) rankParty(); }
  });
}

/* ---------------- Нэвтрэх ---------------- */
// Нэг удаа нэр, нууц үгээ бичиж орно, дараа нь «Гарах» дартал нэвтэрсэн хэвээр. Нэрсийн жагсаалт серверээс ирэхгүй.
async function signIn(name, pass) {
  const r = await API.signin(name, pass);
  if (!r || r.error) throw r || new Error('SIGNIN_WRONG');
  Session.set({ token: r.token, kid: r.kid }); Known.add(r.kid, /^\d{4}$/.test(pass)); Prog.init(r.kid, r.token);
  try { await Prog.pull(); } catch (e) {}
  location.hash = '#/'; route();
}
const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
const showPass = '<label class="chk"><input type="checkbox" id="lsee"> Нууц үгээ харах</label>';
const bindSee = (...ids) => { $('#lsee').onchange = e => ids.forEach(i => { $(i).type = e.target.checked ? 'text' : 'password'; }); };
function viewLogin() {
  document.documentElement.style.setProperty('--band', '#1d4fc2');
  const L = Known.all(); if (!L.length) return loginForm();
  app.innerHTML = topBar(`<a class="pill" href="#/parent">Админ</a>`) + `<div class="login">
    <div class="hero-leo">${LEO}</div><h1>Сайн уу!</h1><p class="sub">Чи хэн бэ? Нэрээ дар.</p>
    <div class="kids">${L.map((k, i) => `<button class="kidbtn" data-i="${i}">${avatar(k.name, i)}${esc(k.name)}</button>`).join('')}</div>
    <p class="center" style="margin-top:22px"><button class="btn" id="lother">Өөр хүн нэвтрэх</button></p>
    <p class="center"><button class="linkb" id="lforget">Энэ төхөөрөмжөөс нэрсийг арилгах</button></p></div>`;
  $$('.kidbtn').forEach(b => b.onclick = () => { const k = L[+b.dataset.i]; k.pin ? pinPad(k, +b.dataset.i) : loginForm(k.name); });
  $('#lother').onclick = () => loginForm();
  $('#lforget').onclick = () => { Known.clear(); viewLogin(); };
}
function loginForm(name = '') {
  const back = Known.all().length;
  app.innerHTML = topBar(`<a class="pill" href="#/parent">Админ</a>`) + `<div class="login">
    <div class="hero-leo">${LEO}</div><h1>Сайн уу!</h1><p class="sub">Нэр, нууц үгээ оруулна уу. Энэ төхөөрөмж дээр нэг л удаа.</p>
    <form class="panel form" id="lf"><label>Нэр<input type="text" id="ln" value="${esc(name)}" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="60" required></label>
      <label>Нууц үг <span class="hint">4 оронтой PIN чинь нууц үг болно</span><input type="password" id="lp" autocomplete="current-password" maxlength="72" required></label>
      ${showPass}<p class="err" id="lerr" role="alert"></p><button class="btn pri" id="lgo">Нэвтрэх</button>
      ${back ? '<button type="button" class="btn" id="lback">Буцах</button>' : ''}</form>
    <p class="hint center">Нэрээ кирилл, латин алинаар нь ч бичиж болно. Нууц үгээ мартвал админд хэлээрэй.</p>
    ${CLOUD || Local.db().kids.length ? '' : '<p class="center"><a class="btn pri" href="#/parent">Админ: хүүхэд нэмэх</a></p>'}
    ${CLOUD ? '' : '<p class="hint center">Энэ төхөөрөмж дээр хадгална. Олон төхөөрөмжөөс орохын тулд админ Supabase тохируулна.</p>'}</div>`;
  $(name ? '#lp' : '#ln').focus(); bindSee('#lp');
  if (back) $('#lback').onclick = viewLogin;
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const go = $('#lgo'); if (go.disabled) return;
    go.disabled = true; $('#lerr').textContent = 'Шалгаж байна…';
    try { await signIn($('#ln').value.trim(), $('#lp').value); }
    catch (err) { if (!go.isConnected) return; go.disabled = false; $('#lerr').textContent = errText(err); shake($('#lf')); $('#lp').select(); }
  };
}
// Энэ төхөөрөмжөөр өмнө нь орсон, 4 оронтой PIN-тэй хүн: уншдаггүй хүүхэд ч тоогоо дараад орно
function pinPad(kid, i) {
  let pin = '', busy = false;
  const box = $('.login');
  box.innerHTML = `<div class="pinbox" id="pb"><div style="display:flex;justify-content:center">${avatar(kid.name, i)}</div><h2 style="margin:8px 0 0">${esc(kid.name)}</h2><p class="hint">4 оронтой PIN-ээ дар</p>
    <div class="dots" id="dots">${'<i></i>'.repeat(4)}</div><p class="err" id="perr"></p>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}<button class="ghost" data-x="back" aria-label="Буцах">‹</button><button data-n="0">0</button><button class="ghost" data-x="del" aria-label="Арилгах">⌫</button></div>
    <p><button class="linkb" id="ptype">Нэр, нууц үгээ бичиж орох</button></p></div>`;
  $('#ptype').onclick = () => loginForm(kid.name);
  const dots = () => $$('#dots i').forEach((d, k) => d.classList.toggle('on', k < pin.length));
  $$('.pad button').forEach(b => b.onclick = async () => {
    if (busy) return;
    if (b.dataset.x === 'back') return viewLogin();
    if (b.dataset.x === 'del') { pin = pin.slice(0, -1); dots(); return; }
    if (pin.length >= 4) return;
    pin += b.dataset.n; dots();
    if (pin.length === 4) {
      busy = true; $('#perr').textContent = 'Шалгаж байна…';
      try { await signIn(kid.name, pin); }
      catch (e) { if (!box.isConnected || !$('#perr')) return; $('#perr').textContent = e && e.error === 'SIGNIN_WRONG' ? 'PIN буруу байна. Дахин оролдоорой.' : errText(e); pin = ''; dots(); busy = false; shake($('#pb')); }
    }
  });
}

/* ---------------- Нууц үг солих (өөрөө) ---------------- */
function pinChange() {
  app.innerHTML = topBar(`<a class="pill" href="#/" id="pcx">Буцах</a>`) + `<div class="login"><form class="panel form" id="pcf"><h2>🔑 Нууц үг солих</h2>
    <p class="hint" style="margin:0">4 цифр, эсвэл 6 ба түүнээс олон тэмдэгт. Урт нь таахад илүү хэцүү.</p>
    <input type="text" autocomplete="username" value="${esc(Prog.kid.name)}" hidden>
    <label>Одоогийн нууц үг<input type="password" id="pc0" autocomplete="current-password" maxlength="72" required></label>
    <label>Шинэ нууц үг<input type="password" id="pc1" autocomplete="new-password" maxlength="40" required></label>
    <label>Шинэ нууц үгээ дахин<input type="password" id="pc2" autocomplete="new-password" maxlength="40" required></label>
    ${showPass}<p class="err" id="perr" role="alert"></p><button class="btn pri" id="pcgo">Солих</button>
    <p class="hint">Сольсны дараа бусад төхөөрөмж дээрээ шинэ нууц үгээрээ дахин орно. Мартвал админ шинээр тохируулж өгнө.</p></form></div>`;
  $('#pcx').onclick = e => { e.preventDefault(); history.replaceState(null, '', '#/'); route(); }; bindSee('#pc0', '#pc1', '#pc2');
  $('#pcf').onsubmit = async e => {
    e.preventDefault(); const go = $('#pcgo'), a = $('#pc0').value, b = $('#pc1').value, bad = m => { $('#perr').textContent = m; shake($('#pcf')); }; if (go.disabled) return;
    if (!passOk(b)) return bad(ERR.PIN_FORMAT);
    if (b === a) return bad(ERR.PIN_SAME);
    if (b !== $('#pc2').value) return bad('Хоёр шинэ нууц үг таарахгүй байна.');
    go.disabled = true;
    try {
      const r = await API.changePin(Session.get()?.token, a, b); if (r && r.error) throw r;
      Known.add(Prog.kid, /^\d{4}$/.test(b)); toast('Нууц үг солигдлоо. Дараа нэвтрэхдээ шинийг ашиглаарай.'); location.hash = '#/'; route();
    } catch (err) { if (go.isConnected) { go.disabled = false; bad(errText(err)); } }
  };
}

/* ---------------- Хүүхдийн нүүр ---------------- */
// "with": өөр дэвтэртэй хамт нээгддэг хэсэг, тусад нь оноохгүй
const hasBook = (k, b) => [b.id, b.with].some(x => x && (k.books || []).includes(x));
const mayBook = (k, b) => !!b && (!b.only || b.only.includes(String(k?.name || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))); // catalog-ийн only: эхлээд зөвхөн эдгээр нэртэй бүртгэлд нээнэ
function kidBooks() { const k = Prog.kid; return Data.catalog.filter(b => (b.all || hasBook(k, b)) && mayBook(k, b)).sort((a, b) => (a.order || 100) - (b.order || 100)); }
async function logout() { Spent.save(); await Prog.flush(); API.logout(Session.get()?.token); Session.clear(); Prog.kid = null; location.hash = '#/'; route(); }
// Сүүлд бодсон дэвтэр, өдөр рүү шууд буцах товч
function contBtn(books) {
  const pos = LS.get('mt_pos_' + Prog.kid.id, {}), b = books.find(x => x.id === pos._last);
  return b && pos[b.id] && bookOpen(b, books.map(x => x.id), x => Prog.bookStars(x)).open ? homeBar('grn', `#/b/${esc(b.id)}/${pos[b.id]}`, '▶', `Үргэлжлүүлэх: ${esc(b.title)}, ${pos[b.id] > 999 ? yearName(pos[b.id]) : `${pos[b.id]}-р ${esc(b.unit || 'өдөр')}`}`) : '';
}
// Дүрэм. Тоо нь эцэг эхийн тохиргоог дагана.
function rulesList() {
  const max = Data.dayLimit(), n = Data.baseLimit();
  return `<ol>
    ${max ? `<li><b>Эхний ${FREE} бодлого хязгааргүй.</b> Түүнээс хойш өдөрт дээд тал нь ${n} шинэ бодлого бодно.</li>
    <li><b>Англи хэл хязгааргүй.</b> Англи хэлний дэвтэр, үг, асуулт хариулт өдрийн тоонд орохгүй, хэдийг ч хийж болно.</li>
    <li><b>Өндөр одтой бодлогыг сонго.</b> Өдөрт ${n} бодлого л бодох тул ★★★-аас дээш бодлого илүү их од авчирна.</li>` : '<li><b>Өндөр одтой бодлогыг сонго.</b> ★★★-аас дээш бодлого илүү их од авчирна.</li>'}
    <li><b>Яарахгүй, сайн бод.</b> Буруу дарах бүрд 1 од хасагдана. Сэжүүр авбал од 25%, бодолт харвал тал хувиар багасна.</li>
    <li><b>Гацвал 🆘 «Гацлаа» дар.</b> Төстэй бодлогыг алхам алхмаар зааж өгнө, од хасагдахгүй.</li>
    <li><b>Алдаагаа зас.</b> 10 минутын дараа алдаагүй дахин бодвол алдсан одныхоо талыг нэг удаа буцааж авна.${max ? ' Энэ нь өдрийн тоонд орохгүй.' : ''}</li>
    ${DayTest.books().length ? '<li><b>🎯 Өдрийн шалгалт өг.</b> Өдөрт хоёр: эхлээд 📘 заавартай, дараа нь төстэй бодлогыг ✍️ зааваргүй бодно. Зааваргүй нь, хүнд бодлого нь илүү их одтой. ⏱ Цагтай: эхлүүлсний дараа цаг зогсохгүй. Шинэ бодлогын тоонд орохгүй.</li>' : ''}
    <li><b>Ажлаа хийчихээд тогло.</b> Өнөөдөр ${FunDay.need()} бодлого бодоход 🎡 Зугааны булан шөнийн 12 цаг хүртэл нээгдэнэ. Тэнд од өгөхгүй.</li>
    ${max ? '<li><b>Шинэ өдөр шөнийн 12 цагт эхэлнэ.</b> Эхэлсэн бодлогоо хэзээ ч дуусгаж болно.</li>' : ''}</ol>`;
}
const rulesHtml = () => `<details class="rules" id="rules"><summary class="hbar"><span class="hi" aria-hidden="true">📜</span><span class="ht">Дүрэм</span></summary>${rulesList()}</details>`;
// Мэдэгдэл: хүүхэд бүрд нэг удаа, эцэг эх хязгаарыг өөрчилбөл дахин нэг удаа гарна.
function rulesPop(then) {
  const key = 'mt_rules_' + Prog.kid.id, v = 'v2:' + Data.baseLimit();
  if (LS.get(key, '') === v || $('.rkup')) return false;
  $('.rulepop')?.remove();
  const el = document.createElement('div'); el.className = 'rulepop';
  el.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="rpt"><h2 id="rpt">🔔 Шинэ дүрэм</h2>${rulesList()}<button class="btn pri">Ойлголоо</button><small>Дараа нь нүүр хуудасны «📜 Дүрэм» хэсгээс дахин уншиж болно.</small></div>`;
  document.body.append(el);
  const b = $('button', el), close = () => { LS.set(key, v); el.remove(); if (then) then(); };
  b.onclick = close; b.focus({ preventScroll: true }); el.onkeydown = e => { if (e.key === 'Escape') close(); else if (e.key === 'Tab') e.preventDefault(); };
  return true;
}
// Шинэ бодлого эхлэх бүрд: чөлөөт бодлого дуусах, өдрийн тоо дуусахад ойртох үед мэдэгдэнэ.
function limitNotice(wasFree) {
  if (!Data.dayLimit() || littleOnly()) return;
  const left = dayLeft(), n = Data.baseLimit();
  const msg = wasFree && !freeLeft() ? `🔔 Эхний ${FREE} бодлогоо бодлоо! ${ubDay(now()) === FIRST_DAY ? 'Маргаашнаас' : 'Одооноос'} өдөрт ${n} шинэ бодлого. Өндөр одтойг нь сонгоорой!`
    : freeLeft() ? '' : left === 10 ? '🔔 Өнөөдөр 10 шинэ бодлого үлдлээ. Өндөр одтойг нь сонгоорой!' : left === 0 ? '🔔 Өнөөдрийн шинэ бодлого дууслаа. Алдаагаа засаж од нэм, эсвэл 🎡 Зугааны буланд тоглоорой!' : '';
  if (msg) setTimeout(() => toast(msg, 7000), 2500);
}
function dayCard() {
  const max = Data.dayLimit(); if (!max) return '';
  const free = freeLeft(), first = ubDay(now()) === FIRST_DAY;
  if (free && !first) return `<section class="daycard"><b>📅 Эхний ${FREE} бодлого: ${FREE - free} / ${FREE}</b><div class="mini"><i style="width:${(FREE - free) / FREE * 100}%"></i></div><small>Энэ хүртэл өдрийн хязгааргүй. Дараа нь өдөрт ${max} шинэ бодлого. Яарах хэрэггүй, сайн бодоорой.</small></section>`;
  const n = first ? dayUsed(Prog.data) : overUsed(), left = dayLeft();
  return `<section class="daycard${left ? '' : ' full'}"><b>📅 Өнөөдөр: ${n} / ${max} шинэ бодлого</b><div class="mini"><i style="width:${Math.min(100, n / max * 100)}%"></i></div><small>${left ? 'Яарах хэрэггүй, сайн бодоорой. Алдаагаа засахад хязгаарт тооцогдохгүй.' : fullText()}</small></section>`;
}
function viewHome() {
  if (littleOnly()) return location.replace('#/little'); // уншдаггүй хүүхэд шууд зурагт тоглоом руугаа орно
  document.documentElement.style.setProperty('--band', '#1d4fc2');
  const kid = Prog.kid, books = kidBooks(), total = myTotal(), streak = streakOf(Prog.data);
  const rewards = (kid.rewards || []).slice().sort((a, b) => a.stars - b.stars);
  const nextR = rewards.find(r => total < r.stars);
  const groups = []; books.filter(b => b.play !== 'coach').forEach(b => { let g = groups.find(x => x.name === (b.group || '')); if (!g) groups.push(g = { name: b.group || '', list: [] }); g.list.push(b); });
  // Анги дарааллаараа: оньсого, шатар эхэнд, 3–4, 5–6, 7–8, дараа нь ангигүй бүлэг (IQ)
  const rankG = g => +(/(\d+)[^(]*анги\)/.exec(g.name) || [])[1] || (g.list[0].order < 1 ? 0 : 99); groups.sort((a, b) => rankG(a) - rankG(b));
  app.innerHTML = topBar(`<span class="sync" id="sync"></span>${kid.role === 'admin' ? '<a class="pill" href="#/parent">⚙️ Админ</a>' : ''}<button class="pill" id="cpin" title="Нууц үг солих" aria-label="Нууц үг солих">🔑 Нууц үг</button><button class="pill" id="out">Гарах</button>`) +
  `<header><div class="wrap khero"><div class="hero-leo" style="width:120px">${LEO}</div><div>
    <h1>Сайн уу, ${esc(kid.name)}!</h1>
    <div class="bigstar">${STAR}<b>${fmtT(total)}</b><span>од цуглуулсан</span></div>
    ${streak ? `<p class="streak" style="margin:6px 0 0">🔥 ${streak} өдөр дараалан бодлоо!</p>` : ''}
  </div><div id="hfix"></div></div></header>
  <main class="wrap">
    <div id="fam"></div>
    ${Install.btn()}
    ${DayTest.btn()}
    ${eqBtn()}
    ${wordsBtn('easy')}
    ${wordsBtn('words')}
    ${coachBtn()}
    ${chessBtn()}
    ${talkBtn()}
    ${FunDay.btn()}
    ${rankCard(total, ' hbar')}
    ${(kid.gifts || []).length ? `<section class="daycard"><b>🎁 Нэмэлт од: ${fmtN(kid.bonus)}</b>${kid.gifts.map(g => `<small>${fmtN(g.n)} ★${g.note ? ' · ' + esc(g.note) : ''}</small>`).join('')}</section>` : ''}
    ${dayCard()}
    ${rulesHtml()}
    ${contBtn(books)}
    ${homeBar(dayLeft() ? '' : 'grn', '#/fix', '📝', 'Өнөөдрийн алдсан бүх бодлогууд')}
    ${homeBar('', '#/find', '🔎', 'Бодлого сонгох: сэдэв, хүндрэлээр')}
    <section class="panel lb" id="lb"><h2>🏆 Уралдаан</h2><p class="hint">Ачаалж байна…</p></section>
    ${rewards.length ? `<section class="panel"><h2>🎁 Шагнал</h2>${rewards.map(r => `<div class="rw${total >= r.stars ? ' got' : ''}"><span>${total >= r.stars ? '✅' : '🎁'}</span><span class="t">${esc(r.text)}</span><span class="s">${r.stars} ★</span></div>`).join('')}
      ${nextR ? `<p class="hint" style="margin:10px 0 4px">«${esc(nextR.text)}» хүртэл ${fmtT(nextR.stars - whole(total))} од</p><div class="mini"><i style="width:${Math.min(100, total / nextR.stars * 100)}%"></i></div>` : '<p class="hint">Бүх шагналаа авах эрхтэй боллоо! Ээж аавдаа хэлээрэй.</p>'}
    </section>` : ''}
    ${groups.map(g => `${g.name ? `<h2 style="margin:22px 0 0">${esc(g.name)}</h2>` : ''}<div class="cards">${shelved(g.list).map(x => x.shelf ? shelfCard(x, g.name, books) : bookCard(x, books)).join('')}</div>`).join('') || '<p class="panel">Танд одоогоор дэвтэр оноогоогүй байна. Ээж аавдаа хэлээрэй.</p>'}
  </main>`;
  bindShelves();
  loadBoard($('#lb'), Session.get()?.token, kid.id); familyBtn($('#fam')); heroFix($('#hfix')).catch(() => {});
  if (!rulesPop(() => Prog.synced && rankParty()) && Prog.synced) rankParty();
  $('#cpin').onclick = () => pinChange();
  $('#out').onclick = logout;
  Prog.setState(Prog.state);
}
const MEDAL = ['🥇', '🥈', '🥉'];
async function loadBoard(el, token, meId) {
  if (!el) return;
  try {
    if (Prog.kid) await Prog.flush();
    const L = await API.leaderboard(token);
    if (!L || L.length < 2) { el.innerHTML = '<h2>🏆 Уралдаан</h2><p class="hint">Өөр хүүхэд нэмэгдэхээр энд уралдааны самбар гарна.</p>'; return; }
    const top = Math.max(1, ...L.map(x => x.stars));
    const wk = L.slice().sort((a, b) => b.week - a.week)[0];
    // Эхний 5 нь мөрөөр, бусад нь өгүүлбэрээр. Уншдаггүй хүүхдийн дэлгэцэд (.lt-map) өөрийнх нь мөр үргэлж гарна.
    const mine = x => x.id === meId, little = el.closest('.lt-map'), rest = L.slice(5).filter(x => +x.stars > 0), zero = L.slice(5).filter(x => !(+x.stars > 0));
    const nm = x => `<b>${esc(x.name)}${mine(x) ? ' (чи)' : ''}</b>`;
    const others = [rest.length ? 'Бусад: ' + rest.map(x => `${L.indexOf(x) + 1}-рт ${nm(x)} ${whole(+x.stars)} ★`).join(', ') + '.' : '', zero.length ? zero.map(nm).join(', ') + ' одоогоор од цуглуулаагүй байна.' : ''].filter(Boolean).join(' ');
    el.innerHTML = `<h2>🏆 Уралдаан</h2>${L.map((x, i) => i > 4 && !(little && mine(x)) ? '' : `<div class="lbrow${mine(x) ? ' me' : ''}"><span class="pos">${MEDAL[i] || (i + 1)}</span>${avatar(x.name, i)}<div class="lbm"><div class="lbt">${nm(x)}<span class="rkc">${rankOf(+x.stars).icon} ${esc(rankOf(+x.stars).name)}</span><span class="hint">${x.solved} бодлого · энэ 7 хоногт +${whole(+x.week)} ★</span><span class="lbs">${whole(+x.stars)} ★</span></div><div class="mini"><i style="width:${x.stars / top * 100}%"></i></div></div></div>`).join('')}
      ${others ? `<p class="hint lbo">${others}</p>` : ''}
      ${wk && wk.week >= 1 ? `<p class="hint lbo">🔥 Энэ 7 хоногийн тэргүүн: <b>${esc(wk.name)}</b> (+${whole(+wk.week)} ★)</p>` : ''}`;
  } catch (e) { el.innerHTML = '<h2>🏆 Уралдаан</h2><p class="hint">Интернэт холбогдохоор харагдана.</p>'; }
}
// 🔊 Англи бичвэрийг төхөөрөмжийн өөрийнх нь хоолойгоор уншина. Бодлогын pr.say талбар эсвэл онол доторх <button class="say" data-say="…">.
// Томьёог үгээр нь бичсэн байх ёстой ("5 to the power 3"). Дахин дарвал зогсоно.
const Say = {
  on: 'speechSynthesis' in window,
  btn: t => Say.on && t ? `<button type="button" class="say" data-say="${esc(t)}" aria-label="Англиар сонсох"></button>` : '',
  voice() { const V = speechSynthesis.getVoices(); return ['en-GB', 'en-US', 'en'].map(l => V.find(v => v.lang.replace('_', '-').startsWith(l))).find(Boolean); },
  stop() { if (Say.on) speechSynthesis.cancel(); $$('.say.on').forEach(b => b.classList.remove('on')); },
  play(b) {
    const again = b.classList.contains('on'); Say.stop(); if (again || !Say.on) return;
    const v = Say.voice(); if (!v && speechSynthesis.getVoices().length) return toast('Энэ төхөөрөмжид англи хоолой суулгаагүй байна.', 5000);
    const L = b.dataset.say.split(/(?<=[.?!:])\s+/); b.classList.add('on'); // урт бичвэрийг зарим хөтөч дундаас нь тасалдаг тул өгүүлбэрээр уншина
    L.forEach((t, i) => {
      const u = new SpeechSynthesisUtterance(t); if (v) u.voice = v; u.lang = v ? v.lang : 'en-GB'; u.rate = .85;
      if (i === L.length - 1) u.onend = u.onerror = () => b.classList.remove('on'); speechSynthesis.speak(u);
    });
  }
};
document.addEventListener('click', e => { const b = e.target.closest?.('.say'); if (b) { e.preventDefault(); Say.play(b); } });
addEventListener('hashchange', Say.stop);
if (Say.on) speechSynthesis.getVoices(); // жагсаалтыг урьдчилж ачаална
// Тавиур: нэг ангийн төстэй дэвтрүүдийг нүүрэнд нэг карт болгож, дарахад дотор нь задална. Дэвтрийн id-аар ялгана.
// Шинэ тавиур нэмэх бол энд нэг мөр нэмнэ. Хүүхдэд тухайн ангид ганц дэвтэр нь байвал тавиургүй, шууд харагдана.
const SHELVES = [
  { id: 'ebs', icon: '🏫', title: 'ЕБС-ийн хичээл', color: '#15803d', has: /^c_eb/ },
  { id: 'local', icon: '🏆', title: 'Дотоодын олимпиад', color: '#6a3fb5', has: /^(olymp|phys)\d/ },
  { id: 'intl', icon: '🌍', title: 'Олон улсын уралдаан', color: '#c2410c', has: /^c_(kg|im|ol)\d/ },
  { id: 'topic', icon: '🧩', title: 'Сэдэвчилсэн бодлого', color: '#0369a1', has: /^(wb4$|c_(bd|dr|td)\d)/ }
];
const shelfKey = () => 'mt_shelf_' + Prog.kid.id; // задалсан тавиурууд, энэ төхөөрөмж дээр
const shortTitle = b => b.title.replace(/\s+\d+(\s*[–-]\s*\d+)?-р анги$/, '');
function shelved(list) {
  const own = list.filter(b => !SHELVES.some(s => s.has.test(b.id))); // тавиургүй дэвтэр эхэндээ, шууд харагдана
  return [...own, ...SHELVES.map(shelf => ({ shelf, list: list.filter(b => shelf.has.test(b.id)) })).filter(x => x.list.length).map(x => x.list.length < 2 ? x.list[0] : x)];
}
function shelfCard({ shelf: s, list }, group, books) {
  const key = s.id + '|' + group, open = LS.get(shelfKey(), []).includes(key), sum = f => list.reduce((n, b) => n + f(b), 0);
  const st = sum(b => Prog.bookStars(b.id)), max = sum(b => b.maxStars), ids = books.map(b => b.id);
  // Хамгийн сүүлд бодсон дэвтэр рүү тавиурыг задлалгүй шууд орно
  const used = b => Object.values(Prog.data[b.id] || {}).reduce((m, p) => began(p) ? Math.max(m, p.u || 0, startOf(p) || 0) : m, 0);
  const last = list.filter(b => used(b) && bookOpen(b, ids, x => Prog.bookStars(x)).open).sort((a, b) => used(b) - used(a))[0];
  return `<section class="bcard shelf${open ? ' open' : ''}" data-shelf="${esc(key)}"><button class="bh" style="--c:${s.color}" aria-expanded="${open}"><span class="bico" aria-hidden="true">${s.icon}</span><span class="sht"><b>${s.title}</b><span>${list.map(b => esc(shortTitle(b))).join(' · ')}</span></span><i class="shv" aria-hidden="true">▾</i></button><div class="bb">
    <div class="row"><span>${STAR.replace('<svg', '<svg style="width:18px;display:inline;vertical-align:-3px"')} ${fmtT(st)} / ${max}</span><span>${sum(b => Prog.bookSolved(b.id))} / ${sum(b => b.count)} бодлого</span></div>
    <div class="mini"><i style="width:${max ? st / max * 100 : 0}%"></i></div>
    <div class="shf"><span class="btn sm shn">${list.length} дэвтэр</span>${last ? `<a class="btn pri sm" href="#/b/${esc(last.id)}">Үргэлжлүүлэх: ${esc(shortTitle(last))} ›</a>` : ''}</div>
  </div><div class="cards"${open ? '' : ' hidden'}>${list.map(b => bookCard(b, books)).join('')}</div></section>`;
}
function bindShelves() {
  $$('.shelf').forEach(el => { el.onclick = e => {
    if (e.target.closest('a') || $('.cards', el).contains(e.target)) return;
    const open = el.classList.toggle('open'), key = el.dataset.shelf;
    $('.bh', el).setAttribute('aria-expanded', open); $('.cards', el).hidden = !open;
    LS.set(shelfKey(), [...LS.get(shelfKey(), []).filter(k => k !== key), ...(open ? [key] : [])]);
  }; });
}
function bookCard(b, books) {
  const st = Prog.bookStars(b.id), solved = Prog.bookSolved(b.id);
  const o = bookOpen(b, books.map(x => x.id), id => Prog.bookStars(id));
  const inner = `<div class="bh" style="--c:${esc(b.color)}"><span class="bico">${b.play === 'chess' ? '<img src="img/chess/wN.svg?2" width="46" height="46" alt="">' : esc(b.icon || '📘')}</span><div><b>${esc(b.title)}</b><span>${esc(b.sub || '')}</span></div></div><div class="bb">
    <div class="row"><span>${STAR.replace('<svg', '<svg style="width:18px;display:inline;vertical-align:-3px"')} ${fmtT(st)} / ${b.maxStars}</span><span>${solved} / ${b.count} бодлого</span></div>
    <div class="mini"><i style="width:${b.maxStars ? st / b.maxStars * 100 : 0}%"></i></div>
    ${o.open ? `<span class="btn pri sm" style="align-self:flex-start;margin-top:4px">${solved ? 'Үргэлжлүүлэх ›' : 'Эхлэх ›'}</span>` : `<span class="lock">🔒 «${esc(o.prev.title)}»-аас ${o.need} од цуглуулбал нээгдэнэ (одоо ${fmtT(o.have)}).</span>`}
  </div>`;
  return o.open ? `<a class="bcard" href="${b.play ? '#/' + esc(b.play) : '#/b/' + esc(b.id)}">${inner}</a>` : `<div class="bcard locked" aria-disabled="true">${inner}</div>`;
}

/* ---------------- Бодлого хайх: сэдэв, хүндрэл ---------------- */
async function viewFind() {
  document.documentElement.style.setProperty('--band', '#1d4fc2');
  app.innerHTML = topBar(`<a class="pill" href="#/">Нүүр</a>`) + '<p class="loading">Ачаалж байна…</p>';
  const kb = kidBooks(), ids = kb.map(b => b.id);
  const open = kb.filter(b => !b.play && bookOpen(b, ids, x => Prog.bookStars(x)).open);
  await Promise.all(open.map(b => Data.book(b.id).catch(() => null)));
  const all = [];
  open.forEach(bm => { const b = Data.books[bm.id]; if (!b) return; b.days.forEach((d, di) => !examShut(bm.id, d) && d.items.forEach((it, k) => { if (!it.pr) return; const p = Prog.get(bm.id, ikey(d, it, k)); all.push({ bm, d, di, k, it, p }); })); });
  const f = LS.get('mt_find', { book: '', topic: '', stars: '', st: 'todo' });
  const topics = [...new Set(all.filter(x => !f.book || x.bm.id === f.book).map(x => x.d.title))];
  app.innerHTML = topBar(`<a class="pill" href="#/">Нүүр</a>`) + `<main class="wrap"><section class="panel"><h2>🔎 Бодлого сонгох</h2>
    <div class="filters"><select id="fb"><option value="">Бүх дэвтэр</option>${open.map(b => `<option value="${esc(b.id)}" ${f.book === b.id ? 'selected' : ''}>${b.icon || ''} ${esc(b.title)}</option>`).join('')}</select>
    <select id="ft"><option value="">Бүх сэдэв</option>${topics.map(t => `<option ${f.topic === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <select id="fs"><option value="">Бүх хүндрэл</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${f.stars == n ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select>
    <select id="fo"><option value="todo" ${f.st === 'todo' ? 'selected' : ''}>Бодоогүй</option><option value="redo" ${f.st === 'redo' ? 'selected' : ''}>Эхэлсэн, дуусаагүй</option><option value="done" ${f.st === 'done' ? 'selected' : ''}>Бодсон</option><option value="" ${f.st === '' ? 'selected' : ''}>Бүгд</option></select></div>
    <div id="flist"></div></section></main>`;
  const draw = () => {
    const g = { book: $('#fb').value, topic: $('#ft').value, stars: $('#fs').value, st: $('#fo').value }; LS.set('mt_find', g);
    let L = all.filter(x => (!g.book || x.bm.id === g.book) && (!g.topic || x.d.title === g.topic) && (!g.stars || (x.it.pr.stars || 1) == g.stars));
    if (g.st === 'todo') L = L.filter(x => !(x.p && x.p.ok)); else if (g.st === 'done') L = L.filter(x => x.p && x.p.ok); else if (g.st === 'redo') L = L.filter(x => x.p && !x.p.ok && (x.p.w || x.p.v));
    $('#flist').innerHTML = `<p class="hint">${L.length} бодлого</p>` + L.slice(0, 150).map(x => { const s = statusOf(x.p); return `<a class="fitem" href="#/b/${esc(x.bm.id)}/${x.di + 1}/${x.k}"><span class="fi">${esc(x.bm.icon || '📘')}</span><span class="fm"><b>${esc(x.d.title)}</b> <span class="starv">${starsTxt(x.it.pr.stars || 1)}</span> ${cntHtml(x.p)}<span class="fq">${x.it.pr.q}</span></span>${s !== 'none' ? (x.p && x.p.ok ? '<span class="badge perfect">Бодсон</span>' : '<span class="badge trying">Эхэлсэн</span>') : ''}</a>`; }).join('') + (L.length > 150 ? '<p class="hint">Эхний 150-ыг харууллаа. Шүүлтүүрээр нарийсгаарай.</p>' : '');
  };
  $('#fb').onchange = () => { const g = LS.get('mt_find', {}); g.book = $('#fb').value; g.topic = ''; LS.set('mt_find', g); viewFind(); };
  ['#ft', '#fs', '#fo'].forEach(s => $(s).onchange = draw); draw();
}

/* ---------------- Алдаагаа засах ---------------- */
// Нээлттэй дэвтрүүдийн эхэлсэн бүх бодлого, засвал нэмэгдэх од (g), холбоостой нь
async function fixItems(want = () => true) {
  const kb = kidBooks(), ids = kb.map(b => b.id), L = kb.filter(b => Object.values(Prog.data[b.id] || {}).some(want) && bookOpen(b, ids, x => Prog.bookStars(x)).open);
  await Promise.all(L.map(b => Data.book(b.id).catch(() => null)));
  return L.flatMap(bm => (Data.books[bm.id]?.days || []).flatMap((d, di) => d.items.flatMap((it, k) => {
    const p = it.pr && Prog.get(bm.id, ikey(d, it, k)); if (!p) return [];
    return [{ bm, d, it, p, key: ikey(d, it, k), g: fixGain(p, it.pr.stars || 1), href: bm.play ? `#/${bm.play}/${bm.play === 'quest' || bm.play === 'eq' ? d.id : d.n}/${k + 1}` : `#/b/${bm.id}/${di + 1}/${k}` }];
  })));
}
// Нүүр хуудасны мэндчилгээний хажууд: засаад од нэмж авах алдаа хэд байгааг хэлнэ
async function heroFix(el) {
  const half = p => slipped(p) && !p.ok, all = await fixItems(p => needFix(p) || half(p)); if (!el.isConnected) return;
  const L = all.filter(x => needFix(x.p) && x.g > 0), g = whole(L.reduce((s, x) => s + x.g, 0)), n = all.filter(x => half(x.p)).length;
  const card = (b, t, go) => `<a class="hfix" href="#/fix"><b>${b}</b><span>${t}</span><i>${go} ▶</i></a>`;
  el.innerHTML = L.length ? card(`✏️ ${L.length} алдаатай бодлого байна`, g ? `Алдаагаа засаад <strong>${g} хүртэлх од</strong> нэмж цуглуулаарай!` : 'Алдаагаа засаад оноогоо нэмээрэй!', 'Алдаагаа засах')
    : n ? card(`✏️ ${n} бодлого дуусаагүй байна`, 'Дахин оролдоод одоо цуглуулаарай!', 'Дуусгах')
    : Object.values(Prog.data).some(b => Object.values(b).some(began)) ? '<div class="hfix ok"><b>🌟 Мундаг!</b><span>Засаж од нэмэх алдаа үлдээгүй байна.</span></div>' : '';
}
async function viewFix() {
  document.documentElement.style.setProperty('--band', '#1d4fc2');
  const top = topBar(`<a class="pill" href="#/">Нүүр</a>`), hash = location.hash;
  app.innerHTML = top + '<p class="loading">Ачаалж байна…</p>';
  const all = await fixItems(); if (location.hash !== hash) return;
  const today = [], redo = [], open = []; let done = 0;
  all.forEach(x => {
    const p = x.p, m = needFix(p);
    if (p && p.r && ubDay(p.r) === ubDay(now())) done++;
    if ((m || (slipped(p) && !p.ok)) && slipToday(p)) today.push(x); else if (m) redo.push(x); else if (began(p) && !p.ok) open.push(x);
  });
  const wait = x => x.p.ok ? fixWait(x.p) : 0, sort = A => A.sort((a, b) => wait(a) - wait(b) || b.g - a.g); sort(today); sort(redo);
  const row = (x, tag) => `<a class="fitem" href="${esc(x.href)}"><span class="fi">${esc(x.bm.icon || '📘')}</span><span class="fm"><b>${esc(x.d.title)}</b> <span class="starv">${starsTxt(x.it.pr.stars || 1)}</span> ${cntHtml(x.p)}<span class="fq">${x.it.pr.q || ''}</span></span>${tag}</a>${x.it.ex ? `<div class="fex" data-b="${esc(x.bm.id)}" data-i="${esc(x.key)}">${exBox(x.it.ex, `<a class="btn pri" href="${esc(x.href)}">Одоо өөрөө бодох ▶</a>`)}</div>` : ''}`;
  const list = (A, tag, max = 100) => A.slice(0, max).map(x => row(x, tag(x))).join('') + (A.length > max ? `<p class="hint">Эхний ${max}-г харууллаа (нийт ${A.length}).</p>` : '');
  const tag = x => { if (!x.p.ok) return '<span class="badge trying">Дуусгах</span>'; const m = fixWait(x.p); return m ? `<span class="badge">⏳ ${m} мин</span>` : `<span class="badge fixed">${x.g ? `+${fmtS(x.g)} ★` : 'Дахин бодох'}</span>`; };
  const sum = A => { const g = A.reduce((s, x) => s + x.g, 0); return `<p><b>${A.length} бодлого${g ? `, нийт +${fmtS(g)} ★ нөхөж авах боломжтой` : ''}</b></p>`; };
  app.innerHTML = top + `<main class="wrap">${dayLeft() ? '' : `<section class="daycard full"><b>📅 Өнөөдрийн шинэ бодлого дууслаа</b><small>Одоо доорх алдсан бодлогуудаа дахин бодож оноогоо нөхөж аваарай.</small></section>`}
    <section class="panel" id="fixtoday"><h2>📝 Өнөөдрийн алдсан бүх бодлогууд</h2>
    <p class="hint">Алдсан, сэжүүр эсвэл бодолт харсан бодлогоо 10 минутын дараа алдаагүй дахин бодвол алдсан одныхоо талыг буцааж авна. Дахин алдвал бас 10 минут хүлээнэ. Өдрийн хязгаарт тооцогдохгүй.</p>
    ${today.length ? sum(today) + list(today, tag, 500) : `<p>${done ? 'Өнөөдрийн бүх алдаагаа заслаа. Мундаг!' : 'Өнөөдөр алдсан бодлого алга. Мундаг!'}</p>`}${done ? `<p class="hint">✓ Өнөөдөр ${done} алдаагаа зассан.</p>` : ''}</section>
    ${redo.length ? `<section class="panel"><h2>✏️ Өмнөх өдрүүдийн алдаа</h2>${sum(redo)}${list(redo, tag)}</section>` : ''}
    ${open.length ? `<section class="panel"><h2>Эхэлсэн, дуусаагүй</h2>${list(open, tag)}</section>` : ''}</main>`;
  $$('.fex').forEach(w => w.firstElementChild.addEventListener('toggle', e => {
    if (!e.target.open) return; const { b, i } = w.dataset, p = { ...(Prog.get(b, i) || {}) };
    p.xv = [...(p.xv || []), Date.now()].slice(-20); Prog.set(b, i, p);
  }));
}

/* ---------------- Дэвтэр ---------------- */
let CUR = null;
// Кенгуру, IMAS: бодлого бүрийн эх сурвалжаас («Кенгуру 2025 · №6 · 3 оноо») оноор нь ангилсан хувилбар. Бодлогын id хэвээр тул од, явц сэдвийнхтэй нэг.
// Хаяг: #/b/<дэвтэр>/2025. Бүх бодлого нь он, дугаартай дэвтэрт л гарна (өөрийн нэмсэн бодлого оноор харагдахгүй, сэдэвтээ үлдэнэ).
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const yearName = y => y > 9999 ? `${Math.floor(y / 1000)} ${MONTHS[Math.floor(y / 10) % 100 - 1] || 'Specimen'} P${y % 10}` : `${y} он`; // 2024041 = 2024 April P1, 2025001 = 2025 Specimen P1
function yearsOf(book) {
  const Y = new Map(), seen = new Set();
  for (const d of book.days) for (const it of d.items) {
    const c = it.pr && it.id && /^(?:Checkpoint|IGCSE) (20\d\d) (\w+) P(\d)\d? Q(\d+)(?:\((\w)\))?/.exec(it.pr.src || ''); // Cambridge: шалгалт бүр тусдаа, Checkpoint-д асуулт бүрээс эхний дасгал нь. IGCSE P21 = Paper 2
    if (c) {
      const y = (c[1] * 100 + MONTHS.indexOf(c[2]) + 1) * 10 + +c[3], q = `${y} ${c[4]}${c[5] || ''}`;
      if (seen.has(q) && c[0][0] === 'C') continue; seen.add(q);
      if (!Y.has(y)) Y.set(y, { year: y, title: `${c[1]} ${c[2]} · Paper ${c[3]}`, paper: true, L: [] });
      Y.get(y).L.push({ it, o: +c[4] * 100 + (c[5] ? c[5].charCodeAt(0) - 96 : 0) }); continue;
    }
    const m = it.pr && it.id && /^(\S+ (20\d\d)(?:–20\d\d)?)(?: · (\d)-р шат)? · №(\d+)/.exec(it.pr.src || ''); if (!m) continue;
    if (!Y.has(m[2])) Y.set(m[2], { year: +m[2], title: m[1], L: [] });
    Y.get(m[2]).L.push({ it, o: (+m[3] || 0) * 1000 + +m[4] });
  }
  if (Y.size < 2) return null;
  const paper = [...Y.values()][0].paper, late = y => paper ? Math.floor(y / 10) * 10 + 9 - y % 10 : y;
  return { ...book, years: true, unit: paper ? 'шалгалт' : 'он', lead: paper ? 'Дасгалууд шалгалт бүрээр, асуултын дугаарын дарааллаар. Од, явц нь «Сэдвээр» хэсэгтэй нэг.' : 'Олимпиадын бодлогууд оноор, жинхэнэ дугаарынхаа дарааллаар. Од, явц нь «Сэдвээр» хэсэгтэй нэг.',
    days: [...Y.values()].sort((a, b) => late(b.year) - late(a.year)).map((y, i) => ({ n: i + 1, year: y.year, title: y.title, icon: '📅', color: book.color || '#1d4fc2', items: y.L.sort((a, b) => a.o - b.o).map(x => x.it) })) };
}
const dayHref = i => `#/b/${CUR.id}/${CUR.book.years ? CUR.book.days[i - 1].year : i}`;
const dayName = i => CUR.book.years ? yearName(CUR.book.days[i - 1].year) : `${i}-р ${CUR.unit}`;
async function viewBook(id, n, focus) {
  const byDay = !!n;
  const meta = Data.meta(id);
  if (meta && meta.play) { location.hash = '#/' + meta.play; return; }
  if (!meta || !(Prog.kid.books || []).includes(id)) { location.hash = '#/'; return; }
  const o = bookOpen(meta, kidBooks().map(b => b.id), x => Prog.bookStars(x));
  if (!o.open) { toast('Энэ дэвтэр хараахан нээгдээгүй байна.'); location.hash = '#/'; return; }
  app.innerHTML = topBar() + '<p class="loading">Ачаалж байна…</p>';
  const [full] = await Promise.all([Data.book(id), Help.load(id)]);
  const pos = LS.get('mt_pos_' + Prog.kid.id, {});
  if (!n) n = pos[id] || 1;
  const byYear = yearsOf(full), book = n > 999 && byYear || full, N = book.days.length;
  if (book.years) n = book.days.findIndex(d => d.year === n) + 1;
  n = Math.min(N, Math.max(1, n));
  pos[id] = book.years ? book.days[n - 1].year : n; pos[id + (book.years ? ':y' : ':t')] = pos[id]; pos._last = id; LS.set('mt_pos_' + Prog.kid.id, pos);
  document.documentElement.style.setProperty('--band', book.color || '#1d4fc2');
  const unit = book.unit || 'өдөр';
  const sameBook = CUR && CUR.id === id && CUR.book.years === book.years && $('#bookmain');
  const swap = CUR && CUR.id === id && CUR.book.years !== book.years && focus == null; // Сэдвээр ↔ Оноор: жагсаалт нь харагдахаар дээр нь гарна
  CUR = { id, book, n, unit };
  if (!sameBook) {
    app.innerHTML = topBar(`<span class="sync" id="sync"></span><button class="pill" id="snd" title="Англи магтаалын дуу"></button><a class="pill" href="#/">Нүүр</a>`) + `<header><div class="wrap hero"><div>
      <h1>${esc(book.title)}</h1><p class="lead">${book.lead || ''}</p>
      <div class="score"><div>${STAR}<b id="st">0</b><span>/ <span id="stmax"></span> од</span></div><div>${CHECK}<b id="dd">0</b><span>/ ${N} ${esc(unit)} дууссан</span></div></div>
    </div><div>${byYear ? `<nav class="bmode" aria-label="Ангилах"><a href="#/b/${esc(id)}/${pos[id + ':t'] || 1}"${book.years ? '' : ' aria-current="true"'}>📚 Сэдвээр</a><a href="#/b/${esc(id)}/${pos[id + ':y'] || byYear.days[0].year}"${book.years ? ' aria-current="true"' : ''}>📅 Оноор</a></nav>` : ''}<div class="map" id="map"></div></div></div></header>
    <div class="bar"><div class="wrap"><button id="pv" aria-label="Өмнөх">‹ Өмнөх</button><div class="dn" id="dn"></div><button id="nx" aria-label="Дараах">Дараах ›</button></div></div>
    <main class="wrap" id="bookmain"></main>${book.footer ? `<footer><div class="wrap">${book.footer}</div></footer>` : ''}<div class="plus" id="plus"></div>`;
    const sb = $('#snd'), sd = () => { const m = window.Praise.mute; sb.textContent = m ? '🔇' : '🔊'; sb.setAttribute('aria-label', m ? 'Дууг асаах' : 'Дууг хаах'); }; sd(); sb.onclick = () => { window.Praise.mute = !window.Praise.mute; sd(); };
    $('#pv').onclick = () => { if (CUR.n > 1) location.hash = dayHref(CUR.n - 1); };
    $('#nx').onclick = () => { if (CUR.n < N) location.hash = dayHref(CUR.n + 1); };
  }
  renderDay();
  const fe = focus != null && $('#w' + focus);
  if (fe) { fe.scrollIntoView({ block: 'center' }); fe.querySelector('.pr')?.classList.add('flash'); }
  else window.scrollTo({ top: !swap && (sameBook || byDay) ? ($('.bar').offsetTop || 0) : 0 });
}
const itemStars = (it) => it.pr.stars || 1;
const ikey = (d, it, k) => (it && it.id) || (d.n + '-' + k);
function dayDone(d, id) { return d.items.every((it, k) => !it.pr || (Prog.get(id, ikey(d, it, k)) || {}).ok); }
function updateBookScore() {
  if (!CUR || !$('#st')) return;
  const { book, id } = CUR;
  let max = 0; book.days.forEach(d => d.items.forEach(it => { if (it.pr) max += itemStars(it); }));
  $('#st').textContent = fmtT(Prog.bookStars(id)); $('#stmax').textContent = max;
  $('#dd').textContent = book.days.filter(d => dayDone(d, id)).length;
  drawMap();
}
// Сэдвээр ангилсан дэвтэр: өнгөт сэдвийн самбар
function drawTopics() {
  const { book, id, n } = CUR;
  $('#map').className = 'tgrid';
  $('#map').innerHTML = book.days.map((d, i) => { const L = d.items.filter(x => x.pr), ok = d.items.filter((x, k) => x.pr && (Prog.get(id, ikey(d, x, k)) || {}).ok).length; return `<a class="tcell${n === i + 1 ? ' on' : ''}" href="${esc(dayHref(i + 1))}" style="--tc:${esc(d.color)}"><span class="ti">${esc(d.icon || '')}</span><b>${esc(d.title)}</b><small>${ok === L.length ? '✅ ' : ''}${ok} / ${L.length}</small></a>`; }).join('');
}
function drawMap() {
  if (CUR.book.days.length && CUR.book.days.every(d => d.color)) return drawTopics();
  const { book, id, n } = CUR, N = book.days.length, cols = 5, rows = Math.ceil(N / cols), H = 150 + rows * 38 + 20;
  let b = `<svg viewBox="0 0 520 ${H}" role="img" aria-label="${N} ${esc(CUR.unit)}ийн зам"><path d="M0 120 L70 60 L120 95 L190 30 L260 90 L320 50 L400 100 L460 55 L520 90 V${H} H0Z" fill="rgba(255,255,255,.18)"/><path d="M0 140 L90 80 L150 120 L230 60 L300 120 L380 75 L450 125 L520 95 V${H} H0Z" fill="#eaf2ff"/>`;
  for (let i = 0; i < 40; i++) { const x = (i * 97) % 520, y = (i * 53) % 110 + 6; b += `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 2.6}" fill="#fff" opacity=".8"/>`; }
  const pts = []; for (let i = 0; i < N; i++) { const r = Math.floor(i / cols), c = i % cols, cc = r % 2 ? cols - 1 - c : c; pts.push([60 + cc * 100, 150 + r * 38]); }
  if (N > 1) b += `<path d="M${pts.map(p => p.join(' ')).join(' L')}" fill="none" stroke="#9db8ec" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
  pts.forEach(([x, y], i) => { const d = book.days[i], ok = dayDone(d, id), cur = n === i + 1; b += `<a href="#/b/${esc(id)}/${i + 1}" aria-label="${i + 1}-р ${esc(CUR.unit)}"><circle cx="${x}" cy="${y}" r="${cur ? 19 : 16}" fill="${ok ? '#0c8f84' : (cur ? '#ffbd2e' : '#fff')}" stroke="#17203d" stroke-width="${cur ? 3 : 2}"/><text x="${x}" y="${y + 5}" font-size="14" font-weight="900" text-anchor="middle" fill="${ok ? '#fff' : '#17203d'}">${i + 1}</text></a>`; });
  const last = pts[N - 1]; b += `<g transform="translate(${last[0] - 14},${last[1] + 20})"><path d="M14 0 v22" stroke="#17203d" stroke-width="2"/><path d="M14 0 l14 5 l-14 5z" fill="#e2412f"/></g></svg>`;
  $('#map').innerHTML = b;
}
// ⏱ Сэдвийн шалгалт: d.exam минут. Эхлэхээс өмнө бодлого харагдахгүй, явцад сэжүүр, бодолт, зөв бурууг харуулахгүй.
// Дууссаны дараа сэдэв энгийн хэлбэртээ орж, бодолт нээгдэнэ. Явц: "ex-<сэдвийн key>" мөр {ts эхэлсэн, tl минут, an хариунууд (-1 = бөглөөгүй), te дууссан, sc зөв тоо}.
// Хуудсыг хаах, дахин ачаалах нь цагийг зогсоохгүй.
const examShut = (bid, d) => !!d.exam && !Prog.get(bid, Exam.key(d))?.te; // дуусаагүй шалгалт: бодлогыг нь хаана ч харуулахгүй
const Exam = {
  tick: null,
  key: d => 'ex-' + (d.key || d.n),
  row: d => Prog.get(CUR.id, Exam.key(d)),
  on: d => !CUR.book.years && examShut(CUR.id, d),
  clock: ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
  finish(d) {
    const { id } = CUR, r = Exam.row(d); if (!r || r.te) return;
    clearInterval(Exam.tick);
    const end = Math.min(now(), r.ts + r.tl * 6e4), before = myTotal(); let sc = 0;
    d.items.forEach((it, k) => {
      if (!it.pr) return; const key = ikey(d, it, k), i = r.an[k] ?? -1, good = i === it.pr.answer; if (good) sc++;
      if (began(Prog.get(id, key))) return;
      Prog.set(id, key, good ? { f: r.ts, ok: end, pick: i, e: itemStars(it) } : { f: r.ts, w: 1, a: i < 0 ? [] : [i], at: [end] });
    });
    Prog.set(id, Exam.key(d), { ...r, te: end, sc });
    renderDay(); window.scrollTo({ top: $('.bar').offsetTop || 0 }); giftToast(before);
  },
  banner(d) {
    const r = Exam.row(d); if (!d.exam || !r?.te) return '';
    const L = d.items.filter(it => it.pr).length, pc = Math.round(r.sc / L * 100);
    return `<section class="exres"><b>⏱ Шалгалтын дүн: ${r.sc} / ${L} (${pc}%)</b><span>${Math.max(1, Math.round((r.te - r.ts) / 6e4))} минут зарцуулсан. ${pc === 100 ? 'Бүгд зөв, мундаг!' : 'Доор алдсан бодлогоо дахин бодоорой. «Гацлаа», бодолт одоо нээлттэй.'}</span></section>`;
  },
  html(d) {
    const r = Exam.row(d), L = d.items.filter(it => it.pr);
    if (!r) return `<section class="exin"><h3>⏱ ${d.exam} минутын шалгалт</h3><ul><li>${L.length} асуулт. Дэвтэр, харандаагаа бэлдээрэй.</li>${d.calc === 0 ? '<li>Тооны машин хэрэглэхгүй.</li>' : d.calc ? '<li>Тооны машин хэрэглэж болно.</li>' : ''}<li>Эхэлмэгц цаг явна, хуудсыг хаасан ч зогсохгүй.</li><li>Хариугаа дуустал сольж болно. Дууссаны дараа зөв, буруу, бодолт гарна.</li></ul>${dayLeft() < L.length ? '<p class="hint">📅 Өнөөдрийн үлдсэн шинэ бодлого энэ шалгалтад хүрэхгүй байна. Маргааш өгөөрэй.</p>' : '<button class="btn pri" id="exgo">Шалгалтыг эхлүүлэх ▶</button>'}</section>`;
    return `<div class="exbar"><span role="timer" aria-label="Үлдсэн цаг">⏱ <b id="exclk"></b></span><span id="excnt"></span></div>` + d.items.map((it, k) => !it.pr ? '' : `<div class="pair one"><div class="pr" id="x${k}"><span class="tag">Асуулт ${k + 1}</span><span class="starv">${starsTxt(itemStars(it))}</span>${Say.btn(it.pr.say)}<p class="q">${it.pr.q}</p>${picHtml(it.pr) ? `<div class="pic">${picHtml(it.pr)}</div>` : ''}<div class="opts" role="group" aria-label="Хариултын сонголт">${it.pr.choices.map((c, i) => `<button class="opt${r.an[k] === i ? ' pick' : ''}" data-k="${k}" data-i="${i}" aria-pressed="${r.an[k] === i}">${esc(c)}</button>`).join('')}</div></div></div>`).join('')
      + '<div class="exend" id="exend"><button class="btn pri" data-x="ask">Шалгалтаа дуусгах</button></div>';
  },
  bind(d) {
    const { id, n } = CUR, key = Exam.key(d), go = $('#exgo');
    clearInterval(Exam.tick);
    if (go) go.onclick = () => { if (!Exam.row(d)) Prog.set(id, key, { ts: now(), tl: d.exam, an: d.items.map(() => -1) }); renderDay(); $('.exbar')?.scrollIntoView(); };
    const r0 = Exam.row(d); if (!r0) return;
    const total = d.items.filter(it => it.pr).length, left = () => r0.ts + r0.tl * 6e4 - now(), done = () => d.items.filter((it, k) => it.pr && Exam.row(d).an[k] >= 0).length;
    const draw = () => {
      const c = $('#exclk'); if (!c || !CUR || CUR.id !== id || CUR.n !== n) return clearInterval(Exam.tick);
      if (left() <= 0) { toast('⏱ Цаг дууслаа. Хариултыг чинь шалгалаа.', 5000); return Exam.finish(d); }
      c.textContent = Exam.clock(left()); c.closest('.exbar').classList.toggle('low', left() < 3 * 6e4);
    };
    const count = () => { $('#excnt').textContent = `${done()} / ${total} хариулсан`; };
    $$('.opt[data-k]', $('#bookmain')).forEach(b => b.onclick = () => {
      if (left() <= 0) return draw();
      const r = Exam.row(d), an = [...r.an], k = +b.dataset.k, i = +b.dataset.i; an[k] = an[k] === i ? -1 : i; Prog.set(id, key, { ...r, an });
      $$('.opt', $('#x' + k)).forEach((o, j) => { o.classList.toggle('pick', an[k] === j); o.setAttribute('aria-pressed', an[k] === j); }); count();
    });
    const end = $('#exend'), idle = end.innerHTML;
    end.onclick = e => {
      const a = e.target.closest('[data-x]')?.dataset.x, miss = total - done();
      if (a === 'ask') end.innerHTML = `<div class="warn">${miss ? `${miss} асуулт хариулаагүй байна. ` : ''}Дуусгавал хариугаа солих боломжгүй. Дуусгах уу?<div class="btns"><button class="btn" data-x="no">Үргэлжлүүлэх</button><button class="btn pri" data-x="yes">Дуусгах</button></div></div>`;
      else if (a === 'no') end.innerHTML = idle; else if (a === 'yes') Exam.finish(d);
    };
    count(); Exam.tick = setInterval(draw, 1000); draw();
  }
};
function renderDay() {
  const { book, id, n, unit } = CUR, d = book.days[n - 1], N = book.days.length, exam = Exam.on(d);
  const got = d.items.reduce((s, it, k) => s + earned(Prog.get(id, ikey(d, it, k))), 0);
  const max = d.items.reduce((s, it) => s + (it.pr ? itemStars(it) : 0), 0);
  let h = `<article class="day${d.color ? ' tday' : ''}" id="day"${d.color ? ` style="--tc:${esc(d.color)}"` : ''}><div class="dh"><div class="num">${d.icon ? esc(d.icon) : n}</div><h2>${esc(d.title)}</h2><span class="dstars" id="ds">${fmtT(got)} / ${max} ★</span></div><div class="meter"><i id="mt" style="width:${max ? got / max * 100 : 0}%"></i></div>`;
  h += Exam.banner(d);
  if (d.theory && !exam) h += `<details class="theory"><summary>📖 Онол: дарж унш</summary><div class="tb">${d.theory}</div></details>`;
  if (d.story) h += `<div class="story">${LEO}<div class="bubble">${d.story}</div></div>`;
  if (d.idea) h += `<div class="idea">${BULB}<div><b>Гол санаа.</b> ${d.idea}</div></div>`;
  if (exam) h += Exam.html(d); else d.items.forEach((it, k) => { if (!book.years && it.sub && it.sub !== d.items[k - 1]?.sub) h += `<h3 class="subt">${esc(it.sub)}</h3>${it.note ? `<div class="subn">💡 ${it.note}</div>` : ''}`; h += `<div class="pair${it.ex && it.pr ? '' : ' one'}">${it.ex ? exHtml(it.ex, k) : ''}${it.pr ? `<div id="w${k}">${prHtml(it.pr, k)}</div>` : ''}</div>`; });
  h += `<div class="win${dayDone(d, id) ? ' on' : ''}" id="win">${LEO}<div>Шилдэг! ${book.years ? (d.year > 9999 ? dayName(n) + ' шалгалтын' : dayName(n) + 'ы') : `${n}-р ${esc(unit)}ийн`} бүх бодлогыг бодлоо. ${n < N ? 'Дараа нь ' + esc(dayName(n + 1)) + (book.years ? ' руу!' : ' рүү!') : 'Чи бүх дэвтрийг дуусгалаа!'}</div></div>`;
  h += `<div class="reward" id="rwd"></div>`;
  h += `<div class="navb"><button id="pv2" ${n < 2 ? 'disabled' : ''}>‹ ${n > 1 ? esc(dayName(n - 1)) : ''}</button><button id="nx2">${n < N ? esc(dayName(n + 1)) + ' ›' : 'Нүүр хуудас ›'}</button></div></article>`;
  $('#bookmain').innerHTML = h;
  $('#dn').textContent = book.years ? yearName(d.year) : `${n}-р ${unit} · ${N}-аас`;
  $('#pv').disabled = n < 2; $('#nx').disabled = n >= N;
  $('#pv2').onclick = () => location.hash = dayHref(n - 1);
  $('#nx2').onclick = () => location.hash = n < N ? dayHref(n + 1) : '#/';
  if (exam) Exam.bind(d); else d.items.forEach((it, k) => it.pr && bindPr(k));
  const th = $('#bookmain details.theory');
  if (th) th.addEventListener('toggle', () => { if (!th.open) return; const key = d.n + '-th', p = { ...(Prog.get(id, key) || {}) }; p.th = [...(p.th || []), Date.now()].slice(-20); Prog.set(id, key, p); });
  $$('.exsol', $('#bookmain')).forEach(el => el.addEventListener('toggle', () => {
    if (!el.open) return;
    const k = +el.dataset.k, it = d.items[k]; if (!it || !it.pr) return;
    const key = ikey(d, it, k), p = { ...(Prog.get(id, key) || {}) };
    p.xv = [...(p.xv || []), Date.now()].slice(-20); if (!p.f) p.f = Date.now(); Prog.set(id, key, p);
  }));
  Pics.fill($('#bookmain'));
  updateBookScore(); Prog.setState(Prog.state);
}
function dayStarted(d) { return d.items.some((it, k) => Prog.get(CUR.id, ikey(d, it, k))); }
function exHtml(ex, k) {
  return `<div class="ex"><span class="tag">Жишээ ${k + 1}</span><span class="src">${esc(ex.src || '')}</span><p class="q">${ex.q}</p>${ex.pic ? `<div class="pic">${ex.pic}</div>` : ''}<details class="exsol" data-k="${k}"><summary>📘 Жишээний бодолтыг харах</summary><p class="sol">${ex.sol}</p></details></div>`;
}
// Дахин бодож байгаа бодлогын түр явц: зөв бодох хүртэл хадгалсан явцад хүрэхгүй.
const REDO = {};
function fixHtml(p, stars) {
  if (!needFix(p)) return '<button class="solbtn fixbtn" data-a="redo">🔁 Дахин бодох</button>'; const g = fixGain(p, stars), plus = g ? `+${fmtS(g)} ★` : '';
  const m = fixWait(p); return m ? `<p class="hint">✏️ ${m} минутын дараа ${g ? `алдаагүй дахин бодвол ${plus} авна` : 'дахин бодож алдаагаа засаж болно'}.</p>` : `<button class="solbtn fixbtn" data-a="redo">✏️ Дахин бодож алдаагаа засах ${plus ? `<span class="free">${plus}</span>` : ''}</button>`;
}
// Хариугаа бичих бодлого: "choice" бодлогод "inp": 1 гэвэл сонголтын оронд хариуг нь бичнэ. Зөв хариу нь choices[answer], тоо байх ёстой.
const Typed = {
  // "1 234,5", "3/4", "3:20", "45 км" → тоо. Тоо биш бол null
  val(t) {
    const m = String(t == null ? '' : t).trim().replace(/−/g, '-').replace(/(\d)[\s\u00a0]+(?=\d)/g, '$1').match(/^(-?\d+(?:[.,]\d+)?)(?:\s*([\/:])\s*(\d+))?\s*(?:[^\d\s][^\d]*)?$/);
    if (!m) return null;
    const a = +m[1].replace(',', '.'); if (!m[2]) return a;
    return m[2] === ':' ? a * 60 + +m[3] : +m[3] ? a / +m[3] : null;
  },
  on(pr) { return !!pr.inp && pr.type === 'choice' && this.val(pr.choices[pr.answer]) != null; },
  same(x, y) { return x != null && y != null && Math.abs(x - y) < 1e-9; },
  html(pr, p, k) {
    const right = pr.choices[pr.answer], tried = !p.ok && (p.ty || []).length ? `<p class="hint">Туршсан: ${p.ty.map(t => `<s>${esc(t)}</s>`).join(', ')}</p>` : '';
    return `<form class="ansf" autocomplete="off"><label for="a${k}">Хариу</label><input type="text" id="a${k}" maxlength="14" inputmode="${/[\/:]/.test(right) ? 'text' : 'decimal'}" enterkeyhint="done" ${p.ok ? `value="${esc(right)}" disabled` : ''}>${p.ok ? '' : '<button class="btn pri">Шалгах</button>'}</form>${tried}`;
  }
};
function prHtml(pr, k) {
  const { id, book, n } = CUR, d = book.days[n - 1], key = ikey(d, d.items[k], k), again = REDO[id + '|' + key], saved = Prog.get(id, key), p = again || saved || {}, stars = pr.stars || 1;
  const st = statusOf(p), ok = !!p.ok;
  const cls = ok ? (p.v || p.self === 0 ? ' ws done' : ' ok done') : '';
  const pot = calcE(stars, p);
  let h = `<div class="pr${cls}" id="p${k}"><span class="tag">Бодлого ${k + 1}</span><span class="starv" title="${stars} од">${starsTxt(stars)}</span> <span class="src">${esc(pr.src || '')}</span> ${cntHtml(saved)}${Say.btn(pr.say)}<p class="q">${pr.q}</p>${picHtml(pr) ? `<div class="pic">${picHtml(pr)}</div>` : ''}`;
  if (pr.type === 'self') {
    if (!p.v) h += `<div class="self">Дэвтэртээ бодоод хариугаа гаргасны дараа бодолттой тулгаарай.<div class="btns"><button class="btn pri" data-a="reveal">Бодоод дууссан, бодолттой тулгах</button></div></div>`;
    else {
      h += `<div class="solw">${pr.sol}${pr.ans ? `<p><b>Хариу: ${pr.ans}</b></p>` : ''}</div>`;
      if (!ok) h += `<div class="self">Чиний хариу зөв гарсан уу? Үнэнээ дараарай.<div class="btns"><button class="btn ok" data-a="selfok">✓ Зөв гарсан</button><button class="btn no" data-a="selfbad">✗ Буруу гарсан</button></div></div>`;
    }
  } else if (pr.type === 'multi') {
    const pk = p.pk || {}, bad = p.a || [];
    pr.parts.forEach((pt, j) => {
      const done = pk[j] != null;
      h += `<div class="part${done ? ' pdone' : ''}">${pt.label ? `<p class="plab">${esc(pt.label)}</p>` : ''}<div class="opts" role="group" aria-label="${esc(pt.label || 'Хариулт')}">${pt.choices.map((c, i) => {
        const isBad = !ok && bad.includes(j + ':' + i), good = done && pk[j] === i;
        return `<button class="opt${isBad ? ' bad' : ''}${good ? ' good' : ''}" data-p="${j}" data-i="${i}" ${done || isBad || ok ? 'disabled' : ''}>${esc(c)}</button>`;
      }).join('')}</div></div>`;
    });
  } else if (Typed.on(pr)) h += Typed.html(pr, p, k);
  else {
    h += `<div class="opts" role="group" aria-label="Хариултын сонголт">${pr.choices.map((c, i) => {
      const bad = !ok && (p.a || []).includes(i), good = ok && p.pick === i;
      return `<button class="opt${bad ? ' bad' : ''}${good ? ' good' : ''}" data-i="${i}" ${ok || bad ? 'disabled' : ''}>${esc(c)}</button>`;
    }).join('')}</div>`;
  }
  let fb = '';
  if (ok && p.r) fb = `Алдаагаа заслаа! Нийт ${fmtS(p.e)} од авлаа.`;
  else if (again && !needFix(saved)) fb = p.w ? 'Арай өөр байна. Дахин бодоод үз!' : 'Дахин бодож байна. Авсан од чинь хэвээр үлдэнэ.';
  else if (again) fb = p.w ? 'Арай өөр байна. Зөвийг нь олоод, 10 минутын дараа дахин оролдоорой.' : 'Дахин бодож байна: алдаагүй бодвол од нэмэгдэнэ.';
  else if (ok) fb = p.e ? `${STAR.replace('<svg', '<svg style="width:22px;display:inline;vertical-align:-4px"')} Зөв! +${fmtS(p.e)} од авлаа.${p.v && p.self == null ? ' (бодолт харсан тул хагас)' : p.h && p.self == null ? ' (сэжүүр авсан тул −25%)' : ''}${p.gb ? ' ' + GIFT_TXT : ''}` : (p.self === 0 ? 'Дараагийн удаа заавал чадна! Бодолтыг сайн ойлгоорой.' : 'Зөв.');
  else if (p.w && pr.type !== 'self') fb = `Арай өөр байна. Дахин бодоод үз! Одоо ${fmtS(pot)} од авах боломжтой.`;
  else if (pr.type === 'multi' && p.pk && Object.keys(p.pk).length) fb = `Зөв! Үлдсэн хэсгүүдийг бодоорой.`;
  h += `<p class="fb${ok ? (p.e ? ' y' : '') : (p.w ? ' n' : '')}" id="f${k}" aria-live="polite">${fb}</p>`;
  if (p.h && pr.hint && !ok) h += `<div class="hintbox">💡 <b>Сэжүүр:</b> ${pr.hint}</div>`;
  if (pr.type !== 'self') {
    if (ok && pr.hint) h += `<details><summary>💡 Сэжүүр <span class="free">од хасагдахгүй</span></summary><p>${pr.hint}</p></details>`;
    if (p.vs || ok) h += `<details ${p.vs && !ok ? 'open' : ''}><summary>Бодолтыг харах${ok ? ' <span class="free">од хасагдахгүй</span>' : ''}</summary><p>${pr.sol}</p></details>`;
    else if (!again) h += `<div id="sb${k}">${pr.hint && !p.h ? `<button class="solbtn hintbtn" data-a="hint">💡 Сэжүүр авах <span class="cost">−${fmtS(pot - pot * 0.75)} ★</span></button>` : ''}<button class="solbtn" data-a="ask">Бодолтыг харах <span class="cost">−${fmtS(pot - (p.h ? pot / 0.75 : pot) / 2)} ★</span></button></div>`;
  }
  if (!ok || needFix(p)) h += `<div id="g${k}"></div>`;
  if (ok) h += fixHtml(p, stars);
  return h + '</div>';
}
function bindPr(k) {
  const { id, book, n } = CUR, d = book.days[n - 1], it = d.items[k], pr = it.pr, key = ikey(d, it, k), stars = pr.stars || 1;
  const w = $('#w' + k);
  const rerender = () => { w.innerHTML = prHtml(pr, k); Pics.fill(w); bindPr(k); };
  const rk = id + '|' + key, cur = () => ({ ...(REDO[rk] || Prog.get(id, key) || {}) });
  const save = p => { if (REDO[rk]) { REDO[rk] = p; return; } if (!p.f) p.f = Date.now(); Prog.set(id, key, p); };
  Help.mount($('#g' + k), id, key, it, () => $('.q', w).scrollIntoView({ block: 'center', behavior: 'smooth' }));
  // Шинэ бодлого эхлэх эрх дууссан бол хариултыг авахгүй, тайлбар харуулна.
  const stop = () => { if (REDO[rk] || may(id, key)) return false; const f = $('#f' + k); f.className = 'fb n'; f.innerHTML = `📅 ${fullText()} <a href="#/fix">📝 Өнөөдрийн алдсан бүх бодлогууд</a>`; return true; };
  const missed = () => { tally(id, key, false); mend(id, key, stars, false); };
  // Дахин бодолт дууслаа: алдаагүй бол засах одыг нэмнэ. Засах алдаагүй бодлогод од өөрчлөгдөхгүй.
  const redone = (clean, good = true) => {
    const before = myTotal(); delete REDO[rk]; tally(id, key, good); const g = mend(id, key, stars, clean); rerender();
    if (g) afterSolve(g, before, pr, 0); else toast(!good ? 'Бодолтыг сайн ойлгоод дахин оролдоорой.' : clean ? '👏 Дахин зөв бодлоо!' : 'Зөв хариуг оллоо!');
  };
  $$('.opt', w).forEach(b => b.onclick = () => {
    const p = cur(); if (p.ok || stop()) return;
    const i = +b.dataset.i;
    if (pr.type === 'multi') {
      const jx = +b.dataset.p, pt = pr.parts[jx];
      p.pk = { ...(p.pk || {}) };
      if (i === pt.answer) {
        p.pk[jx] = i;
        if (pr.parts.every((_, q) => p.pk[q] != null)) {
          if (REDO[rk]) return redone(!p.w);
          p.ok = Date.now(); p.e = calcE(stars, p); Help.gift(p, stars);
          const before = myTotal(); save(p); rerender(); afterSolve(p.e, before, pr, p.w); return;
        }
      } else { p.w = (p.w || 0) + 1; p.a = [...(p.a || []), jx + ':' + i]; p.at = [...(p.at || []), Date.now()]; if (REDO[rk]) missed(); }
      save(p); rerender(); return;
    }
    choose(p, i);
  });
  function choose(p, i) {
    if (i === pr.answer) {
      if (REDO[rk]) return redone(!p.w);
      p.ok = Date.now(); p.pick = i; p.e = calcE(stars, p); Help.gift(p, stars);
      const before = myTotal();
      save(p); rerender(); afterSolve(p.e, before, pr, p.w);
    } else { p.w = (p.w || 0) + 1; p.a = [...(p.a || []), i]; p.at = [...(p.at || []), Date.now()]; if (REDO[rk]) missed(); save(p); rerender(); }
  }
  const form = $('.ansf', w);
  if (form) form.onsubmit = e => {
    e.preventDefault();
    const right = pr.choices[pr.answer], p = cur(), el = $('input', form), v = Typed.val(right.includes(':') ? el.value.trim().replace(/[.,\s]+/, ':') : el.value), // цагийг 3.06 гэж бичсэн ч 3:06 гэж үзнэ
      f = $('#f' + k); if (p.ok || stop()) return;
    const say = t => { f.className = 'fb n'; f.textContent = t; el.focus(); };
    if (v == null) return say(el.value.trim() ? 'Хариугаа тоогоор бичээрэй.' : 'Эхлээд хариугаа бичээрэй.');
    if ((p.ty || []).some(t => Typed.same(Typed.val(right.includes(':') ? t.replace(/[.,\s]+/, ':') : t), v))) return say('Энэ хариуг аль хэдийн туршсан. Өөрөөр бодоод үзээрэй.');
    const i = Typed.same(Typed.val(right), v) ? pr.answer : pr.choices.findIndex(c => Typed.same(Typed.val(c), v));
    if (i !== pr.answer) p.ty = [...(p.ty || []), el.value.trim()];
    choose(p, i);
  };
  $$('[data-a]', w).forEach(b => b.onclick = () => {
    const a = b.dataset.a, p = cur();
    if (a === 'redo') { if (!needFix(p) || !fixWait(p)) REDO[rk] = {}; rerender(); return; }
    if (stop()) return;
    if (a === 'hint') {
      $('#sb' + k).innerHTML = `<div class="warn">Сэжүүр авбал ${fmtS(calcE(stars, p) * 0.25)} од хасагдаж, ${fmtS(calcE(stars, p) * 0.75)} од авах боломж үлдэнэ (25%). Авах уу?<div class="btns"><button class="btn" data-b="no">Үгүй, өөрөө бодъё</button><button class="btn pri" data-b="yes">Тийм, сэжүүр авъя</button></div></div>`;
      $('[data-b=no]', w).onclick = rerender;
      $('[data-b=yes]', w).onclick = () => { const q = { ...(Prog.get(id, key) || {}) }; if (!q.ok && !q.h) q.h = Date.now(); save(q); rerender(); };
    } else if (a === 'ask') {
      $('#sb' + k).innerHTML = `<div class="warn">Бодолтыг харвал од тал хувь нь л болно: ${fmtS(calcE(stars, { ...p, v: 1 }))} од авах боломж үлдэнэ. Эхлээд дахин нэг оролдох уу?<div class="btns"><button class="btn" data-b="no">Үгүй, өөрөө бодъё</button><button class="btn no" data-b="yes">Тийм, бодолтыг харъя</button></div></div>`;
      $('[data-b=no]', w).onclick = rerender;
      $('[data-b=yes]', w).onclick = () => { const q = { ...(Prog.get(id, key) || {}) }; if (!q.ok && !q.v) q.v = Date.now(); q.vs = 1; save(q); rerender(); };
    } else if (a === 'reveal') { p.v = Date.now(); save(p); rerender(); }
    else if (a === 'selfok' || a === 'selfbad') {
      if (REDO[rk]) return redone(a === 'selfok', a === 'selfok');
      const before = myTotal();
      p.ok = Date.now(); p.self = a === 'selfok' ? 1 : 0; p.e = p.self ? stars : 0; save(p); rerender(); afterSolve(p.e, before, pr, p.w);
    }
  });
}
function afterSolve(e, before, pr, w) {
  const { id, book, n } = CUR, d = book.days[n - 1];
  if (e > 0) { const pl = $('#plus'); pl.textContent = '+' + fmtS(e) + ' ★'; pl.classList.remove('go'); void pl.offsetWidth; pl.classList.add('go'); }
  const got = d.items.reduce((s, it, k) => s + earned(Prog.get(id, ikey(d, it, k))), 0);
  const max = d.items.reduce((s, it) => s + (it.pr ? itemStars(it) : 0), 0);
  $('#ds').textContent = `${fmtT(got)} / ${max} ★`; $('#mt').style.width = (max ? got / max * 100 : 0) + '%';
  if (dayDone(d, id)) { $('#win').classList.add('on'); window.Praise.done(); } else if (e > 0) { const hard = (pr.stars || 1) >= 3; if (window.Praise.ok({ hard, w })) window.Praise.warm(hard); }
  updateBookScore();
  const after = myTotal();
  const r = (Prog.kid.rewards || []).filter(r => before < r.stars && after >= r.stars);
  if (r.length) { const el = $('#rwd'); el.innerHTML = `🎁 Баяр хүргэе! Чи «${esc(r.map(x => x.text).join('», «'))}» шагнал авах эрхтэй боллоо. Ээж аавдаа хэлээрэй!`; el.classList.add('on'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  setTimeout(rankParty, 900);
}

/* ---------------- Долоо хоногийн тайлан: js/report.js ---------------- */
const loadReport = () => Promise.all([need('link', { rel: 'stylesheet', href: 'css/report.css' }), need('script', { src: 'js/report.js' })]);
const progOf = rows => { const P = {}; (rows || []).forEach(r => { (P[r.book] || (P[r.book] = {}))[r.item] = cleanP(r.data); }); return P; };
const itemsOf = (books, P, bookOf) => books.flatMap(bm => (bookOf(bm.id)?.days || []).flatMap(d => (d.items || []).flatMap((it, k) => { if (!it.pr) return []; const p = (P[bm.id] || {})[ikey(d, it, k)]; return [{ bm, d, k, it, p, key: ikey(d, it, k), s: statusOf(p) }]; })));
const maxOf = P => Object.entries(P[LITTLE] || {}).filter(([k]) => /^max-\d{8}$/.test(k)).map(x => x[1]);
// books: нэвтрээгүй эцэг эхэд серверээс ирсэн нэмэлт дэвтрийн товч (сэдэв, од)
async function weekReport(el, name, rows, books) {
  const P = progOf(rows), L = Data.catalog.filter(b => P[b.id]), own = Object.fromEntries((books || []).map(b => [b.id, b]));
  const got = {}; await Promise.all(L.map(async b => { got[b.id] = own[b.id] || await Data.book(b.id); }));
  const tests = Object.entries(P[TEST] || {}).filter(([k, r]) => /^\d{8}(-2)?$/.test(k) && r.ok && r.tq).sort(); if (tests.length) { await loadTest(); await window.DTest.load(window.DTest.booksOf(tests.map(x => x[1]))); }
  window.Report.show(el, name, itemsOf(L, P, id => got[id]).filter(x => x.p), maxOf(P), { tests: tests.map(x => x[1]), testHtml: r => window.DTest.review(r), began, startOf, slipped, needFix, earned, fmtT, now, fmtTime, problem: famProblem, fill: el => Pics.fill(el) });
}
// Төстэй жишээ бодолттойгоо. Жишээ нь одтой бодлого биш тул хариуг нь харах нь од, хязгаарт нөлөөлөхгүй.
const exBox = (ex, go = '') => `<details class="exbox"><summary>🔎 Төстэй жишээ үзэх</summary><p class="q">${ex.q}</p>${ex.pic ? `<div class="pic">${ex.pic}</div>` : ''}<div class="sol">${ex.sol || ''}</div>${go}</details>`;
// Шатрын байрлал: зөвхөн зураг
const miniBoard = pr => `<div class="mini-ch" role="img" aria-label="Шатрын байрлал">${pr.fen.split(' ')[0].split('/').map((row, y) => [...row.replace(/\d/g, n => ' '.repeat(+n))].map((c, x) => `<span class="${(x + y) % 2 ? 'k' : ''}">${c !== ' ' ? `<img src="img/chess/${/[A-Z]/.test(c) ? 'w' : 'b'}${c.toUpperCase()}.svg?2" alt="">` : pr.kind === 'stars' && pr.s.includes('abcdefgh'[x] + (8 - y)) ? '⭐' : ''}</span>`).join('')).join('')}</div>`;
const mvTxt = m => `${m.slice(0, 2)} → ${m.slice(2, 4)}`;
// Алдсан бодлого эцэг эх, админд: асуулт, хүүхдийн сонгосон буруу хариу, зөв хариу, бодолт
function famProblem(x) {
  const pr = x.it.pr, p = x.p, picked = p.a || [];
  if (!pr.q) return '<p class="hint">Энэ нэмэлт дэвтрийн асуултыг зөвхөн админ харна.</p>';
  const opts = (L, a, bad) => `<ul class="bopts">${L.map((c, i) => `<li class="${i === a ? 'good' : bad(i) ? 'badl' : ''}">${i === a ? '✓ ' : bad(i) ? '✗ ' : ''}${esc(c)}</li>`).join('')}</ul>`;
  const key = '<p class="hint">✓ зөв хариу, ✗ хүүхдийн сонгосон буруу хариу</p>', sol = t => t ? `<details><summary>📘 Бодолт харах</summary><div class="sol">${t}</div></details>` : '';
  let h = `${Say.btn(pr.say)}<p class="q">${pr.q}</p>${picHtml(pr) ? `<div class="pic">${picHtml(pr)}</div>` : ''}`;
  if (pr.type === 'multi') h += pr.parts.map((pt, j) => (pt.label ? `<p>${esc(pt.label)}</p>` : '') + opts(pt.choices, pt.answer, i => picked.includes(j + ':' + i))).join('') + key;
  else if (Typed.on(pr)) h += `<p><b>Зөв хариу: ${esc(pr.choices[pr.answer])}</b></p>${(p.ty || []).length ? `<p>Хүүхдийн бичсэн буруу хариу: ${p.ty.map(esc).join(', ')}</p>` : ''}`;
  else if (pr.type === 'choice' || pr.choices && typeof pr.choices[0] === 'string' && pr.type !== 'little') h += opts(pr.choices, pr.answer, i => picked.includes(i)) + key;
  else if (pr.type === 'self') h += `${pr.ans ? `<p><b>Зөв хариу: ${pr.ans}</b></p>` : ''}<p class="hint">Дэвтэр дээрээ бодоод өөрөө шалгадаг бодлого тул хүүхдийн хариу хадгалагдаагүй.</p>`;
  else if (pr.fen) { const first = pr.tree ? Object.keys(pr.tree)[0] : pr.mv?.[0]; h += (pr.pre ? `<p class="hint">Өрсөлдөгч ${mvTxt(pr.pre)} нүүсний дараа бодно.</p>` : '') + miniBoard(pr) + sol([first ? `<p><b>Эхний зөв нүүдэл:</b> ${mvTxt(first)}</p>` : '', pr.why ? `<p>${pr.why}</p>` : '', ...(pr.tips || []).map(t => `<p>💡 ${t}</p>`)].join('')); return h; }
  else if (pr.kind === 'eq') { h += `<p><b>Зөв хариу: X = ${esc(pr.s)}</b></p>` + sol([...(pr.steps || []), pr.why || ''].map(t => `<p>${t}</p>`).join('')); return h; }
  else return h + sol(pr.why || (pr.type === 'little' ? pr.sol : '')) + '<p class="hint">Дэлгэц дээр тоглож боддог даалгавар. Хүүхэдтэйгээ хамт тоглоомыг нь нээж үзээрэй.</p>';
  return h + sol(pr.sol) + (x.it.ex ? exBox(x.it.ex) : '');
}
// Эцэг эх өөрийн энгийн бүртгэлээр (PIN) нэвтэрч, өөрт нь холбосон хүүхдийн тайланг уншина. Холбоосыг серверт шалгана.
async function viewFamily() {
  document.documentElement.style.setProperty('--band', '#3b3f8f');
  app.innerHTML = '<p class="loading">Ачаалж байна…</p>';
  const hash = location.hash, [r] = await Promise.all([API.familyReport(Session.get().token), loadReport()]);
  if (location.hash !== hash) return;
  app.innerHTML = topBar('<a class="pill" href="#/">Буцах</a>') + `<main class="wrap">${r.kids.length ? '<div class="wk-act"><button class="btn" id="wpr">🖨 Хэвлэх, PDF болгох</button></div>' + r.kids.map(() => '<div class="fk"><p class="loading">Ачаалж байна…</p></div>').join('') : '<p class="panel">Энэ бүртгэлд хүүхэд холбоогүй байна.</p>'}</main>`;
  if ($('#wpr')) $('#wpr').onclick = () => window.print();
  await Promise.all($$('.fk').map((el, i) => weekReport(el, r.kids[i].name, r.kids[i].rows, r.books)));
}
// Нүүр хуудасны товч зөвхөн хүүхэд холбосон бүртгэлд гарна.
async function familyBtn(el) {
  try { const L = await API.familyKids(Session.get().token); if (L.length) el.innerHTML = homeBar('grn', '#/family', '👪', `Долоо хоногийн тайлан: ${L.map(esc).join(', ')}`); } catch (e) { /* офлайн: товчгүй */ }
}

/* ---------------- Эцэг эхийн хэсэг ---------------- */
const fmtTime = t => { if (!t) return ''; const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const loadAdmin = () => Promise.all([need('link', { rel: 'stylesheet', href: 'css/admin.css' }), need('script', { src: 'js/admin.js' })]);
const ROLES = { kid: 'Хүүхэд', parent: 'Эцэг эх', admin: 'Админ' };
const Parent = {
  kids: [],
  async route(parts) {
    document.documentElement.style.setProperty('--band', '#3b3f8f');
    if (!Admin.token) return this.login();
    try { this.kids = await API.adminKids(Admin.token); }
    catch (e) { if (e.code === 'NOT_ADMIN') { Admin.clear(); return this.login(); } throw e; }
    const tab = parts[0] || 'home';
    const tabs = [['home', 'Самбар'], ['kids', 'Бүртгэл'], ['week', '7 хоног'], ['report', 'Тайлан'], ['stats', 'Статистик'], ['bank', 'Бодлогын сан'], ['settings', 'Тохиргоо'], ...(CLOUD ? [['safe', 'Нөөц, түүх']] : [])];
    app.innerHTML = topBar(`<a class="pill" href="#/">Хүүхдийн хэсэг</a><button class="pill" id="aout">Гарах</button>`) +
      `<main class="wrap"><nav class="tabs">${tabs.map(([k, t]) => `<a href="#/parent/${k}" class="${tab === k ? 'on' : ''}">${t}</a>`).join('')}</nav>${tab === 'home' ? Install.btn() : ''}<div id="pmain"></div></main>`;
    $('#aout').onclick = () => { API.logout(Admin.token); Admin.clear(); location.hash = '#/'; };
    const m = $('#pmain');
    if (SS.get('mt_must_change', false)) return this.mustChange(m);
    if (tab === 'home' || tab === 'safe') { await loadAdmin(); return window.AdminUI[tab](m, this.kids); }
    if (tab === 'kids') return this.kidsTab(m, parts[1]);
    if (tab === 'report') return this.report(m, parts[1]);
    if (tab === 'week') return this.week(m, parts[1]);
    if (tab === 'stats') { await Promise.all([loadAdmin(), need('script', { src: 'js/stats.js' })]); return window.Stats.view(m, this.kids); }
    if (tab === 'bank') return Bank.view(m, parts.slice(1));
    if (tab === 'settings') return this.settingsTab(m);
  },
  async login() {
    let first = false;
    if (!CLOUD) first = !Local.db().admin;
    app.innerHTML = topBar(`<a class="pill" href="#/">Буцах</a>`) + `<div class="login"><h1>Админы панел</h1>
      <p class="sub">${first ? 'Анх удаа орж байна. Нэвтрэх нэр, нууц үгээ шинээр зохиогоорой.' : 'Нэвтрэх нэр, нууц үгээ оруулна уу.'}</p>
      <form class="panel form" id="alf"><label>Нэвтрэх нэр<input type="text" id="aun" autocomplete="username" autocapitalize="none" required></label><label>Нууц үг${first ? ' (10+ тэмдэгт)' : ''}<input type="password" id="apw" autocomplete="${first ? 'new-password' : 'current-password'}" required></label><p class="err" id="aerr"></p><button class="btn pri">Нэвтрэх</button></form></div>`;
    $('#aun').focus();
    $('#alf').onsubmit = async e => {
      e.preventDefault(); $('#aerr').textContent = '';
      try { const r = await API.adminLogin($('#aun').value, $('#apw').value); if (r.error) throw r; Admin.set(r.token); if (r.must_change) SS.set('mt_must_change', true); this.route(location.hash.replace(/^#\/?parent\/?/, '').split('/').filter(Boolean)); }
      catch (err) { $('#aerr').textContent = errText(err); }
    };
  },
  mustChange(m) {
    m.innerHTML = `<form class="panel form" id="mcf"><h2>Шинэ нууц үг тохируулах</h2><p class="hint">Анхны нууц үгийг заавал солих хэрэгтэй.</p><label>Нэвтрэх нэр (хүсвэл солино)<input type="text" id="nu" minlength="3" autocapitalize="none" autocomplete="username" placeholder="жишээ: olz"></label><label>Шинэ нууц үг (10+ тэмдэгт)<input type="password" id="np1" required minlength="10" autocomplete="new-password"></label><label>Дахин<input type="password" id="np2" required autocomplete="new-password"></label><p class="err" id="mce"></p><button class="btn pri">Хадгалах</button></form>`;
    $('#mcf').onsubmit = async e => {
      e.preventDefault(); if ($('#np1').value !== $('#np2').value) { $('#mce').textContent = 'Хоёр нууц үг таарахгүй байна.'; return; }
      try { if ($('#nu').value.trim()) await API.adminSetUser(Admin.token, $('#nu').value); const r = await API.adminSetPass(Admin.token, $('#np1').value); if (r && r.error) throw r; SS.del('mt_must_change'); toast('Нууц үг солигдлоо.'); route(); } catch (err) { $('#mce').textContent = errText(err); }
    };
  },
  async kidsTab(m, editId) {
    const kid = editId === 'new' ? { id: null, name: '', books: Data.catalog.filter(b => !b.play).map(b => b.id), rewards: [] } : this.kids.find(k => k.id === editId);
    const fam = await API.adminFamily(Admin.token).catch(() => null), kidsOf = id => (fam || []).filter(f => f.parent === id).map(f => f.kid);
    if (kid) {
      const groups = {}; Data.catalog.filter(b => !b.all && !b.with).forEach(b => (groups[b.group || 'Бусад'] = groups[b.group || 'Бусад'] || []).push(b));
      m.innerHTML = `<form class="panel form" id="kf"><h2>${kid.id ? esc(kid.name) + ' — засах' : 'Бүртгэл нэмэх'}</h2>
        <label>Төрөл<select id="krl">${Object.entries(ROLES).map(([v, t]) => `<option value="${v}" ${(kid.role || 'kid') === v ? 'selected' : ''}>${t}</option>`).join('')}</select><span class="hint" id="krh"></span></label>
        <label>Нэр <span class="hint">Уншдаггүй хүүхдийн нэрийн өмнө эможи тавибал (🐰 Нэр) түүгээр өөрийгөө танина. Энэ нэрээр нэвтэрнэ (эможигүй, кирилл латин аль нь ч болно).</span><input type="text" id="kn" value="${esc(kid.name)}" required maxlength="30"></label>
        <label>Нууц үг <span class="hint">4 цифр эсвэл 6-40 тэмдэгт.${kid.id ? ' Хоосон үлдээвэл хуучнаараа. Мартвал энд шинийг бичнэ.' : ''}</span><input type="text" id="kp" maxlength="40" autocapitalize="none" autocorrect="off" spellcheck="false" ${kid.id ? '' : 'required'} autocomplete="off"></label>
        <label>Анги <span class="hint">🎯 Өдрийн шалгалтын бодлого энэ ангиар гарна.</span><select id="kgr"><option value="">Автомат: дэвтрээр нь</option>${DayTest.GRADES.map(g => `<option value="g${g}" ${DayTest.set(kid) === g ? 'selected' : ''}>${g}-р анги</option>`).join('')}</select></label>
        <fieldset id="kbk" style="border:0;padding:0;margin:0"><legend style="font-weight:900;font-size:14px;margin-bottom:4px">Дэвтрүүд</legend>
        <button type="button" class="btn sm" id="k5">5 настай: зөвхөн зурагт IQ тоглоом</button>
        ${Object.entries(groups).map(([g, list]) => `<p class="hint" style="margin:8px 0 2px">${esc(g)}</p>` + list.map(b => `<label class="chk"><input type="checkbox" value="${esc(b.id)}" ${(kid.books || []).includes(b.id) ? 'checked' : ''}> ${[b, ...Data.catalog.filter(x => x.with === b.id)].map(x => esc(x.title)).join(' + ')} <span class="hint">${b.count + Data.catalog.filter(x => x.with === b.id).reduce((n, x) => n + x.count, 0)} бодлого</span></label>`).join('')).join('')}</fieldset>
        <label>Шагнал (мөр бүрт: од - шагнал)<textarea id="kr" placeholder="50 - Кино үзэх&#10;150 - Дуртай хоол&#10;300 - Шинэ ном">${esc((kid.rewards || []).map(r => r.stars + ' - ' + r.text).join('\n'))}</textarea></label>
        <label>Өдрийн шинэ бодлогын дээд тоо <span class="hint">хоосон бол нийтийн тохиргоо (${Data.settings.dayLimit ?? 100}). 0 гэвэл хязгааргүй.</span><input type="number" id="kdl" min="0" max="5000" value="${kid.day_limit ?? ''}" placeholder="${Data.settings.dayLimit ?? 100}"></label>
        <label class="chk"><input type="checkbox" id="krc" ${kid.in_race === false ? '' : 'checked'}> 🏆 Уралдааны самбарт харуулах</label>
        ${fam && this.kids.some(k => k.id !== kid.id) ? `<fieldset id="kfam" style="border:0;padding:0;margin:0"><legend style="font-weight:900;font-size:14px;margin-bottom:4px">Энэ хүн хэний эцэг эх вэ?</legend><p class="hint" style="margin:0">Сонговол өөрийн нэр, нууц үгээр ороод зөвхөн тэр хүүхдийн долоо хоногийн тайланг харна. Хүүхдийн бүртгэлд хоосон үлдээнэ.</p>${this.kids.filter(k => k.id !== kid.id).map(k => `<label class="chk"><input type="checkbox" value="${esc(k.id)}" ${kidsOf(kid.id).includes(k.id) ? 'checked' : ''}> ${esc(k.name)}</label>`).join('')}</fieldset>` : ''}
        <p class="err" id="kerr"></p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri">Хадгалах</button><a class="btn" href="#/parent/kids">Болих</a>${kid.id ? '<button type="button" class="btn no" id="kdel">Устгах</button>' : ''}</div></form>`;
      $('#k5').onclick = () => $$('#kbk input[type=checkbox]').forEach(c => { c.checked = c.value === LITTLE; });
      $('#kf').onsubmit = async e => {
        e.preventDefault();
        const rewards = $('#kr').value.split('\n').map(l => l.match(/^\s*(\d+)\s*[-–:=.]?\s*(.+)$/)).filter(Boolean).map(x => ({ stars: +x[1], text: x[2].trim() }));
        const k = { id: kid.id, name: $('#kn').value, pin: $('#kp').value.trim() || null, books: [...$$('#kbk input[type=checkbox]:checked').map(c => c.value), $('#kgr').value].filter(Boolean), rewards, role: $('#krl').value, day_limit: $('#kdl').value === '' ? null : Math.max(0, Math.min(5000, Math.floor(+$('#kdl').value) || 0)), in_race: $('#krc').checked };
        try { const id = await API.adminSaveKid(Admin.token, k); if ($('#kfam')) await API.adminSaveFamily(Admin.token, id, $$('#kfam input:checked').map(c => c.value)); toast('Хадгаллаа.'); location.hash = '#/parent/kids'; } catch (err) { $('#kerr').textContent = errText(err); }
      };
      const roleUi = () => { const v = $('#krl').value; $('#krh').textContent = v === 'admin' ? 'Нүүр хуудсанд нь «⚙️ Админ» товч гарна. Панелд орохдоо админы нууц үгээ заавал оруулна.' : v === 'parent' ? 'Доор хүүхдийг нь холбовол долоо хоногийн тайланг нь харна.' : ''; if ($('#kfam')) $('#kfam').hidden = v === 'kid' && !$('#kfam input:checked'); };
      $('#krl').onchange = roleUi; roleUi();
      if (kid.id) { const x = document.createElement('div'); m.append(x); loadAdmin().then(() => window.AdminUI.account(x, kid)).catch(() => {}); }
      if (kid.id) { let arm = 0; $('#kdel').onclick = async e => { if (!arm) { arm = 1; e.target.textContent = 'Итгэлтэй юу? Дахин дар. Устгахын өмнө нөөц авна'; return; } await API.adminDeleteKid(Admin.token, kid.id); toast('Устгалаа.'); location.hash = '#/parent/kids'; }; }
      return;
    }
    m.innerHTML = `<section class="panel lb" id="plb"><h2>🏆 Уралдаан</h2></section><section class="panel"><h2>Бүртгэл</h2>${this.kids.length ? this.kids.map((k, i) => `<div class="krow">${avatar(k.name, i)}<div class="nm">${esc(k.name)} <span class="badge">${kidsOf(k.id).length && (k.role || 'kid') === 'kid' ? ROLES.parent : ROLES[k.role] || ROLES.kid}</span>${k.active === false ? ' <span class="badge trying">Хаалттай</span>' : ''}${k.locked_until ? ' <span class="badge trying">🔒 Нэвтрэлт түгжээтэй</span>' : ''}<small>${(k.books || []).length} дэвтэр · ${(k.rewards || []).length} шагнал${kidsOf(k.id).length ? ` · 👪 ${this.kids.filter(x => kidsOf(k.id).includes(x.id)).map(x => esc(x.name)).join(', ')}: эцэг эх` : ''}${k.pin_changed_at ? ` · 🔑 нууц үг ${k.pin_changed_by === 'kid' ? 'хүүхэд өөрөө сольсон' : 'та сольсон'} ${fmtTime(k.pin_changed_at)}` : ''}</small></div><a class="btn sm" href="#/parent/week/${esc(k.id)}">7 хоног</a><a class="btn sm" href="#/parent/report/${esc(k.id)}">Тайлан</a><a class="btn sm" href="#/parent/kids/${esc(k.id)}">Засах</a></div>`).join('') : '<p>Одоохондоо бүртгэл алга.</p>'}
      <p style="margin-top:14px"><a class="btn pri" href="#/parent/kids/new">+ Бүртгэл нэмэх</a></p></section>
      <p class="hint">${CLOUD ? 'Хадгалалт: Supabase (бүх төхөөрөмж дээр нэг).' : 'Хадгалалт: зөвхөн энэ төхөөрөмж. Олон төхөөрөмжөөс орохын тулд config.js-д Supabase тохируулна.'}</p>`;
    loadBoard($('#plb'), Admin.token, null);
  },
  async week(m, kidId) {
    if (!this.kids.length) { m.innerHTML = '<p class="panel">Хүүхэд алга.</p>'; return; }
    const kid = this.kids.find(k => k.id === kidId) || this.kids[0], hash = location.hash;
    m.innerHTML = '<p class="loading">Ачаалж байна…</p>';
    const [rows] = await Promise.all([API.adminProgress(Admin.token, kid.id), loadReport()]);
    if (location.hash !== hash) return;
    m.innerHTML = `<div class="filters"><select id="wkk" aria-label="Хүүхэд">${this.kids.map(k => `<option value="${esc(k.id)}" ${k.id === kid.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select><button class="btn" id="wpr">🖨 Хэвлэх, PDF болгох</button></div><p class="hint np">Эцэг эхэд нь харуулах бол: Бүртгэл → эцэг эхийн бүртгэл → Засах → «Энэ хүн хэний эцэг эх вэ».</p><div id="wkr"></div>`;
    $('#wkk').onchange = e => { location.hash = '#/parent/week/' + e.target.value; };
    $('#wpr').onclick = () => window.print();
    await weekReport($('#wkr'), kid.name, rows);
  },
  async _after() {},
  async report(m, kidId) {
    if (!this.kids.length) { m.innerHTML = '<p class="panel">Хүүхэд алга.</p>'; return; }
    const kid = this.kids.find(k => k.id === kidId) || this.kids[0];
    m.innerHTML = '<p class="loading">Ачаалж байна…</p>';
    const rows = await API.adminProgress(Admin.token, kid.id);
    const P = progOf(rows);
    const books = Data.catalog.filter(b => hasBook(kid, b) || P[b.id]);
    await Promise.all(books.map(b => Data.book(b.id).catch(() => null)));
    const items = itemsOf(books, P, id => Data.books[id]);
    const cnt = s => items.filter(x => x.s === s).length;
    const total = items.reduce((a, x) => a + earned(x.p), 0), solved = items.filter(x => x.p && x.p.ok).length;
    const mx = maxOf(P), mxE = [...mx, ...Object.values(P[TEST] || {})].reduce((a, p) => a + earned(p), 0);
    const wrong = items.reduce((a, x) => a + ((x.p && x.p.w) || 0), 0), last = Math.max(0, ...items.map(x => (x.p && x.p.u) || 0));
    const fb = LS.get('mt_rf', { book: '', st: 'problem' });
    let h = `<div class="filters"><select id="rk">${this.kids.map(k => `<option value="${esc(k.id)}" ${k.id === kid.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></div>
      <div class="tiles"><div class="tile"><b>${fmtT(total + mxE)} ★</b><span>цуглуулсан од</span></div><div class="tile"><b>${solved} / ${items.length}</b><span>бодсон бодлого</span></div>
      <div class="tile"><b>${cnt('perfect')}</b><span>нэг дор зөв</span></div><div class="tile"><b>${cnt('tries')}</b><span>оролдлогоор зөв</span></div>
      <div class="tile"><b class="${cnt('withsol') ? 'bad' : ''}">${cnt('withsol') + cnt('viewed')}</b><span>бодолт харсан</span></div><div class="tile"><b class="${wrong ? 'bad' : ''}">${wrong}</b><span>буруу дарсан</span></div><div class="tile"><b>${items.filter(x => x.p && x.p.xv).length}</b><span>төстэй жишээ харж бодсон</span></div><div class="tile"><b>${items.reduce((a, x) => a + (x.p?.gk?.length || 0), 0)}</b><span>🆘 «Гацлаа» дарсан (${items.filter(x => x.p?.gk).length} бодлого)</span></div><div class="tile"><b>${items.filter(x => x.p && x.p.h).length}</b><span>сэжүүр авсан</span></div>
      <div class="tile"><b>${dayDid(P)}</b><span>өнөөдөр эхэлсэн шинэ бодлого</span></div>${Data.dayLimit(kid) ? `<div class="tile"><b>${Math.min(FREE, allUsed(P))} / ${FREE}</b><span>${allUsed(P) < FREE ? 'хязгааргүй эхний бодлого' : `эхний бодлого дууссан, өдөрт ${Data.dayLimit(kid)}`}</span></div>` : ''}<div class="tile"><b>${cnt('fixed')}</b><span>алдаагаа зассан</span></div>
      <div class="tile"><b>${streakOf(P)}</b><span>өдөр дараалсан</span></div>${mx.length ? `<div class="tile"><b>${mx.reduce((a, p) => a + (+p.n || 0), 0)}</b><span>∞ Сорилд бодсон, дээд түвшин ⚡${Math.max(...mx.map(p => +p.best || 1))}</span></div>` : ''}<div class="tile"><b style="font-size:18px">${last ? fmtTime(last) : '—'}</b><span>сүүлд бодсон</span></div></div>`;
    h += `<section class="panel"><h2>Дэвтэр, өдөр бүрээр</h2>${books.map(bm => { const b = Data.books[bm.id]; if (!b) return ''; return `<h3 style="margin:14px 0 6px">${esc(bm.title)}</h3><div class="tw"><table class="stt"><thead><tr><th>№</th><th>Сэдэв</th><th>Бодсон</th><th>Од</th><th>Нэг дор</th><th>Бодолт харсан</th><th>Алдаа</th></tr></thead><tbody>${b.days.map(d => { const L = items.filter(x => x.bm.id === bm.id && x.d === d); if (!L.some(x => x.p)) return ''; const st = L.reduce((a, x) => a + earned(x.p), 0), mx = L.reduce((a, x) => a + (x.it.pr.stars || 1), 0); return `<tr><td>${d.n}</td><td>${esc(d.title)}</td><td class="n">${L.filter(x => x.p && x.p.ok).length} / ${L.length}</td><td class="n">${fmtT(st)} / ${mx}</td><td class="n">${L.filter(x => x.s === 'perfect' || x.s === 'self_ok').length}</td><td class="n ${L.some(x => x.s === 'withsol' || x.s === 'viewed') ? 'bad' : ''}">${L.filter(x => x.s === 'withsol' || x.s === 'viewed').length}</td><td class="n ${L.some(x => x.p && x.p.w) ? 'bad' : ''}">${L.reduce((a, x) => a + ((x.p && x.p.w) || 0), 0)}</td></tr>`; }).join('') || '<tr><td colspan="7">Эхлээгүй</td></tr>'}</tbody></table></div>`; }).join('')}</section>`;
    h += `<section class="panel"><h2>Бодлого бүрээр</h2><div class="filters"><select id="fbk"><option value="">Бүх дэвтэр</option>${books.map(b => `<option value="${esc(b.id)}" ${fb.book === b.id ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select>
      <select id="fst"><option value="problem" ${fb.st === 'problem' ? 'selected' : ''}>Анхаарах (алдсан, бодолт харсан)</option><option value="withsol" ${fb.st === 'withsol' ? 'selected' : ''}>Бодолт харж бодсон</option><option value="done" ${fb.st === 'done' ? 'selected' : ''}>Бүх бодсон</option><option value="help" ${fb.st === 'help' ? 'selected' : ''}>🆘 «Гацлаа» дарсан</option><option value="recent" ${fb.st === 'recent' ? 'selected' : ''}>Сүүлийн 50 үйлдэл</option></select></div><div id="ilist"></div>
      <div class="tools"><button class="btn" id="csv">CSV татах</button><button class="btn no" id="rreset">Энэ хүүхдийн явцыг арилгах…</button></div></section>`;
    m.innerHTML = h;
    $('#rk').onchange = e => location.hash = '#/parent/report/' + e.target.value;
    const draw = () => {
      const f = { book: $('#fbk').value, st: $('#fst').value }; LS.set('mt_rf', f);
      let L = items.filter(x => !f.book || x.bm.id === f.book);
      if (f.st === 'problem') L = L.filter(x => ['withsol', 'withhint', 'viewed', 'trying', 'self_bad', 'tries'].includes(x.s));
      else if (f.st === 'withsol') L = L.filter(x => x.s === 'withsol' || x.s === 'viewed');
      else if (f.st === 'help') L = L.filter(x => x.p?.gk).sort((a, b) => b.p.gk.at(-1) - a.p.gk.at(-1));
      else if (f.st === 'done') L = L.filter(x => x.p && x.p.ok);
      else L = L.filter(x => x.p).sort((a, b) => b.p.u - a.p.u).slice(0, 50);
      $('#ilist').innerHTML = L.length ? L.map(x => { const q = strip(x.it.pr.q), w = (x.p && x.p.w) || 0, wa = wrongList(x.it.pr, x.p).join('; '); return `<div class="icard"><div class="ih"><span class="badge ${x.s}">${STATUS[x.s]}</span><span class="hint">${esc(x.bm.title)} · ${x.d.n}-р ${esc(Data.books[x.bm.id].unit || 'өдөр')}, №${x.k + 1}</span></div><p class="iq">${esc(q.length > 160 ? q.slice(0, 160) + '…' : q)}</p>${wa ? `<p class="wrongs">🔒 Сонгосон буруу хариу: ${esc(wa)}</p>` : ''}<div class="im"><span>${fmtS(earned(x.p))} / ${x.it.pr.stars || 1} ★</span>${w ? `<span class="bad">${w} алдаа</span>` : ''}${(c => c.bad || c.good ? `<span>🔁 дахин бодсон: зөв ${c.good}, алдсан ${c.bad}</span>` : '')(redoCnt(x.p))}${x.p && x.p.v ? `<span>бодолт харсан ${fmtTime(x.p.v)}</span>` : ''}${x.p && x.p.h ? `<span>💡 сэжүүр авсан ${fmtTime(x.p.h)}</span>` : ''}${x.p && x.p.xv ? `<span>📘 төстэй жишээ харсан ${x.p.xv.length} удаа (${fmtTime(x.p.xv[0])})</span>` : ''}${x.p?.gk ? `<span>🆘 «Гацлаа» ${x.p.gk.length} удаа (${fmtTime(x.p.gk.at(-1))})${x.p.gb ? ', +0.1 ★' : ''}</span>` : ''}<span class="hint">${fmtTime(x.p && (x.p.ok || x.p.u))}</span></div></div>`; }).join('') : '<p>Энд харуулах зүйл алга.</p>';
    };
    $('#fbk').onchange = draw; $('#fst').onchange = draw; draw();
    $('#csv').onclick = () => {
      const rows = [['дэвтэр', 'өдөр', 'бодлого', 'сэдэв', 'төлөв', 'алдаа', 'буруу сонголтууд', 'од', 'бодолт харсан', 'төстэй жишээ харсан', 'гацлаа дарсан', 'сэжүүр авсан', 'хэзээ']];
      items.forEach(x => rows.push([x.bm.title, x.d.n, x.k + 1, x.d.title, STATUS[x.s], (x.p && x.p.w) || 0, wrongList(x.it.pr, x.p).join('; '), earned(x.p), x.p && x.p.v ? 'тийм' : '', x.p && x.p.xv ? x.p.xv.length : '', x.p?.gk ? x.p.gk.length : '', x.p && x.p.h ? 'тийм' : '', x.p && x.p.ok ? new Date(x.p.ok).toLocaleString() : '']));
      const csv = '\ufeff' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = kid.name + '-tailan.csv'; document.body.appendChild(a); a.click(); a.remove();
    };
    let arm = 0; $('#rreset').onclick = async e => {
      const b = $('#fbk').value;
      if (!arm) { arm = 1; e.target.textContent = `Итгэлтэй юу? ${b ? '«' + Data.meta(b).title + '» дэвтрийн' : 'БҮХ'} явц устна. Дахин дар`; return; }
      await API.adminReset(Admin.token, kid.id, b || null); toast('Арилгалаа. Хүүхдийн төхөөрөмж дээр дахин нэвтрэхэд шинэчлэгдэнэ.'); this.report(m, kid.id);
    };
  },
  settingsTab(m) {
    m.innerHTML = `<form class="panel form" id="sf"><h2>Анги ахих дүрэм</h2>
      <label>Дараагийн дэвтэр нээгдэх хувь (өмнөх дэвтрийн одноос)<input type="number" id="up" min="0" max="100" value="${Data.unlockPct()}"></label><p class="hint">0 гэвэл бүх дэвтэр шууд нээлттэй.</p>
      <label>Нэг хүүхэд өдөрт эхлэх шинэ бодлогын дээд тоо (бүгдэд)<input type="number" id="dl" min="0" max="5000" value="${Data.settings.dayLimit ?? 100}"></label><p class="hint">Хүүхэд бүрийн эхний ${FREE} бодлого хязгааргүй, энэ тоо түүнээс хойш үйлчилнэ. Англи хэл хязгаарт орохгүй. Бүх дэвтэр, шатар, тоглоом нийлээд. Эхэлсэн бодлогоо дуусгах, алдаагаа засах нь тооцогдохгүй. Шөнийн 12 цагт (Улаанбаатар) шинэчлэгдэнэ. 0 гэвэл хязгааргүй. Нэг хүүхдэд өөр тоо тавих бол: Бүртгэл → Засах.</p><button class="btn pri">Хадгалах</button></form>
      <form class="panel form" id="uf"><h2>Админы нэвтрэх нэр солих</h2><label>Шинэ нэвтрэх нэр<input type="text" id="un1" minlength="3" required autocapitalize="none" autocomplete="username"></label><p class="err" id="ue"></p><button class="btn pri">Солих</button></form>
      <form class="panel form" id="pf"><h2>Админы нууц үг солих</h2><label>Одоогийн нууц үг<input type="password" id="pp0" required autocomplete="current-password"></label><label>Шинэ нууц үг (10+ тэмдэгт)<input type="password" id="pp1" minlength="10" required autocomplete="new-password"></label><p class="err" id="pe"></p><button class="btn pri">Солих</button></form>
      ${CLOUD ? `<section class="panel form"><h2>🔒 Хамгаалалт</h2>
        <p class="hint">Хүн бүр нэр, нууц үгээ нэг удаа бичиж орно. Нэрсийн жагсаалт гадны хүнд харагдахгүй. 5 удаа буруу оруулбал 10 минут, дараа нь улам удаан түгжинэ. Танихгүй төхөөрөмжийн буруу оролдлого урьд нь орсон төхөөрөмжийг түгжихгүй. Түгжээг Бүртгэл → Засах хэсгээс тайлна.</p>
        <button type="button" class="btn no" id="fgt">Бусад бүх төхөөрөмжөөс гаргах</button><p class="hint">Утас алдагдвал дарна. Хүүхдүүд дахин нэвтэрнэ, од, явц нь хэвээрээ.</p><p class="err" id="fe"></p></section>` : ''}
      <section class="panel"><h2>Од, цол</h2><p>Бодлого бүрийн од нь хүндээрээ (★–★★★★★). Нэг дор зөв бол бүтэн од, буруу дарах бүрд 1 од хасагдана (хамгийн багадаа 1). Сэжүүр авбал од 25% хасагдана, бодолтыг харчихаад зөв хариулбал хагас од авна. Зөв бодсоны дараа сэжүүр, бодолт харвал од хасагдахгүй. Алдсан бодлогоо 10 минутын дараа алдаагүй дахин бодвол алдсан одны тал нь буцаж ирнэ (нэг удаа).</p><p>🆘 «Гацлаа» товч төстэй бодлогыг алхам алхмаар заана, од хасахгүй. Алдсаныхаа дараа зааврыг дуустал үзээд өөрөө зөв бодвол +0.1 од нэмж авна: нэг бодлогод нэг удаа, өдөрт хамгийн ихдээ 20 удаа. Нэг одтой бодлогод нэмэлт од байхгүй, учир нь тэнд алдахад од хасагддаггүй.</p>
      <p>Цолууд: ${RANKS.map(r => `${r[2]} ${esc(r[1])} (${r[0]})`).join(', ')}.</p></section>`;
    $('#sf').onsubmit = async e => { e.preventDefault(); const v = Math.max(0, Math.min(100, +$('#up').value || 0)); await API.adminSetSetting(Admin.token, 'unlockPct', v); Data.settings.unlockPct = v; const n = Math.max(0, Math.min(5000, Math.floor(+$('#dl').value) || 0)); await API.adminSetSetting(Admin.token, 'dayLimit', n); Data.settings.dayLimit = n; LS.set('mt_settings_cache', Data.settings); toast('Хадгаллаа.'); };
    $('#uf').onsubmit = async e => { e.preventDefault(); try { await API.adminSetUser(Admin.token, $('#un1').value); toast('Нэвтрэх нэр солигдлоо.'); $('#un1').value = ''; } catch (err) { $('#ue').textContent = errText(err); } };
    $('#pf').onsubmit = async e => { e.preventDefault(); $('#pe').textContent = ''; try { const r = await API.adminSetPass(Admin.token, $('#pp1').value, $('#pp0').value); if (r && r.error) throw r; toast('Нууц үг солигдлоо.'); $('#pp0').value = $('#pp1').value = ''; } catch (err) { $('#pe').textContent = errText(err); } };
    if (!CLOUD) return;
    let arm = 0; $('#fgt').onclick = async e => { if (!arm) { arm = 1; e.target.textContent = 'Итгэлтэй юу? Дахин дар'; return; } try { await API.adminForget(Admin.token); arm = 0; e.target.textContent = 'Бусад бүх төхөөрөмжөөс гаргах'; toast('Бусад бүх төхөөрөмжөөс гаргалаа.'); } catch (err) { $('#fe').textContent = errText(err); } };
  }
};

/* ---------------- Бодлогын сан (эцэг эх бодлого нэмэх, засах) ---------------- */
// Зургийг 1000px хүртэл багасгаж, цагаан дэвсгэртэй webp болгоно.
async function shrink(file) {
  const im = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', .85);
}
const Bank = {
  // Засах талбарт: **тод**, шинэ мөр. Бусад загвар, томьёоны зураг ⟦1⟧ гэсэн тэмдгээр хадгалагдана.
  keep: [],
  txt(s) { return esc(s).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>').replace(/⟦(\d+)⟧/g, (m, i) => this.keep[i - 1] ?? ''); },
  untxt(h) { return String(h || '').replace(/<br\s*\/?>/g, '\n').replace(/<b>([^<*\n]+)<\/b>/g, '**$1**').replace(/<[^>]+>/g, m => '⟦' + this.keep.push(m) + '⟧').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'); },
  // Өөрчлөөгүй талбарыг анхных нь хэвээр үлдээнэ.
  field(sel, old) { const el = $(sel), v = el.value.trim(); return v === el.defaultValue.trim() ? (old || '') : this.txt(v); },
  // Бодлого бүрт тогтмол дугаар өгнө: нэмэх, хасахад хүүхдийн од зөв бодлогондоо үлдэнэ.
  withIds(b) { return { ...b, days: (b.days || []).map(d => ({ ...d, items: (d.items || []).map((it, k) => it.id ? it : { ...it, id: ikey(d, it, k) }) })) }; },
  // 🆘 «Гацлаа» заавартай бодлогын тоо
  helpN: b => (b.days || []).reduce((n, d) => n + (d.items || []).filter((it, k) => it.pr && Help.of(b.id, ikey(d, it, k), it)).length, 0),
  async save(b) {
    b = this.withIds(b); b.helpN = this.helpN(b); await API.adminSaveBook(Admin.token, b); Data.books[b.id] = b;
    const { days, ...head } = b, z = summarize(b);
    Data.custom = Data.custom.filter(x => x.id !== b.id).concat([{ ...head, count: z.count, maxStars: z.maxStars, days: z.days }]);
    LS.set('mt_custom_cache', Data.custom); Data.rebuild();
  },
  async drop(id) { await API.adminDeleteBook(Admin.token, id); delete Data.books[id]; Data.custom = Data.custom.filter(x => x.id !== id); LS.set('mt_custom_cache', Data.custom); Data.rebuild(); },
  // Файлаас оруулах. Эцэг эхийн зассан (ed) бодлого, сэдвийн онолыг дарж бичихгүй.
  merge(old, nu) {
    if (!old) return nu;
    old = this.withIds(old);
    const gone = new Set(old.gone || []), mine = new Map(); old.days.forEach(d => d.items.forEach(it => mine.set(it.id, it)));
    const used = new Set(), days = nu.days.map(d => {
      const od = old.days.find(x => x.key && x.key === d.key);
      const items = d.items.filter(it => !gone.has(it.id)).map(it => { used.add(it.id); const m = mine.get(it.id); return m && m.ed ? (it.help && !m.help && m.pr?.q === it.pr?.q ? { ...m, help: it.help } : m) : it; });
      if (od) od.items.forEach(it => { if (!used.has(it.id) && !nu.days.some(q => q.items.some(y => y.id === it.id))) { used.add(it.id); items.push(it); } });
      return od && od.ed ? { ...d, title: od.title, theory: od.theory, idea: od.idea, ed: 1, items } : { ...d, items };
    });
    old.days.filter(d => !nu.days.some(x => x.key && x.key === d.key)).forEach(d => days.push(d));
    return { ...nu, title: old.title, sub: old.sub, icon: old.icon, color: old.color, group: old.group, after: old.after, gone: [...gone], days: days.map((d, i) => ({ ...d, n: i + 1 })) };
  },
  async importFile(file, say) {
    const j = JSON.parse(await file.text());
    if (j.type !== 'mt-books' || !Array.isArray(j.books)) throw new Error('Энэ файл бодлогын багц биш байна.');
    const ids = Object.keys(j.pics || {});
    for (let i = 0; i < ids.length; i += 15) { say(`Зураг хадгалж байна: ${Math.min(ids.length, i + 15)} / ${ids.length}`); await API.adminSavePics(Admin.token, Object.fromEntries(ids.slice(i, i + 15).map(k => [k, j.pics[k]]))); }
    for (const b of j.books) { say(`«${b.title}» хадгалж байна…`); const old = Data.custom.some(x => x.id === b.id) ? await Data.book(b.id) : null; await this.save(this.merge(old, b)); }
    return j.books;
  },
  async view(m, parts) {
    this.keep = [];
    const [bid, di] = parts; const b = bid && bid !== 'new' && Data.meta(bid) ? await Data.book(bid) : null;
    if (b) await Help.load(bid);
    if (bid === 'new' || (b && di === 'edit')) return this.bookForm(m, bid === 'new' ? null : b);
    if (b && di != null && di !== '') return this.dayView(m, b, +di, parts[2]);
    if (b) return this.bookView(m, b);
    m.innerHTML = `<section class="panel"><h2>📚 Бодлогын сан</h2><p>Энд та өөрийн дэвтэр үүсгээд сэдэв, онол, бодлогоо нэмнэ. Доорх аль ч дэвтрийг нээж бодлогыг нь засаж болно. Хадгалмагц хүүхдийн вэб дээр шууд гарна, цуглуулсан од нь хэвээрээ. Дэвтрийг аль хүүхдэд харуулахыг «Бүртгэл» хэсгээс сонгоно.</p>
      ${Data.catalog.map(x => `<div class="krow"><span style="font-size:28px">${esc(x.icon || '📘')}</span><div class="nm">${esc(x.title)}${x.edited ? ' <span class="badge">зассан</span>' : ''}<small>${esc(x.group || '')} · ${x.days} ${esc(x.unit || 'сэдэв')} · ${x.count} бодлого · ${x.maxStars} ★</small></div>${x.only ? `<span class="hint">Зөвхөн ${x.only.length} хүнд</span>` : x.all ? '<span class="hint">Бүх хүүхдэд</span>' : x.play ? `<a class="btn sm" href="#/${esc(x.play)}">Тоглож үзэх</a>` : `<a class="btn sm" href="#/parent/bank/${esc(x.id)}">Нээх, засах</a>`}</div>`).join('')}
      <p style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn pri" href="#/parent/bank/new">+ Шинэ дэвтэр</a><label class="btn" for="impf">📥 Файлаас оруулах</label><input type="file" id="impf" accept=".json,application/json" class="vh"></p><p class="hint" id="impm" role="status" aria-live="polite"></p></section>`;
    $('#impf').onchange = async e => {
      const f = e.target.files[0], say = t => { const el = $('#impm'); if (el) el.textContent = t; }; if (!f) return;
      try { const L = await this.importFile(f, say); await this.view(m, []); $('#impm').innerHTML = `✅ Орлоо: ${L.map(b => `«${esc(b.title)}» (🆘 ${this.helpN(Data.books[b.id] || b)} заавартай)`).join(', ')}. Одоо <a href="#/parent/kids">«Бүртгэл»</a> хэсгээс хэнд харуулахаа сонгоорой.`; }
      catch (err) { say('Алдаа: ' + errText(err)); }
    };
  },
  bookForm(m, b) {
    const groups = [...new Set(Data.catalog.map(x => x.group).filter(Boolean))];
    m.innerHTML = `<form class="panel form" id="bf"><h2>${b ? 'Дэвтэр засах' : 'Шинэ дэвтэр'}</h2>
      <label>Нэр<input type="text" id="bt" required maxlength="60" value="${esc(b ? b.title : '')}" placeholder="жишээ: Бутархай, 5-р анги"></label>
      <label>Тайлбар<input type="text" id="bs" maxlength="80" value="${esc(b ? b.sub : '')}" placeholder="5-р анги · ★★"></label>
      <label>Бүлэг<input type="text" id="bg" list="gl" value="${esc(b ? b.group : (groups[0] || ''))}"><datalist id="gl">${groups.map(g => `<option value="${esc(g)}">`).join('')}</datalist></label>
      <label>Тэмдэг (эможи)<input type="text" id="bi" maxlength="4" value="${esc(b ? b.icon || '📘' : '📘')}"></label>
      <label>Өнгө<input type="color" id="bc" value="${esc(b ? b.color : '#d9480f')}" style="min-height:46px;width:90px"></label>
      <label>Нэгж<select id="bu"><option ${b && b.unit === 'сэдэв' ? 'selected' : ''}>сэдэв</option><option ${b && b.unit === 'өдөр' ? 'selected' : ''}>өдөр</option></select></label>
      <label>Өмнө нь заавал дуусгах дэвтэр (анги ахих)<select id="ba"><option value="">Байхгүй (шууд нээлттэй)</option>${Data.catalog.filter(x => !b || x.id !== b.id).map(x => `<option value="${esc(x.id)}" ${b && b.after === x.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
      <p class="err" id="be"></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri">Хадгалах</button><a class="btn" href="#/parent/bank${b ? '/' + b.id : ''}">Болих</a>${b && Data.custom.some(x => x.id === b.id) ? `<button type="button" class="btn no" id="bdel">${Data.builtin.some(x => x.id === b.id) ? 'Анхны хувилбарт нь буцаах' : 'Дэвтрийг устгах'}</button>` : ''}</div></form>`;
    $('#bf').onsubmit = async e => {
      e.preventDefault();
      const nb = b ? { ...b } : { id: 'c_' + Date.now().toString(36), days: [], order: 50 + Data.custom.length };
      Object.assign(nb, { title: $('#bt').value.trim(), sub: $('#bs').value.trim(), group: $('#bg').value.trim() || 'Нэмэлт', icon: $('#bi').value.trim() || '📘', color: $('#bc').value, unit: $('#bu').value, after: $('#ba').value || null, lead: b ? b.lead : '' });
      try { await this.save(nb); toast('Хадгаллаа.'); location.hash = '#/parent/bank/' + nb.id; } catch (err) { $('#be').textContent = errText(err); }
    };
    if ($('#bdel')) { let arm = 0; $('#bdel').onclick = async e => { if (!arm) { arm = 1; e.target.textContent = 'Итгэлтэй юу? Дахин дар'; return; } await this.drop(b.id); toast('Боллоо.'); location.hash = '#/parent/bank'; }; }
  },
  bookView(m, b) {
    m.innerHTML = `<section class="panel"><h2>${esc(b.icon || '📘')} ${esc(b.title)}</h2><p class="hint">${esc(b.sub || '')}</p><p class="hint">🆘 «Гацлаа» заавартай: <b>${this.helpN(b)}</b> / ${summarize(b).count} бодлого</p>
      ${(b.days || []).map((d, i) => `<div class="krow"><span class="num" style="width:44px;height:44px;font-size:20px;border-radius:14px">${d.icon ? esc(d.icon) : i + 1}</span><div class="nm">${esc(d.title)}<small>${(d.items || []).filter(x => x.pr).length} бодлого</small></div><a class="btn sm" href="#/parent/bank/${b.id}/${i}">Нээх</a></div>`).join('') || '<p class="hint">Сэдэв алга. Эхний сэдвээ нэмээрэй.</p>'}
      <form class="form" id="df" style="margin-top:14px"><label>Шинэ ${esc(b.unit || 'сэдэв')}ийн нэр<input type="text" id="dt" required maxlength="80" placeholder="жишээ: Бутархайг нэмэх"></label><button class="btn pri">+ Нэмэх</button></form>
      <p style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="#/parent/bank/${b.id}/edit">Дэвтрийн тохиргоо</a><a class="btn" href="#/parent/bank">‹ Бүх дэвтэр</a></p></section>`;
    $('#df').onsubmit = async e => { e.preventDefault(); const nb = { ...b, days: [...(b.days || []), { n: (b.days || []).length + 1, title: $('#dt').value.trim(), theory: '', ...(b.days.length && b.days.every(x => x.color) ? { color: b.color || '#d9480f', icon: '📌' } : {}), items: [] }] }; try { await this.save(nb); location.hash = `#/parent/bank/${b.id}/${nb.days.length - 1}`; } catch (err) { toast(errText(err)); } };
  },
  // Эцэг эхэд: бодлого, зөв хариу, сэжүүр, бодолт бүгд нээлттэй
  preview(x, g) {
    const pr = x.pr, opts = (L, a) => `<ul class="bopts">${L.map((c, i) => `<li class="${i === a ? 'good' : ''}">${i === a ? '✓ ' : ''}${esc(c)}</li>`).join('')}</ul>`;
    const ans = pr.type === 'multi' ? pr.parts.map(p => (p.label ? `<p>${esc(p.label)}</p>` : '') + opts(p.choices, p.answer)).join('') : pr.type === 'self' ? (pr.ans ? `<p><b>Хариу: ${pr.ans}</b></p>` : '') : Typed.on(pr) ? `<p><b>Хариу: ${esc(pr.choices[pr.answer])}</b> <span class="hint">(хүүхэд өөрөө бичнэ)</span></p>` : opts(pr.choices || [], pr.answer);
    return `${Say.btn(pr.say)}<p class="q">${pr.q}</p>${picHtml(pr) ? `<div class="pic">${picHtml(pr)}</div>` : ''}${ans}${pr.hint ? `<p>💡 <b>Сэжүүр:</b> ${pr.hint}</p>` : ''}<p>📘 <b>Бодолт:</b> ${pr.sol || ''}</p>${x.ex ? `<p>🔎 <b>Төстэй жишээ:</b> ${x.ex.q}</p>${x.ex.pic ? `<div class="pic">${x.ex.pic}</div>` : ''}<p>${x.ex.sol || ''}</p>` : ''}${g ? `<div class="hintbox"><p>🆘 <b>«Гацлаа» заавар:</b> ${g.q}</p>${g.pic ? `<div class="pic">${g.pic}</div>` : ''}<ol>${g.steps.map(s => `<li>${s}</li>`).join('')}</ol>${g.ans ? `<p>✔ Хариу: ${g.ans}</p>` : ''}</div>` : ''}`;
  },
  dayView(m, b, di, edit) {
    const d = b.days[di]; if (!d) { location.hash = '#/parent/bank/' + b.id; return; }
    const it = edit === 'new' ? { pr: { type: 'choice', q: '', choices: ['', '', '', '', ''], answer: 0, sol: '', stars: 2 } } : (edit != null ? d.items[+edit] : null);
    if (it) {
      const pr = it.pr, ch = (pr.choices || []).concat(['', '', '', '', '']).slice(0, 5), choice = (pr.type || 'choice') === 'choice';
      m.innerHTML = `<form class="panel form" id="pf2"><h2>${edit === 'new' ? 'Бодлого нэмэх' : 'Бодлого засах'}</h2><p class="hint">${esc(b.title)} › ${esc(d.title)}</p>
        <label>Бодлогын нөхцөл<textarea id="pq" required>${esc(this.untxt(pr.q))}</textarea></label>
        <div class="edit-item"><b>Зураг</b> <span class="hint">(заавал биш)</span><div class="pic" id="pprev">${picHtml(pr) || '<span class="hint">Зураггүй</span>'}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn sm" for="pfile">🖼️ Зураг солих / нэмэх</label><input type="file" id="pfile" accept="image/*" class="vh"><button type="button" class="btn sm" id="pnone">Зургийг авах</button></div></div>
        ${choice ? `<div class="edit-item"><b>Хариултын сонголт</b> <span class="hint">зөв хариугаа тэмдэглэ. 2–5 сонголт.</span><div class="opts-ed">${ch.map((c, i) => `<input type="radio" name="ans" value="${i}" ${pr.answer === i ? 'checked' : ''} aria-label="${i + 1}-р сонголт зөв"><input type="text" class="pc" value="${esc(c)}" placeholder="${i < 2 ? 'Сонголт ' + (i + 1) : 'Сонголт ' + (i + 1) + ' (заавал биш)'}" ${i < 2 ? 'required' : ''}>`).join('')}</div></div>` : '<p class="hint">Энэ бодлогын хариултын хэлбэр тусгай тул сонголтыг нь эндээс засахгүй. Бусад хэсгийг засаж болно.</p>'}
        <label>Сэжүүр (заавал биш; авбал од 25% хасагдана, хариугаа бичихгүй)<textarea id="ph" rows="2">${esc(this.untxt(pr.hint || ''))}</textarea></label>
        <label>Бодолт (хүүхэд «Бодолтыг харах» дарахад гарна)<textarea id="ps">${esc(this.untxt(pr.sol))}</textarea></label>
        <label>Од (хүндрэл)<select id="pst">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${pr.stars === n ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select></label>
        <p class="err" id="pe2"></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri">Хадгалах</button><a class="btn" href="#/parent/bank/${b.id}/${di}">Болих</a>${edit !== 'new' ? '<button type="button" class="btn no" id="pdel">Устгах</button>' : ''}</div></form>`;
      let newPic; Pics.fill(m);
      $('#pfile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { newPic = await shrink(f); $('#pprev').innerHTML = `<img src="${newPic}" alt="Шинэ зураг">`; } catch (err) { $('#pe2').textContent = 'Энэ зургийг уншиж чадсангүй.'; } };
      $('#pnone').onclick = () => { newPic = null; $('#pprev').innerHTML = '<span class="hint">Зураггүй</span>'; };
      $('#pf2').onsubmit = async e => {
        e.preventDefault();
        const npr = { ...pr, q: this.field('#pq', pr.q), sol: this.field('#ps', pr.sol) || 'Бодолт оруулаагүй.', hint: this.field('#ph', pr.hint), stars: +$('#pst').value }; if (npr.q !== pr.q) delete npr.say;
        if (choice) {
          const vals = $$('.pc').map(x => x.value.trim()), sel = +(($('input[name=ans]:checked') || {}).value ?? -1);
          if (sel < 0 || !vals[sel]) { $('#pe2').textContent = 'Зөв хариугаа (хоосон биш сонголтыг) тэмдэглэнэ үү.'; return; }
          const keep = vals.map((v, i) => ({ v, i })).filter(x => x.v);
          if (keep.length < 2) { $('#pe2').textContent = 'Дор хаяж 2 сонголт бичнэ үү.'; return; }
          Object.assign(npr, { type: 'choice', choices: keep.map(x => x.v), answer: keep.findIndex(x => x.i === sel) });
        }
        try {
          if (newPic !== undefined) { delete npr.pic; delete npr.img; delete npr.pid; if (newPic) { npr.pid = 'u-' + uid(); await API.adminSavePics(Admin.token, { [npr.pid]: newPic }); Pics.cache[npr.pid] = newPic; } }
        } catch (err) { $('#pe2').textContent = errText(err); return; }
        const items = [...d.items]; if (edit === 'new') items.push({ id: 'i' + Date.now().toString(36), ed: 1, pr: npr }); else {
          const was = items[+edit], now = { ...was, id: ikey(d, was, +edit), ed: 1, pr: npr };
          if (was.pr?.q !== npr.q) delete now.help; // асуулт өөрчлөгдвөл хуучин заавар тохирохгүй
          items[+edit] = now;
        }
        const nb = { ...b, days: b.days.map((x, i) => i === di ? { ...x, items } : x) };
        try { await this.save(nb); toast('Хадгаллаа.'); location.hash = `#/parent/bank/${b.id}/${di}`; } catch (err) { $('#pe2').textContent = errText(err); }
      };
      if (edit !== 'new') { let arm = 0; $('#pdel').onclick = async e => { if (!arm) { arm = 1; e.target.textContent = 'Итгэлтэй юу? Дахин дар'; return; } const w = this.withIds(b), items = w.days[di].items.filter((_, i) => i !== +edit); try { await this.save({ ...w, gone: [...(w.gone || []), w.days[di].items[+edit].id], days: w.days.map((x, i) => i === di ? { ...x, items } : x) }); location.hash = `#/parent/bank/${b.id}/${di}`; } catch (err) { $('#pe2').textContent = errText(err); } }; }
      return;
    }
    m.innerHTML = `<section class="panel"><h2>${esc(d.title)}</h2><p class="hint">${esc(b.title)}</p>
      ${d.theory ? `<details class="bitem"><summary>📖 Онол үзэх</summary>${d.theory}</details>` : ''}<details class="bitem"><summary>✏️ Сэдвийн нэр, онол засах</summary><form class="form" id="tf"><label>Сэдвийн нэр<input type="text" id="tt" value="${esc(d.title)}" required></label><label>Онол (хүүхэд «📖 Онол» дарж уншина)<textarea id="tth" placeholder="Гол дүрэм, томьёо, жишээ...">${esc(this.untxt(d.theory))}</textarea></label><label>Гол санаа (нэг өгүүлбэр)<input type="text" id="tid" value="${esc(this.untxt(d.idea || ''))}"></label><button class="btn">Онол хадгалах</button></form></details>
      <h3>Бодлогууд (${d.items.filter(x => x.pr).length})</h3>${d.items.map((x, i) => !x.pr ? '' : `<details class="bitem"><summary><span><b>${i + 1}.</b> ${esc(strip(x.pr.q).slice(0, 110))}<small>${'★'.repeat(x.pr.stars || 1)}${x.pr.src ? ' · ' + esc(x.pr.src) : ''}${Help.of(b.id, ikey(d, x, i), x) ? ' · 🆘 заавартай' : ''}${x.ed ? ' · ✏️ зассан' : ''}</small></span></summary>${this.preview(x, Help.of(b.id, ikey(d, x, i), { ...x, ex: null }))}<p><a class="btn sm" href="#/parent/bank/${b.id}/${di}/${i}">✏️ Засах</a></p></details>`).join('') || '<p class="hint">Бодлого алга.</p>'}
      <p style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn pri" href="#/parent/bank/${b.id}/${di}/new">+ Бодлого нэмэх</a><a class="btn" href="#/parent/bank/${b.id}">‹ Сэдвүүд</a></p></section>`;
    $$('.bitem', m).forEach(el => el.ontoggle = () => { if (el.open) Pics.fill(el); });
    $('#tf').onsubmit = async e => { e.preventDefault(); const nb = { ...b, days: b.days.map((x, i) => i === di ? { ...x, ed: 1, title: $('#tt').value.trim(), theory: this.field('#tth', d.theory), idea: this.field('#tid', d.idea) } : x) }; try { await this.save(nb); toast('Хадгаллаа.'); this.view(m, [b.id, String(di)]); } catch (err) { toast(errText(err)); } };
  }
};
window.MT = { Data, Prog, API, Bank, Parent, esc, toast, route, Admin, CLOUD, fmtS, fmtT, fmtN, fmtTime, avatar, loadBoard, errText, ubDay, now, progOf, itemsOf, began, startOf, earned };

route().then(() => Fresh.check());
})();
document.addEventListener('click', e => { if (e.target.closest('[data-reload]')) location.reload(); });
