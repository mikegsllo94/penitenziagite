/* Penitenziagite! le scelte dei giocatori controllati dal computer. */
(function (root) {
'use strict';
const { CARDS, PATHS } = root.Peni;
/* Che cosa pesa nelle scelte: w = quanto vale ogni abilità; abb e ab = valore di sbloccarne una; D5 e F3 = scartare un D o un F;
   pd e pf = prenderne per gli avversari; fill = dadi riposti; carta e tieni = carte in mano; il resto riguarda i rilanci.
   I pesi dell'Esperto vengono da migliaia di partite simulate, separati per due e per più giocatori. */
const DEF = { w: [0, 4, 5, 4, 7, 10, 8, 7, 4, 3, 9], ab: 0.16, abb: 0.4, D5: 2.6, F3: 1, pd: 2.6, pf: 1, fill: 0.12, carta: 0.7, tieni: 0.7, fl: 0.35, mul: 0.3, ris: 1.05, paga: 1, x10: 2.4, lim: 0, eff: 0 };
const ESP2 = { w: [0, 37.1, 15.74, 3.3, 10.39, 5.37, 0, 7.01, 4.11, 6.19, 6.44], ab: 1.529, abb: 0.691, D5: 1.149, F3: 0.016, pd: 1.244, pf: 3.125, fill: 0.104, carta: 8.894, tieni: 29.74, fl: 0.108, mul: 0.355, ris: 17.421, paga: 0.928, x10: 1.734, lim: 6.907, eff: 0.103, c7: 0.482 };
const ESP4 = { w: [0, 1.03, 13.78, 3.91, 8.84, 6.61, 0, 16.62, 20.09, 12.87, 33.44], ab: 0.522, abb: 0.669, D5: 0.939, F3: 0.308, pd: 0.974, pf: 0.014, fill: 0.004, carta: 0.164, tieni: 0.705, fl: 0.217, mul: 0.17, ris: 0.535, paga: 1.021, x10: 0.056, lim: 1.693, eff: 0.223, c7: 0.851 };
/* Quanto aiuta ogni effetto, misurato regalando la carta in migliaia di partite: in due e in più giocatori. */
const FORZA2 = [0, 0.8, 1.7, 0.6, 1.2, 1.4, 1.5, 1.4, 2.5, 0.1, 0.7, 0.3, 1.2, 2.4, 1.2, 1.3, 0.9, 0.6, 1.2, 0.3, 1, 1.9, 0.6, 0.4, 2.4, 1, 0.7, 1.7, 0.1, 0.3, 0.4, 0.2, 0.8, 1.7, 0.7, 0.9, 0.2, 0.4, 0.8, 0.9, 2, 1.2, 1.3, 0.4, 2.8, 0.8, 1.9, 0.7, 0.1, 0.6, 0.4, 0.9, 1.1, 0.9, 0.1];
const FORZA4 = [0, 0.9, 1.8, 0.4, 0.2, 1.2, 1, 2.5, 1, 0.8, 0.5, 0.8, 0.6, 0.7, 0.9, 2.3, 0.3, 0.8, 1.1, 0.8, 1.8, 0.9, 0.9, 0.9, 0.8, 0.5, 0.5, 0.8, 0.2, 0.6, 1.1, 1, 1, 0.9, 0.9, 1.6, 1.5, 0.3, 1.2, 1.2, 1.5, 1.3, 0.8, 0.9, 1.1, 0.6, 1.5, 3.1, 0.4, 0.3, 1.3, 1, 0.9, 0, 0.5];
const PW = (g, p) => root.PESI && root.PESI[p.id] || (p.liv ? (g.S.players.length === 2 ? ESP2 : ESP4) : DEF);
const best = (a, f) => a.reduce((m, x) => { const s = f(x); return s > m[1] ? [x, s] : m; }, [null, -Infinity])[0];
const load = p => p.F + p.D * 2.5;
const leader = (g, p, l) => best(l || g.others(p), q => -load(q) - (q.F + q.D) * 0.5);

/* Quanto vale per p risolvere una carta con 3 o 5 dadi. */
/* Con 3 dadi e le abilità 5 e 7 si può far valere la carta come con 5: conta l'opzione migliore. */
const vale = (g, p, n, c) => n === 3 && g.has(p, 7) && g.has(p, 5) && !troppiF(g, p) ? Math.max(worth(g, p, 3, c), worth(g, p, 5, c, true)) : worth(g, p, n, c);
const troppiF = (g, p) => g.S.opt.limF && p.F + 3 > g.S.opt.limF;
function worth(g, p, n, c, c5) {
  let v = 0; const W = PW(g, p); if (c5) v -= W.c7 || 2;
  if (n === 5) v += p.D > 0 ? W.D5 : p.F > 0 ? 1 : 0; else v += p.F > 0 ? W.F3 : 0;
  if (g.has(p, 4) && p.F > (n === 3 ? 1 : 0)) v += 1;
  if (n === 5 && !c5 && g.has(p, 10) && p.F + p.D > 1) v += p.D > 1 ? W.x10 : 1;
  const o = g.abOpts(p, n); if (o.length) v += W.abb + Math.max(...o.map(k => W.w[k])) * W.ab; else if (p.hand.length < g.handMax(p)) v += W.tieni * eff(g, p, c);
  if (g.S.opt.carta && n >= g.S.opt.carta && o.length && p.hand.length < g.handMax(p)) v += W.carta * eff(g, p, c);
  if (g.S.opt.dono && g.has(p, 5) && p.F > 0 && (n === 3 || g.has(p, 4))) v += 0.7;
  return v;
}
function cost(g, p, c) { const q = g.penalty(p, c), W = PW(g, p); return q.D * W.pd + q.F * W.pf + troppo(g, p, q.D, W); }
/* Più ci si avvicina al limite di capitali, più pesa prenderne altri. */
function troppo(g, p, d, W) { const L = g.S.opt.limD; return L && d && W.lim ? W.lim * Math.max(0, p.D + d - L + 1) : 0; }

/* L'Esperto si contende le carte con l'effetto più forte: 1 = una carta media. */
const eff = (g, p, c) => { const k = PW(g, p).eff; return !c || !k ? 1 : Math.max(0, 1 + k * ((g.S.players.length === 2 ? FORZA2 : FORZA4)[c.n] - 1)); };
/* Prova la carta con lanci simulati. */
function odds(g, p, c, runs) {
  const v = CARDS[c.n].v, rows = g.has(p, 5) ? [2, 3, 4, 0, 1] : [2, 3, 4], spare = g.sconto(p, 3), jol = g.has(p, 8) && p.hand.length ? 2 : 0, two = g.has(p, 3), due = 0;
  const mine = c.slots.filter(s => s && s.p === p.id).map(s => s.b), dice = p.dice.filter(d => d.loc !== 'stock' && !mine.includes(d.b)).map(d => d.b);
  let p3 = 0, p5 = 0, fill = 0;
  for (let r = 0; r < runs; r++) {
    const free = rows.filter(i => !c.slots[i]), left = [];
    let perd = due; const sciolti = g.has(p, 2), put = (b, x) => { if (x === b && !g.S.opt.facile) { if (!perd) return sciolti ? false : null; const j = free.findIndex(i => v[i] === x); if (j < 0) return sciolti ? false : null; perd--; free.splice(j, 1); return true; } const k = free.findIndex(i => v[i] === x); if (k < 0) return false; free.splice(k, 1); return true; };
    for (const b of dice) if (put(b, g.d6()) === false) left.push(b);
    let rr = 3;
    while (rr-- && left.length && free.length) for (let k = two ? 2 : 1; k-- && left.length;) { const b = left.shift(), t = put(b, g.d6()); if (t === false) left.push(b); }
    const lo = free.filter(i => i > 1).length;
    if (lo - jol <= spare) p3++;
    if (rows.length === 5 && free.length - jol <= 0) p5++;
    fill += rows.length - free.length;
  }
  return { p3: p3 / runs, p5: p5 / runs, fill: fill / runs };
}
function scoreCard(g, p, c) {
  /* Se le pedine avversarie presenti farebbero superare il limite di D, risolverla vuol dire perdere: vale zero, e così anche riporci dadi. */
  const L = g.S.opt.limD, d = g.penalty(p, c).D, muore = x => L && d > 0 && p.D + d - x > L, tre5 = g.has(p, 7) && g.has(p, 5) && !troppiF(g, p);
  const o = odds(g, p, c, g.simRuns || 90), k = cost(g, p, c), a = muore(tre5 ? 1 : 0) ? 0 : Math.max(0, vale(g, p, 3, c) - k), b = muore(1) || !g.has(p, 5) ? 0 : Math.max(0, worth(g, p, 5, c) - k); /* senza la fila superiore i 5 dadi non contano: due Esperti al limite non restano fermi sulla stessa carta */
  if (!a && !b) return -k * 0.01;
  return o.p5 * b + Math.max(0, o.p3 - o.p5) * a + o.fill * PW(g, p).fill;
}

/* Rilanciare conviene? Ogni lancio può anche bloccare il dado. */
function rerollPick(g, p) {
  const c = g.card(p.pos), W = PW(g, p); if (!c || p.t.rr < 1) return null;
  const v = CARDS[c.n].v, plan = g.plan(p), used = plan.map(x => x.b), free = g.rows(p).filter(i => !c.slots[i] && !plan.some(x => x.slot === i));
  const want5 = g.has(p, 5) && p.D > 0, spare = g.sconto(p, want5 ? 5 : 3) + (g.jolly(p).length ? 2 : 0), lo = free.filter(i => i > 1).length, up = free.length - lo;
  /* Chi può rilanciare i dadi bloccati usa il rilancio gratis prima di tutto per loro. */
  const sciolti = g.sciolti(p), quanti = g.insieme(p);
  if (sciolti && !g.costoRilancio(p)) { const bb = g.rolled(p).filter(d => g.blocked(d)); if (bb.some(d => !used.includes(d.b)) && ((want5 ? free.length : lo) > spare || bb.length > (g.has(p, 2) ? 1 : 0))) return bb.filter(d => !used.includes(d.b)).concat(g.rolled(p).filter(d => !used.includes(d.b) && !g.blocked(d))).slice(0, quanti).map(d => d.b); }
  const miss = (want5 ? free.length : lo) - spare; if (miss <= 0) return null;
  const idle = g.rolled(p).filter(d => !used.includes(d.b) && (sciolti || !g.blocked(d))); if (!idle.length) return null;
  const need = [...new Set((want5 || lo === 0 ? free : free.filter(i => i > 1)).map(i => v[i]))];
  const blk = g.rolled(p).filter(d => g.blocked(d)).length - (g.has(p, 2) ? 1 : 0);
  const risk = p.t.libero ? 0 : (p.t.noF ? 0 : blk < 0 ? 0 : blk === 0 ? 1 : blk === 1 ? 0.1 : blk === 2 ? 1.8 : 0) / 6 + (g.costoRilancio(p) ? (g.S.opt.limF && p.F >= g.S.opt.limF - 1 ? 3 : W.paga) : 0);
  const val = vale(g, p, want5 ? 5 : 3, c) - cost(g, p, c);
  const f = d => need.filter(x => x !== d.b).length / 6;
  const s = idle.sort((a, b) => f(b) - f(a)), d = s[0];
  /* Rilancio pagato con più dadi: conta la probabilità di trovare insieme tutto quello che manca. */
  if (idle.length > 1 && g.insieme(p) > 2) {
    const pr = Math.min(1, idle.reduce((a, d) => a + f(d), 0) / miss), tutti = Math.max(W.fl, val) * Math.pow(pr, miss) * (idle.length >= miss ? 1.3 : 0.5);
    return tutti > (g.costoRilancio(p) ? (risk - W.paga) * idle.length + W.paga : risk * idle.length) * W.ris ? idle.map(d => d.b) : null;
  }
  const gain = f(d) * Math.max(W.fl, val) * (miss <= idle.length && miss <= p.t.rr + 1 ? 1 / miss : W.mul);
  if (gain <= risk * W.ris) return null;
  return quanti > 1 && s[1] ? [d.b, s[1].b] : [d.b];
}
function modPick(g, p) {
  if (!g.canMod(p)) return null;
  const c = g.card(p.pos); if (!c) return null;
  const base = g.plan(p).length;
  const used = g.plan(p).map(x => x.b);
  for (const d of g.rolled(p)) if (!g.blocked(d) && !used.includes(d.b)) for (const k of [1, -1]) {
    const v = d.v + k; if (v < 1 || v > 6 || v === d.b) continue;
    const was = d.v; d.v = v; const pl = g.plan(p); d.v = was;
    if (pl.length <= base) continue;
    const miss = r => r.filter(i => !c.slots[i] && !pl.some(x => x.slot === i)).length;
    if (g.has(p, 9) || miss([2, 3, 4]) <= g.sconto(p, 3) || (g.has(p, 5) && miss([0, 1, 2, 3, 4]) <= 0)) return { a: 'mod', die: d.b, d: k };
  }
  return null;
}
const missNow = (g, q) => { const c = g.card(q.pos); if (!c) return 9; const pl = g.plan(q); return [2, 3, 4].filter(i => !c.slots[i] && !pl.some(x => x.slot === i)).length; };

/* Quando usare le carte che dipendono dal tavolo. */
const conta = (c, id) => c.slots.filter(s => s && s.p === id).length;
/* 9: sto per cambiare carta e posso portarmi dietro un dado. */
function meta(g, p) {
  const da = g.S.market.find(c => conta(c, p.id)), v = g.S.market.filter(c => g.canPlace(p, c)); if (!da || !v.length) return null;
  const t = best(v, c => scoreCard(g, p, c)); return t !== da && g.rows(p).some(i => !t.slots[i]) ? t : null;
}
/* 14: tolte le pedine e i dadi avversari, la carta si risolve lo stesso e non costa più un D a pedina. */
function liberando(g, p) {
  const c = g.card(p.pos); if (!c || !g.pawnsOn(c, p).length || (g.has(p, 9) && g.pawnsOn(c, p).length < 2)) return false;
  const mancano = r => r.filter(i => !c.slots[i] || c.slots[i].p !== p.id).length; return mancano([2, 3, 4]) <= g.sconto(p, 3) || (g.has(p, 5) && !mancano([0, 1, 2, 3, 4]));
}
/* 8 e 13: posso risolvere, ma una pedina avversaria mi costerebbe 1 D. */
function pedaggio(g, p) {
  const c = g.card(p.pos); return !!c && g.pawnsOn(c, p).length > (g.has(p, 9) ? 1 : 0) && (g.missing(c, 3) <= g.sconto(p, 3) || (g.has(p, 5) && !g.missing(c, 5)));
}
/* 14 e 16: un avversario a cui resta poco sta per completare una carta. */
const allarme = (g, p, min) => { const q = g.cur === p ? leader(g, p) : g.cur, c = q && q !== p && g.card(q.pos); return !!c && load(q) <= 8 && !conta(c, p.id) && c.slots.filter(s => s && s.p !== p.id).length >= Math.max(2, min) && p.F < 9; };
/* 41: c'è una carta forte e libera sul tavolo. */
function scambio(g, p) {
  const f = g.S.players.length === 2 ? FORZA2 : FORZA4, tav = g.S.market.filter(m => !g.pawnsOn(m).length && !m.slots.some(Boolean)); if (!tav.length) return null;
  const c = best(tav, c => f[c.n]); return f[c.n] > 0.8 ? c : null;
}
/* 15: i dadi, al massimo due, che girati sulla faccia opposta riempiono uno spazio in più. */
function girabili(g, p) {
  const c = g.card(p.pos), out = []; if (!c) return out; const ds = g.rolled(p), era = ds.map(d => d.v);
  for (let k = 0; k < 2; k++) {
    const n = g.plan(p).length, dentro = g.plan(p).map(x => x.b);
    const d = ds.find(d => { if (dentro.includes(d.b) || out.includes(d.b) || 7 - d.v === d.b) return false; const v = d.v; d.v = 7 - v; const ok = g.plan(p).length > n; if (!ok) d.v = v; return ok; }); if (!d) break; out.push(d.b);
  }
  ds.forEach((d, i) => { d.v = era[i]; }); return out;
}
const DEBOLE = 0.6;
/* 48: fa sparire la carta su cui l'avversario più avanti ha già dei dadi. */
const disturbo = (g, p) => { const v = g.S.market.filter(c => !conta(c, p.id) && c.uid !== p.pos && g.diceOn(c, p).length >= 2), c = v.length && best(v, c => Math.max(...g.others(p).map(q => conta(c, q.id) * (10 - Math.min(9, load(q))))));
  return c && (g.S.players.length === 2 || g.others(p).some(q => conta(c, q.id) >= 2 && load(q) <= 5)) ? c : null; };

/* Carte da giocare di propria iniziativa. */
function freeCard(g, p, win, solo) {
  const rich = p.D > 0, hot = g.others(p).some(q => load(q) < 6);
  const mano = p.hand.filter(h => g.ready(h)).length, idle = () => { const pl = g.plan(p).map(x => x.b); return g.rolled(p).filter(d => !g.blocked(d) && !pl.includes(d.b)); };
  const val = h => {
    switch (h.n) {
      case 1: case 2: return win === 'O' ? 0 : 3;
      case 26: return win === 'O' ? 0 : p.F > 0 ? 3 : 0;
      case 45: return 2.8;
      case 3: return 2.3 + 0.4 * Math.max(...g.others(p).map(q => Math.min(3, q.hand.length))); case 25: return 2.5; case 4: return 3.5; case 24: case 44: return 4;
      case 5: return 5; case 6: return rich && g.others(p).some(q => q.F > 0 && q.D < p.D) ? 4.8 : 0; /* solo se il D che parte è il mio */
      case 7: return win === 'P' ? 1.7 : 0;
      case 11: return win === 'R' && p.t.rr === 0 && missNow(g, p) > g.sconto(p, 3) && idle().length ? 3 : 0;
      case 15: return win === 'R' && girabili(g, p).length ? 3 : 0;
      case 35: return win === 'R' && missNow(g, p) > g.sconto(p, 3) ? 2 : 0;
      case 37: { const k = p.hand.length - 1, f = g.S.players.length === 2 ? FORZA2 : FORZA4; return p.D === 0 && p.F <= k * (g.has(p, 4) ? 2 : 1) ? 9 : p.hand.some(x => x.n !== 37 && f[x.n] < DEBOLE) ? 2 : 0; }
      case 43: { const k = g.others(p).filter(q => q.F + q.D < p.F + p.D).length; return k >= Math.min(2, g.others(p).length) || p.F + p.D <= 2 ? 3.6 : k ? 1.3 : 0; }
      case 18: return 3.6;
      case 23: return win === 'R' && missNow(g, p) <= g.sconto(p, 3) ? 4 : win === 'P' && p.F + p.D <= 2 ? 3.5 : 0;
      case 20: return 5;
      case 21: return 4.5;
      case 51: { const k = g.card(p.pos) ? conta(g.card(p.pos), p.id) : 0; return win === 'S' && ((k > 1 && p.F > 1) || p.F <= k) ? 4 : 0; }
      case 53: return p.D === 1 && p.F <= (g.has(p, 4) ? 1 : 0) ? 9 : !(g.card(p.pos) && conta(g.card(p.pos), p.id)) ? 3 : 0; /* meglio quando non ha dadi da completare */
      case 54: return win === 'S' && !g.S.done && conta(g.card(p.pos), p.id) > 1 && !g.pawnsOn(g.card(p.pos), p).length ? 1.6 : 0;
      case 9: return win === 'P' && meta(g, p) ? 2 : 0;
      case 8: case 13: return win === 'S' && pedaggio(g, p) ? 5 : 0; /* toglie la pedina che costerebbe 1 D */
      case 14: if (win === 'S' && liberando(g, p)) return 5; /* falls through */
      case 16: return win !== 'O' && allarme(g, p, 2) ? 3 : 0; /* nel turno altrui costa 1 D: solo per fermare chi risolve */
      case 19: { const k = [[1, 4], [5, 7], [8, 10]].filter(([a, b]) => Object.keys(p.ab).some(x => +x >= a && +x <= b)).length; return k && p.F > 0 && (k > 1 || p.F <= 1) ? 3.8 : 0; }
      case 41: return scambio(g, p) ? 1.5 : 0;
      case 48: return win !== 'O' && disturbo(g, p) ? 2.5 : 0;
      case 27: return win === 'P' ? 1.8 : 0;
      case 28: { const q = leader(g, p); return Object.keys(q.ab).length && (q.ab[5] || q.ab[10] || hot) ? 2.6 : 0; }
      case 31: return win === 'P' ? (!g.has(p, 5) ? 2.4 : 1.5) : 0;
      case 32: return win !== 'O' && mano > 2 ? 6 : win !== 'O' && p.F > 0 && mano === 2 ? 2.6 : 0;
      case 42: return win === 'P' ? 1.6 : 0;
      case 46: return 2;
      case 47: return win === 'P' && g.abOpts(p, 3).length ? 2.2 : 0;
      case 49: return 2.4 + g.others(p).length * 0.3;
      case 22: return win === 'R' && g.card(p.pos) && missNow(g, p) > 0 && p.t.rr === 0 && idle().length ? 3 : 0;
      case 36: { if (win !== 'R') return 0; const m = missNow(g, p) - g.sconto(p, 3), pl = g.plan(p).map(x => x.b); return m === 1 && p.t.rr === 0 && g.rolled(p).some(d => !pl.includes(d.b)) ? 2 : 0; }
      case 50: { if (win !== 'R') return 0; const was = p.t.block, a = g.plan(p).length; p.t.block = 99; const b = g.plan(p).length; p.t.block = was; return b > a ? 3 : 0; }
      default: return 0;
    }
  };
  if (solo) return solo.n && val(solo);
  const c = p.hand.filter(h => g.usable(p, h, win, {}) && !(p.t.no || []).includes(h.uid));
  const h = best(c, val); return h && val(h) > 0 ? h.uid : null;
}

function act(g, p, req) {
  const f = freeCard(g, p, req.phase);
  if (f != null) return { a: 'play', uid: f };
  if (req.phase === 'P') return { a: 'place', card: best(g.S.market.filter(c => g.canPlace(p, c)), c => scoreCard(g, p, c)).uid };
  if (req.phase === 'R') { const m = modPick(g, p); if (m && (g.has(p, 9) || p.t.rr === 0)) return m; const r = rerollPick(g, p); return r ? { a: 'reroll', dice: r } : m || { a: 'done' }; }
  if (req.opts.length) {
    const c = g.card(p.pos), k = cost(g, p, c), L = g.S.opt.limD, q = g.penalty(p, c);
    const v = o => (p.liv && L && p.D + q.D - (o.n === 5 || o.c5 ? 1 : 0) > L) || (o.c5 && g.S.opt.limF && p.F + q.F + 2 > g.S.opt.limF) ? -99 : worth(g, p, o.c5 ? 5 : o.n, c, o.c5) - k - (o.joker ? 0.4 : 0), o = best(req.opts, v); /* l'Esperto non si elimina da solo */
    const wait = o.n === 3 && !o.c5 && g.has(p, 5) && p.F === 0 && !g.abOpts(p, 3).length;
    if (v(o) > 0 && !wait) return { a: 'solve', n: o.n, joker: o.joker, c5: o.c5 };
  }
  return { a: 'end' };
}

function react(g, p, req) {
  const x = req.ctx, by = x.by != null ? g.pl(x.by) : null, hs = p.hand.filter(h => req.cards.includes(h.uid)), danger = by && (load(by) < 7 || by === leader(g, p));
  const val = h => {
    switch (req.trigger) {
      case 'mysolve': return h.n === 12 ? x.D * 2.6 - 1 : h.n === 11 ? 1.6 : h.n === 10 ? x.F + (p.F > x.F ? 1 : 0) - 0.5 : 0.5;
      case 'success': return 3;
      case 'reroll': return danger && load(by) < 5 && missNow(g, by) <= 1 ? 1 : 0;
      case 'assign': return h.n === 33 && missNow(g, by) <= 0 && danger ? 1 : 0;
      case 'solve': return h.n === 40 ? 2 : !danger ? 0 : g.S.opt.intralcio && [8, 13, 14, 16].includes(h.n) ? (g.S.opt.limD && p.D >= g.S.opt.limD ? 0 : 1) : 1.2;
      case 'played': return h.n === 52 ? 2 : [3, 21, 4, 5, 6, 18, 24, 25, 28, 44, 45, 46, 49].includes(x.n) && g.r() < 0.6 ? 1 : 0;
      case 'after': return h.n === 39 ? 1 : [1, 2, 4, 5, 18, 24, 26, 44, 49].includes(x.n) ? 1 : 0;
      case 'oppkeep': return (g.S.players.length === 2 ? FORZA2 : FORZA4)[x.card] >= 0.8 ? 1 : 0;
    }
    return 0;
  };
  const h = best(hs, val); return h && val(h) > 0 ? h.uid : null;
}

function pick(g, p, req) {
  const o = req.options, id = f => best(o, f).id, q = x => g.pl(x.pl);
  switch (req.tag) {
    case 'hit': return id(x => x.id === p.id ? -99 : -load(q(x)));
    case 'hit3': return id(x => 2.5 * Math.min(3, q(x).hand.length) - load(q(x)));
    case 'giveD': return id(x => x.id === p.id ? 99 : load(q(x)));
    case 'pawn': return id(x => q(x) === p ? -99 : (g.cur === p && p.pos != null && q(x).pos === p.pos ? 50 : 0) - load(q(x)));
    case 'dest': return o[Math.floor(g.r() * o.length)].id;
    case 'clear': return id(x => (x.id === p.pos && liberando(g, p) ? 9 : 0) + (g.cur !== p && g.cur.pos === x.id ? 5 : 0) + g.diceOn(g.card(x.id), p).length - 2 * conta(g.card(x.id), p.id));
    case 'kill': return id(x => (x.card === p.pos ? 3 : 0) - load(g.pl(x.die.p)) * 0.1);
    case 'abil': return id(x => DEF.w[x.id]);
    case 'borrow': return id(x => ({ 5: g.has(p, 5) ? 0 : 5, 6: 8, 7: 8, 4: p.F > 1 ? 7 : 1, 3: 4, 10: 9, 2: 3 }[x.id] || 1));
    case 'token': return p.D ? 'D' : 'F';
    case 'scambio': { const O = g.S.opt; return O.limF && p.F > O.limF ? 'si' : O.limD && p.D + 1 > O.limD ? 'no' : 'si'; }
    case 'dono': return id(x => x.id === 'no' ? -999 : -load(q(x)) + g.r() * 0.01); /* a parità sceglie a caso */
    case 'plus': return 'me';
    case 'anche': return p.D > 0 || p.F > 0 ? 'no' : 'si';
    case 'scrap': return id(x => ({ 4: 5, 5: p.D ? 6 : 0, 44: 5, 24: 4, 2: 3, 26: 3, 34: 4, 18: 5, 49: 4, 47: 4, 9: -3, 41: 1, 48: -2, 42: -1 }[x.id] || 1));
    case 'auto': return id(x => -cost(g, p, g.card(x.id)));
    case 'spoil': { const b = g.plan(g.cur).map(z => z.b); return id(x => b.includes(x.id) ? 1 : 0); }
    case 'facedie': { const b = g.plan(p).map(z => z.b); return id(x => (b.includes(x.id) ? 0 : 2) + (x.die.v === x.die.b ? 1 : 0)); }
    case 'face': { const c = g.card(p.pos), pl = g.plan(p), m = c ? [2, 3, 4, 0, 1].filter(i => !c.slots[i] && !pl.some(z => z.slot === i)).map(i => CARDS[c.n].v[i]) : []; return (m.find(v => o.find(x => x.id === v && x.die.v !== x.die.b)) || o[0].id); }
    case 'cambia': { const c = disturbo(g, p); return id(x => (c && x.id === c.uid ? 9 : 0) - conta(g.card(x.id), p.id)); }
    case 'posto': { const t = meta(g, p); return id(x => (t && x.market === t.uid ? 9 : 0) + (+String(x.id).split('/')[1] > 1 ? 1 : 0)); }
    case 'posto2': return id(x => x.id === 'no' ? -1 : +String(x.id).split('/')[1] > 1 ? 1 : 0);
    case 'cedi': { const f = g.S.players.length === 2 ? FORZA2 : FORZA4; return id(x => -f[x.n]); }
    case 'gira': { const v = girabili(g, p); return o.some(x => x.id === v[0]) ? v[0] : id(x => x.die.v === x.die.b ? 1 : 0); }
    case 'gira2': { const v = girabili(g, p).filter(b => b !== req.primo); return v.length && girabili(g, p).includes(req.primo) ? v[0] : 'no'; }
    case 'prendi': { const f = g.S.players.length === 2 ? FORZA2 : FORZA4; return id(x => f[g.card(x.id).n]); }
  }
  return o[0].id;
}

function use(g, p, req) {
  const WANT = PW(g, p).w;
  const ab = req.options.filter(x => x.ab), k = ab.length ? best(ab, x => WANT[x.ab]) : null, keep = req.options.find(x => x.id === 'keep');
  const good = keep && ![9, 48, 32, 10].includes(req.card);
  if (req.insieme && k) return k.id;
  if (req.extra && p.F + p.D < 6) return k ? k.id : 'drop';
  const strong = keep && [2, 4, 5, 6, 18, 24, 26, 34, 44, 47, 49, 50].includes(req.card), n = Object.keys(p.ab).length;
  if (strong && n >= 4 && !p.hand.length && (!k || WANT[k.ab] < 8)) return 'keep';
  if (k && (WANT[k.ab] >= 5 || !good)) return k.id;
  return good ? 'keep' : k ? k.id : 'drop';
}

root.Peni.PESI = { DEF, ESP2, ESP4, FORZA2, FORZA4 };
root.Peni.think = function (g, p, req) {
  switch (req.kind) {
    case 'act': return act(g, p, req);
    case 'free': return freeCard(g, p, 'O');
    case 'react': return react(g, p, req);
    case 'pick': return pick(g, p, req);
    case 'use': return use(g, p, req);
    case 'multi': { if (req.tag === 'lascia') { const f = g.S.players.length === 2 ? FORZA2 : FORZA4, tutte = p.D === 0 && p.F <= req.options.length * (g.has(p, 4) ? 2 : 1), v = req.options.filter(x => tutte || f[x.n] < DEBOLE).map(x => x.id); return v.length ? v : null; } const b = g.plan(p).map(z => z.b), f = req.options.filter(x => !b.includes(x.id)).map(x => x.id); return f.length ? f : null; }
    case 'order': return req.cards.map((_, i) => i);
  }
  return null;
};
})(typeof window !== 'undefined' ? window : globalThis);
