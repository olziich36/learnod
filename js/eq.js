/* X-ийг ол: одоор ангилсан 111 тэгшитгэл, 300 од (data/eq4.json, css/eq.css). Дэлгэц, оноо, сэжүүрийн товч нь js/quest.js-ээс.
   pr: e зүүн тал, v баруун тал, s хариу, m шараар тодруулсан хувилбар ([…] нь X-гүй хэсэг), hints алхмууд, steps бодолт, text үгтэй бодлого. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Илэрхийллийн утгыг X = x үед бодно. Хуваагдахгүй эсвэл сөрөг гарвал null.
function value(src, x) {
  const T = src.match(/\d+|[X()+−·:]/g); let i = 0, bad = false;
  const atom = () => { const c = T[i++]; if (c === '(') { const v = sum(); i++; return v; } return c === 'X' ? x : +c; };
  const mul = () => { let a = atom(); while (T[i] === '·' || T[i] === ':') { const o = T[i++], b = atom(); if (o === ':' && (!b || a % b)) bad = true; a = o === '·' ? a * b : a / b; } return a; };
  const sum = () => { let a = mul(); while (T[i] === '+' || T[i] === '−') { const o = T[i++], b = mul(); a = o === '+' ? a + b : a - b; if (a < 0) bad = true; } return a; };
  const v = sum(); return bad ? null : v;
}

// Мөрийг зөвхөн +, −, = тэмдгийн өмнө таслана.
function show(src, v, x) {
  const part = s => esc(s).replace(/\[/g, '<mark>').replace(/\]/g, '</mark>').replace('X', `<i>${x ?? 'X'}</i>`);
  const T = `${src} = ${v}`.match(/\(*\[[^\]]+\]\)*|\S+/g), out = [T[0]];
  for (let i = 1; i < T.length; i += 2) { const g = T[i] + ' ' + T[i + 1]; if (/[·:]/.test(T[i])) out[out.length - 1] += ' ' + g; else out.push(g); }
  return out.map(s => `<span>${part(s)}</span>`).join(' ');
}

window.Quest.K.eq = t => {
  const { pr } = t; t.s ||= { x: '' }; let last = null, keyed = false; // last: сүүлд шалгуулсан буруу хариу, дахин дарахад од хасахгүй; keyed: гараас бичсэн бол Enter хариулна
  let base = null, more = 0; // өмнө авсан ба одоо нэмсэн сэжүүр
  const n = pr.hints.length, hn = () => { if (base == null && t.hn) base = t.hn(); return Math.min(n, (base || 0) + more); };
  const type = d => { const x = t.s.x; t.put({ x: d === 'x' ? x.slice(0, -1) : x === '0' ? d : (x + d).slice(0, 5) }); };
  return {
    ask: 'Хариулах', hints: n, emptyMsg: 'Эхлээд X-ийн утгыг бич.',
    html() {
      const k = hn(), eq = !pr.text || k || t.over;
      return `${pr.text ? `<p class="q-text">${esc(pr.text)}</p>` : ''}${eq ? `<p class="eq${pr.e.length > 24 ? ' long' : ''}">${show(k && pr.m && !t.over ? pr.m : pr.e, pr.v, t.over ? pr.s : null)}</p>` : ''}
        <p class="eq-x"><i>X</i> = <output aria-label="Чиний хариу">${esc(t.s.x) || '<span>?</span>'}</output></p>
        ${t.over ? '' : `<div class="q-pad eq-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-d="${d}">${d}</button>`).join('')}<button data-d="x" aria-label="Арилгах">⌫</button><button data-d="0">0</button><button data-go class="on" aria-label="Хариулах">✓</button></div>`}
        ${k ? `<ol class="eq-h" aria-label="Сэжүүрүүд">${pr.hints.slice(0, k).map(h => `<li>${esc(h)}</li>`).join('')}</ol>` : ''}`;
    },
    act(b) { b.dataset.go != null ? t.check() : type(b.dataset.d); },
    key(e) {
      if (/^\d$/.test(e.key)) { type(e.key); keyed = true; return true; }
      if (e.key === 'Backspace') { type('x'); return true; }
      if (e.key === 'Enter' && (keyed || e.target === document.body || e.target.closest('#qb'))) { keyed = false; t.check(); return true; }
      return false;
    },
    full: () => t.s.x !== '', fullMsg: () => '',
    won: () => t.asked && +t.s.x === pr.s,
    wrong: () => (+t.s.x === pr.s ? [] : [0]),
    again: () => { const same = last === t.s.x && +last !== pr.s; last = t.s.x; return same; },
    wrongMsg() {
      const v = value(pr.e, +t.s.x), a = `X = ${+t.s.x} гэж шалгавал `;
      return a + (pr.text ? 'бодлогын тоо таарахгүй байна.' : v == null ? 'үйлдэл бүтэн тоогоор бодогдохгүй байна.' : `зүүн тал ${v} болно, гэтэл ${pr.v} байх ёстой.`) + ' Дахин бодоод үз!';
    },
    // Сэжүүр бүр дараагийн алхмыг жагсаалтад нэмнэ
    hint() { hn(); more++; return { cells: [], msg: '' }; },
    wonMsg: () => `X = ${pr.s}, зөв!`,
    sol: () => `<ol>${pr.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol><p>${esc(pr.why)}</p>`
  };
};
})();
