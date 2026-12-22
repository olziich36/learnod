/* Зөв хариулахад англиар магтана: 50 богино бичлэг (audio/en/01–50.mp3, тус бүр ~7 КБ) ба монгол орчуулга.
   Хоолой: Kokoro-82M (Apache-2.0), өндрийг нь өргөсөн. Бичлэгийг хэрэг болох үед нь нэг нэгээр татна; удвал дуугүй өнгөрнө.
   window.Praise: ok({ hard, w, el }) → магтсан эсэх, done(el) тоглоом/өдөр дуусахад, warm() дараагийн бичлэгийг урьдчилж татах, stop(), mute */
(() => {
'use strict';
// [бүлэг, англи, монгол]: g ерөнхий, h хүнд бодлого, t алдаад дахин оролдсон, f бүгдийг дуусгасан
const L = [
  ['g', 'Great job!', 'Сайн байна!'],
  ['g', 'Well done!', 'Маш сайн хийлээ!'],
  ['g', 'You did it!', 'Чи чадлаа!'],
  ['g', 'That is right!', 'Зөв байна!'],
  ['g', 'Good thinking!', 'Сайн бодлоо!'],
  ['g', 'You are so smart!', 'Чи их ухаантай юм!'],
  ['g', 'I like how you think!', 'Чиний боддог чинь надад таалагдаж байна!'],
  ['g', 'Wow, that was fast!', 'Хөөх, хурдан байлаа!'],
  ['g', 'High five!', 'Алгаа тулгая!'],
  ['g', 'You are a star!', 'Чи бол од!'],
  ['h', 'That was a hard one, and you did it!', 'Энэ хэцүү байсан, гэхдээ чи чадлаа!'],
  ['h', 'You solved a tricky puzzle!', 'Чи төвөгтэй оньсого тайллаа!'],
  ['h', 'Your brain is getting stronger!', 'Чиний тархи улам хүчтэй болж байна!'],
  ['h', 'You found the missing number!', 'Чи дутуу байсныг нь оллоо!'],
  ['h', 'You are a math hero!', 'Чи бол математикийн баатар!'],
  ['h', 'You think like a detective!', 'Чи мөрдөгч шиг боддог юм!'],
  ['h', 'Look at you, little genius!', 'Хараач, бяцхан суут ухаантан!'],
  ['h', 'You used your brain so well!', 'Чи тархиа маш сайн ажиллууллаа!'],
  ['h', 'Nothing can stop you!', 'Чамайг юу ч зогсоож чадахгүй!'],
  ['h', 'You are as clever as a fox!', 'Чи үнэг шиг сэргэлэн юм!'],
  ['h', 'You are as brave as a lion!', 'Чи арслан шиг зоригтой юм!'],
  ['h', 'You are climbing higher and higher!', 'Чи улам өндөрт авирч байна!'],
  ['h', 'What a wonderful answer!', 'Ямар гайхалтай хариулт вэ!'],
  ['h', 'Your idea was perfect!', 'Чиний санаа төгс байлаа!'],
  ['h', 'You looked very carefully!', 'Чи маш анхааралтай харлаа!'],
  ['h', 'You took your time and got it right!', 'Чи яаралгүй бодоод зөв хийлээ!'],
  ['h', 'Step by step, you got there!', 'Алхам алхмаар явсаар чи хүрлээ!'],
  ['h', 'Numbers are your friends!', 'Тоонууд бол чиний найзууд!'],
  ['h', 'You make math look easy!', 'Чи математикийг амархан мэт болгож байна!'],
  ['h', 'I am so proud of you!', 'Би чамаар их бахархаж байна!'],
  ['h', 'You are ready for a bigger challenge!', 'Чи илүү том сорилтод бэлэн болжээ!'],
  ['h', 'Your answer shines like the sun!', 'Чиний хариулт нар шиг гэрэлтэж байна!'],
  ['h', 'You are flying like a rocket!', 'Чи пуужин шиг нисэж байна!'],
  ['h', 'That was excellent work!', 'Энэ бол гарамгай ажил байлаа!'],
  ['h', 'You learn something new every day!', 'Чи өдөр бүр шинэ зүйл сурч байна!'],
  ['h', 'You have a super brain!', 'Чи супер тархитай юм!'],
  ['t', 'You did not give up!', 'Чи бууж өгсөнгүй!'],
  ['t', 'You tried again, and it worked!', 'Чи дахин оролдоод чадлаа!'],
  ['t', 'Mistakes help us learn!', 'Алдаа биднийг сургадаг!'],
  ['t', 'Good try, and now you know!', 'Сайн оролдлоо, одоо чи мэддэг боллоо!'],
  ['t', 'You kept going, and that is great!', 'Чи үргэлжлүүлсээр байлаа, гайхалтай!'],
  ['t', 'Trying hard makes you strong!', 'Хичээх нь чамайг хүчтэй болгодог!'],
  ['f', 'You finished them all!', 'Чи бүгдийг нь дуусгалаа!'],
  ['f', 'Time to celebrate!', 'Баярлах цаг боллоо!'],
  ['f', 'You are a champion!', 'Чи бол аварга!'],
  ['f', 'What a great team we are!', 'Бид ямар сайхан баг вэ!'],
  ['f', 'Let us play again soon!', 'Удахгүй дахиад тоглоорой!'],
  ['f', 'You worked so hard today!', 'Чи өнөөдөр их хичээлээ!'],
  ['f', 'Give yourself a big hug!', 'Өөрийгөө чанга тэвэрээрэй!'],
  ['f', 'You should be very proud!', 'Чи өөрөөрөө их бахархах ёстой!']
];
const POOL = { easy: 'g', hard: 'gh', retry: 't', done: 'f' };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const url = i => `audio/en/${String(i + 1).padStart(2, '0')}.mp3`;
let bag = {}, au = null, timer = 0, quiet = 0;
try { bag = JSON.parse(ls('mt_pz')) || {}; } catch (e) {}
// Бүлэг бүрийн өгүүлбэрийг хольж, бүгдийг нь хэлж дуустал давтахгүй
function peek(p) {
  if (!Array.isArray(bag[p]) || !bag[p].some(i => L[i])) {
    const a = L.map((x, i) => i).filter(i => POOL[p].includes(L[i][0]));
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    bag[p] = a;
  }
  return bag[p].find(i => L[i]);
}
const muted = () => ls('mt_mute') === '1';
const warmed = new Set();
function stop() { clearTimeout(timer); if (au) au.pause(); }
function say(p, el) {
  const i = peek(p); bag[p] = bag[p].filter(x => x !== i); ls('mt_pz', JSON.stringify(bag)); quiet = 0;
  document.querySelector('.pz')?.remove();
  const b = document.createElement('div'); b.className = 'pz'; b.setAttribute('role', 'status');
  b.innerHTML = `<b lang="en">${L[i][1]}</b><span>${L[i][2]}</span>`; (el || document.body).append(b); setTimeout(() => b.remove(), 5000);
  stop();
  if (muted()) return true;
  au = au || new Audio(); au.src = url(i); const src = au.src, at = Date.now();
  au.onplaying = () => { if (Date.now() - at > 2500) au.pause(); }; // удаан сүлжээнд хожимдсон магтаалыг хэлэхгүй
  timer = setTimeout(() => { if (au.src === src) au.play().catch(() => {}); }, 380); // зөв хариуны аяны дараа
  return true;
}
window.Praise = {
  lines: L, stop,
  get mute() { return muted(); }, set mute(v) { ls('mt_mute', v ? '1' : '0'); if (v) stop(); },
  ok({ hard, w, el } = {}) {
    if (!hard && ++quiet < 4 && Math.random() > .3) return false; // хялбарт хааяа, хүндэд үргэлж
    return say(w ? 'retry' : hard ? 'hard' : 'easy', el);
  },
  done(el) { return say('done', el); },
  warm(hard) {
    if (muted() || navigator.connection?.saveData) return;
    const go = () => { const u = url(peek(hard ? 'hard' : 'easy')); if (!warmed.has(u)) { warmed.add(u); fetch(u).catch(() => {}); } };
    window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1500);
  }
};
})();
