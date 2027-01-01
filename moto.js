/* Penitenziagite! animazioni. Il gioco ridisegna tutto a ogni passo; qui si confronta
   dove stava ogni pezzo (data-m) con dove sta adesso, e lo si fa volare da un punto all'altro. */
window.Moto = (() => {
'use strict';
const box = document.getElementById('fx'), quieto = matchMedia('(prefers-reduced-motion:reduce)'), nascosti = new Map();
const M = { acceso: () => true, passo: () => 1, dado: null, suono: () => {} };
const on = () => M.acceso() && !quieto.matches && !document.hidden;
const STELLA = '<svg viewBox="-5 -5 10 10"><path fill="currentColor" d="M0-5 1.200-1.200 5 0 1.200 1.200 0 5-1.200 1.200-5 0-1.200-1.200Z"/></svg>';
const R = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const mid = r => [r.x + r.w / 2, r.y + r.h / 2];
const chip = i => { const e = document.querySelector(`#folk [data-k="pl${i}"]`); if (!e) return { x: 20, y: 60, w: 36, h: 36 }; const r = R(e), s = 34; return { x: r.x + r.w / 2 - s / 2, y: Math.max(8, r.y + r.h / 2 - s / 2), w: s, h: s }; };
function pezzo(html, r, cls) { const d = document.createElement('div'); d.className = 'fly ' + (cls || ''); d.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; d.innerHTML = html; box.append(d); return d; }
const anim = (d, k, o) => { const a = d.animate(k, Object.assign({ fill: 'both', easing: 'ease-out' }, o)); a.onfinish = a.oncancel = () => d.remove(); return a; };
function vola(html, a, b, o) {
  o = Object.assign({ ms: 420, arco: 46, dopo: 0, gira: 0, svanisce: false }, o);
  const d = pezzo(html, b, o.cls), [ax, ay] = mid(a), [bx, by] = mid(b), dx = ax - bx, dy = ay - by, s = Math.max(0.2, a.w / b.w);
  anim(d, [{ transform: `translate(${dx}px,${dy}px) scale(${s}) rotate(${-o.gira}deg)`, easing: 'ease-out' }, { transform: `translate(${dx * 0.45}px,${dy * 0.45 - o.arco}px) scale(${(s + 1) / 2 * 1.18}) rotate(${-o.gira / 2}deg)`, offset: 0.5, easing: 'ease-in' }, { transform: 'none', opacity: o.svanisce ? 0 : 1 }], { duration: o.ms * M.passo(), delay: o.dopo * M.passo() });
}
function cela(k, ms) { nascosti.set(k, performance.now() + ms * M.passo()); }
function ricela() { const t = performance.now(); for (const [k, f] of nascosti) { if (f <= t) { nascosti.delete(k); continue; } const e = document.querySelector(`#game [data-m="${k}"]`); if (e) e.animate([{ opacity: 0 }, { opacity: 0 }], { duration: f - t }); } }
function scintille(x, y, n, col, forza) {
  if (!on()) return;
  for (let i = 0; i < n; i++) { const s = 8 + Math.random() * 14, d = pezzo(STELLA, { x: x - s / 2, y: y - s / 2, w: s, h: s }); d.style.color = col || '#f5c02e'; const a = i / n * 6.283 + Math.random() * 0.6, r = (forza || 80) * (0.5 + Math.random() * 0.7);
    anim(d, [{ transform: 'scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(1) rotate(120deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${Math.cos(a) * r * 1.15}px,${Math.sin(a) * r * 1.15 + 34}px) scale(.1) rotate(220deg)`, opacity: 0 }], { duration: 650 + Math.random() * 350 }); }
}
/* ---------- confronto fra prima e dopo ---------- */
function misura() {
  const m = new Map(); if (!on()) return m;
  document.querySelectorAll('#game [data-m]').forEach(e => { const c = e.closest('.carta'); m.set(e.dataset.m, { r: R(e), html: e.dataset.m[0] === 'k' ? e.innerHTML : e.innerHTML, col: e.style.color, z: c ? 'c' + c.dataset.v : 't' }); });
  return m;
}
function confronta(old) {
  if (!on()) return; ricela();
  const now = misura(); let nc = 0, nd = 0;
  for (const [k, n] of now) {
    const o = old.get(k), t = k[0];
    if (t === 'k' && !o) { const e = document.querySelector(`[data-m="${k}"]`); e.animate([{ transform: 'perspective(700px) translateY(-26px) rotateY(88deg)', opacity: 0 }, { transform: 'perspective(700px) translateY(-8px) rotateY(-12deg)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 520 * M.passo(), delay: nc * 110 + (old.size ? 260 : 0), fill: 'backwards', easing: 'ease-out' }); M.suono('carta', { dopo: nc * 110 + (old.size ? 260 : 0) }); nc++; }
    if (t === 'p' && (!o || o.z !== n.z)) { cela(k, 460); vola(n.html, o ? o.r : chip(+k.slice(1)), n.r, { ms: 460, arco: 60, cls: 'paw' }); M.suono('passo'); }
    if (t === 'd' && o && o.z === 't' && n.z !== 't') { const w = nd++ * 90; cela(k, 400 + w); vola(n.html, o.r, n.r, { ms: 400, dopo: w, gira: 200, arco: 50 }); M.suono('dado', { dopo: (330 + w) * M.passo(), tono: 1 + nd * 0.05 }); }
  }
  for (const [k, o] of old) {
    if (now.has(k)) continue;
    if (k[0] === 'k') { const d = pezzo(o.html, o.r, 'carta'), [x, y] = mid(o.r); anim(d, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14px) scale(1.06)', opacity: 1, offset: 0.35 }, { transform: 'translateY(-70px) scale(.7) rotate(6deg)', opacity: 0 }], { duration: 620 * M.passo() }); scintille(x, y, 12, '#f5c02e', 110); }
    if (k[0] === 'p') vola(o.html, o.r, chip(+k.slice(1)), { ms: 480, cls: 'paw', svanisce: true });
    if (k[0] === 'd' && o.z !== 't') vola(o.html, o.r, chip(+k[1]), { ms: 460, gira: -160, svanisce: true });
  }
  ricela();
}
/* ---------- momenti ---------- */
function rotola() {
  if (!on()) return; const T = 480 * M.passo(); let catena = false;
  document.querySelectorAll('#tray .die.roll').forEach((e, i) => {
    const f = e.querySelector('[data-m]'), fine = f.innerHTML, bl = e.classList.contains('bl'), w = i * 45 * M.passo(), lato = i % 2 ? 1 : -1; let c = 0;
    f.animate([{ transform: `translate(${-90 - i * 26}px,64px) rotate(${-560 - i * 40}deg) scale(.6)`, opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: `translate(0,-16px) rotate(${lato * 24}deg) scale(1.12)`, offset: 0.72 }, { transform: 'translate(0,3px) rotate(0) scale(.96)', offset: 0.88 }, { transform: 'none' }], { duration: T, delay: w, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.4,1)' });
    const g = () => { if (++c > 5) { f.innerHTML = fine; return; } f.innerHTML = M.dado(+e.dataset.v2, 1 + Math.floor(Math.random() * 6)); setTimeout(g, T / 8); }; g();
    if (bl) { catena = true; f.animate([{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-5deg)' }, { transform: 'translateX(6px) rotate(5deg)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 300, delay: T + w }); }
  });
  M.suono('dadi', { tono: 0.94 + Math.random() * 0.12 }); if (catena) M.suono('catena', { dopo: T + 60 });
}
function peccati(i, f, d) {
  const c = chip(i), t = document.getElementById('tray').getBoundingClientRect(), da = { x: Math.max(30, t.left + Math.min(t.width, innerWidth) / 2 - 20), y: Math.min(innerHeight - 60, t.top + 10), w: 44, h: 44 }, u = s => `<svg viewBox="0 0 32 32"><use href="#${s}"/></svg>`;
  M.suono(d > 0 ? 'capitale' : d < 0 ? 'assolto' : f > 0 ? 'veniale' : 'purga');
  if (!on()) return;
  [['ven', f], ['cap', d]].forEach(([s, n], r) => { for (let k = 0; k < Math.min(5, Math.abs(n)); k++) {
    const w = k * 110 + r * 70;
    if (n > 0) vola(u(s), { ...da, x: da.x + (k - 1) * 30 }, c, { ms: 620, arco: 70, dopo: w, gira: 30 });
    else { const e = pezzo(u(s), c), x = (k - Math.abs(n) / 2 + 0.5) * 34 + (r ? 26 : -10); anim(e, [{ transform: 'none', opacity: 1 }, { transform: `translate(${x}px,54px) scale(1.7) rotate(-14deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x * 1.6}px,20px) scale(.2) rotate(200deg)`, opacity: 0 }], { duration: 900 * M.passo(), delay: w }); setTimeout(() => scintille(c.x + 17 + x, c.y + 66, r ? 12 : 7, r ? '#ffe27a' : '#dccffa', 60), (w + 480) * M.passo()); }
  } });
}
function centro(html, cls, ms) { if (!on()) return; box.querySelectorAll('.centro').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'centro ' + cls; d.innerHTML = html; box.append(d);
  anim(d, [{ transform: 'translate(-50%,-40%) scale(.5) rotateY(80deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.05) rotateY(0)', opacity: 1, offset: 0.18 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.26 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.82 }, { transform: 'translate(-50%,-70%) scale(.9)', opacity: 0 }], { duration: ms, easing: 'linear' }); }
function scossa(e) { if (on() && e) e.animate([{ transform: 'none' }, { transform: 'translate(-7px,3px)' }, { transform: 'translate(7px,-3px)' }, { transform: 'translate(-5px,-2px)' }, { transform: 'translate(4px,2px)' }, { transform: 'none' }], { duration: 420 }); }
function sbalzo(e) { if (on() && e) e.animate([{ transform: 'none' }, { transform: 'scale(1.09)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); }
return Object.assign(M, { on, misura, confronta, rotola, peccati, centro, scossa, sbalzo, scintille, vuota() { box.innerHTML = ''; nascosti.clear(); }, STELLA });
})();
