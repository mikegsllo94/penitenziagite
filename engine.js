/* Penitenziagite! motore di gioco.
   Nessun riferimento alla pagina: la grafica e il computer rispondono alle domande con ui.ask(). */
(function (root) {
'use strict';

/* Finestre in cui una carta si può giocare:
   P = tuo turno, prima di posizionarti · R = tuo turno, durante i lanci · S = tuo turno, dopo aver riposto i dadi
   O = turno di un altro · le altre parole sono reazioni a un evento preciso. */
const CARDS = {
  1:  [[2,4,5,1,6], 'Non prendi i prossimi 2 F', 'Eviti i prossimi 2 F', 'PRSO'],
  2:  [[5,3,6,6,2], 'Non prendi il prossimo D', 'Eviti il prossimo D', 'PRSO'],
  3: [[5,1,3,4,2], 'Un avversario prende 1 F per ogni carta che ha in mano, almeno 1 e al massimo 3', '1 F per ogni carta in mano altrui', 'PRSO'],
  4: [[5,1,3,4,6], 'Un avversario prende 2 F', 'Un avversario prende 2 F', 'PRSO'],
  5:  [[4,4,6,4,6], 'Scambia un tuo D con un F di un avversario che ha meno D di te', 'Scambia un tuo D con un F altrui', 'PRSO'],
  6:  [[4,4,5,6,5], 'Scambia un D di qualsiasi giocatore con un F di un altro che ha meno D di lui', 'Scambia D e F fra due giocatori', 'PRSO'],
  7: [[6,6,6,6,5], 'La prossima carta che risolvi ti fa sbloccare due abilità invece di una', 'La prossima carta sblocca 2 abilità', 'PRS'],
  8: [[6,5,5,6,5], "Sposta la pedina di un avversario su un'altra carta, in qualsiasi momento (non conta nel limite di carte). Nel turno di un altro prendi 1 D", 'Sposta una pedina, sempre', 'PRSO solve'],
  9:  [[5,1,6,3,2], "Sposta fino a due tuoi dadi già riposti sugli spazi liberi che vuoi di un'altra carta: prendono il numero dello spazio", "Porta 2 dadi riposti su un'altra carta", 'P'],
  10: [[1,4,5,3,6], 'Quando risolvi una carta con dadi avversari non prendi F per quei dadi e scarti 1 F in più', 'Dadi avversari: scarti 1 F in più', 'mysolve'],
  11: [[6,2,5,5,4], 'Hai altri due rilanci in questo turno, gratis', 'Altri due rilanci gratis', 'R'],
  12: [[4,5,6,2,6], 'Non prendi nessun D quando risolvi una carta con pedine avversarie', 'Eviti ogni D da pedine avversarie', 'mysolve'],
  13: [[5,5,6,5,5], 'Sposta o rimuovi una pedina qualsiasi dove vuoi, su una carta o sulla plancia del proprietario. Nel turno di un altro prendi 1 D', 'Sposta o rimuovi una pedina', 'PRSO solve'],
  14: [[4,2,3,5,6], 'Rimuovi tutti i dadi e le pedine avversari da una carta. Nel turno di un altro prendi 1 D', 'Sgombera una carta', 'PRSO solve'],
  15: [[5,5,6,6,5], 'Gira fino a due dei tuoi dadi lanciati sulla faccia opposta, anche se bloccati (1 e 6, 2 e 5, 3 e 4)', 'Gira 2 dadi sulla faccia opposta', 'R'],
  16: [[4,1,6,5,2], 'Rimuovi fino a due dadi avversari da una carta. Nel turno di un altro prendi 1 D', 'Rimuovi 2 dadi avversari', 'PRSO solve'],
  17: [[3,5,2,6,4], 'Quando un avversario risolve una carta su cui hai dei dadi, scarta 1 F per ogni tuo dado', 'Dadi sfruttati da altri: scarti 1 F l\'uno', 'success'],
  18: [[4,2,6,3,1], 'Dai 1 tuo F al giocatore con meno segnalini', 'Dai 1 F a chi ne ha meno', 'PRSO'],
  19: [[2,5,6,1,4], "Scarta 1 F per ogni step della plancia, base, centro e cima, dove hai già un'abilità", 'Scarti 1 F per ogni step raggiunto', 'PS'],
  20: [[6,3,5,4,5], "Dopo aver risolto una carta, posizionati subito su un'altra e lancia di nuovo i tuoi dadi", "Un'altra carta nello stesso turno", 'S'],
  21: [[3,5,6,6,1], 'Dai una carta della tua mano e 1 tuo D a un avversario che ha quanti D te o meno', 'Dai 1 D e una carta', 'PRSO'],
  22: [[6,2,5,5,3], 'Rilancia quanti dadi vuoi, senza usare un rilancio. In questo turno i dadi bloccati non ti danno F', 'Rilancio extra, blocchi senza F', 'R'],
  23: [[2,5,3,1,6], 'Rinuncia ai rilanci di questo turno e scarta 1 F', 'Niente rilanci, scarti 1 F', 'PR'],
  24: [[5,4,2,6,6], 'Il prossimo F preso da un avversario che ha quanti D te o meno diventa un D', 'Il prossimo F altrui diventa D', 'PRSO'],
  25: [[6,1,4,5,2], 'I prossimi 2 F presi da un avversario valgono doppio', 'I prossimi 2 F altrui raddoppiano', 'PRSO'],
  26: [[3,4,2,1,6], 'La prossima volta che scarti un F, ne scarti 3', 'Il prossimo scarto toglie 3 F', 'PRSO'],
  27: [[3,4,6,1,6], 'Guarda le prime tre carte del mazzo, prendine una in mano e rimetti le altre in cima', 'Scegli fra 3 carte del mazzo', 'PRSO'],
  28: [[5,4,6,1,6], "Disattiva un'abilità dalla plancia di un giocatore ma prendi il segnalino che vi era riposto", "Spegni un'abilità, prendi il segnalino", 'PRSO'],
  29: [[3,4,6,1,5], 'Annulla una carta o un rilancio di un avversario', 'Annulla una carta o un rilancio', 'played reroll'],
  30: [[3,5,6,1,2], 'Copia la carta avversaria appena giocata', 'Copia la carta avversaria', 'after'],
  31: [[2,3,1,6,5], "Attiva un'abilità da 1 a 7 che non hai ancora sbloccato, fino alla fine del turno. Se non puoi, rimuovi un tuo segnalino invece", "Abilità in prestito per un turno", 'PR'],
  32: [[3,5,1,6,4], 'Non conta nel limite: scarti 1 F e in questo turno puoi giocare altre due carte', 'Scarti 1 F e giochi altre 2 carte', 'PRSO'],
  33: [[6,6,5,5,4], "L'avversario rilancia 1 dado a tua scelta", 'Fai rilanciare 1 dado altrui', 'assign'],
  34: [[6,1,2,4,3], 'Puoi utilizzare il successo avversario per rimuovere anche un tuo segnalino dello stesso tipo', 'Sfrutta il successo altrui', 'success'],
  35: [[6,1,4,5,3], 'Per tutto il turno puoi rilanciare anche i dadi bloccati', 'Rilanci anche i dadi bloccati', 'R'],
  36: [[6,6,4,6,6], 'Posiziona un tuo dado sulla faccia che vuoi ma prendi un segnalino F', 'Scegli la faccia di un tuo dado, +F', 'R'],
  37: [[2,5,1,4,3], 'Scarta quante carte vuoi dalla tua mano: per ognuna scarti 1 F', 'Scarti 1 F per ogni carta che lasci', 'PS'],
  38: [[6,4,5,1,5], 'Prendi in mano la carta che un avversario ha appena risolto. Lui prende la prima del mazzo', 'Prendi tu la carta risolta da un altro', 'oppkeep'],
  39: [[6,2,3,5,4], 'Aggiungi la carta avversaria appena giocata alla tua mano invece di farla finire negli scarti', 'Ruba la carta appena giocata', 'after'],
  40: [[6,5,6,5,6], 'Posizionati su una carta che sta per essere risolta', 'Salta su una carta in risoluzione', 'solve'],
  41: [[5,5,5,5,4], 'Metti questa carta sul tavolo al posto di una libera da pedine e dadi, e prendi quella in mano', 'Scambiala con una carta del tavolo', 'PS'],
  42: [[5,2,4,6,3], 'Prendi una qualsiasi carta dalla pila degli scarti', 'Prendi uno scarto qualsiasi', 'PRSO'],
  43: [[6,1,2,3,5], 'Scarta 1 F per ogni avversario che ha meno segnalini di te', 'Scarti 1 F per ogni avversario avanti', 'PS'],
  44: [[5,5,4,5,4], 'Un F di un avversario che ha quanti D te o meno diventa un D', 'Un F altrui diventa D', 'PRSO'],
  45: [[5,1,2,4,6], 'Un avversario prende 1 F e nel suo prossimo turno non può rilanciare', '1 F a un avversario, che salta i rilanci', 'PRSO'],
  46: [[4,4,6,6,5], 'Prendi una carta a caso dalla mano di un avversario', 'Ruba una carta a caso', 'PRSO'],
  47: [[4,6,5,2,5], 'Risolvi automaticamente una carta, sempre come con 3 dadi, e prendi 1 D', 'Risolvi subito una carta, +1 D', 'P'],
  48: [[5,4,3,2,1], 'Sostituisci una carta sul tavolo con la prima del mazzo', 'Sostituisci una carta sul tavolo', 'PS'],
  49: [[1,4,2,6,3], 'Tutti gli avversari prendono 1 F', 'Tutti gli avversari prendono 1 F', 'PRSO'],
  50: [[3,6,5,5,1], 'Puoi utilizzare un qualsiasi numero di valori bloccati dei tuoi dadi per risolvere una carta', 'Usi tutti i valori bloccati', 'R'],
  51: [[6,2,5,4,3], 'Scarta 1 F per ogni tuo dado riposto sulla carta dove sei, fino a 3', 'Scarti 1 F per ogni tuo dado riposto', 'PS'],
  52: [[4,3,6,2,6], "L'effetto di una carta appena giocata contro di te ricade su chi l'ha giocata", "L'effetto ricade su chi ti colpisce", 'played'],
  53: [[1,4,5,2,3], 'Rinuncia a tutto il turno e scarta 1 D. Nel tuo prossimo turno i lanci non ti danno peccati', 'Salti il turno, scarti 1 D', 'P'],
  54: [[3,2,4,6,1], 'Fino al tuo prossimo turno nessun altro può salire sulla carta dove sei', 'Nessuno può salire sulla tua carta', 'PS']
};
const minu = s => s.charAt(0).toLowerCase() + s.slice(1);
for (const n in CARDS) { const c = CARDS[n]; CARDS[n] = { n: +n, v: c[0], text: c[1], short: c[2], when: c[3] }; }

/* La plancia segue i ventidue sentieri dell'albero delle Sefirot, numerati dal basso e da sinistra a destra. */
const PATHS = [[1,2],[1,3],[1,4],[2,3],[2,4],[2,5],[3,4],[3,5],[3,6],[4,5],[4,7],[5,6],[5,7],[5,8],[5,9],[5,10],[6,7],[6,8],[7,9],[8,9],[8,10],[9,10]];
const ABIL = {
  1: ['Malkuth', '±1 a un dado', 'Una volta per turno puoi aggiungere o sottrarre 1 al risultato di un dado, prendendo un F.'],
  2: ['Yesod', 'Blocchi perdonati', 'Conteggi un dado bloccato in meno nelle penalità. Con il rilancio gratis puoi rilanciare anche i dadi bloccati.'],
  3: ['Hod', 'Rilancio doppio', 'Il rilancio gratis vale per due dadi insieme. Per rilanciare quelli bloccati serve anche la 2.'],
  4: ['Netzach', 'Un veniale in meno', 'Ogni volta che scarti un segnalino, scarti anche un F.'],
  5: ['Tiferet', 'Fila superiore', 'Solo con questa abilità puoi occupare la fila superiore: risolvi le carte con 5 dadi e scarti i D.'],
  6: ['Gevurah', 'Dado in più', 'Acquisisci il dado riposto su questo spazio, quello che si blocca su 1.'],
  7: ['Chesed', 'Dado, e 3 come 5', 'Acquisisci il dado riposto su questo spazio, quello che si blocca su 2. Se hai anche la 5, quando risolvi una carta con 3 dadi puoi prendere 2 F e farla valere come con 5: scarti 1 D e puoi sbloccare anche la 8, la 9 e la 10.'],
  8: ['Binah', '5 carte e jolly', 'Puoi tenere in mano fino a 5 carte. Quando risolvi puoi scartarne una come jolly: vale due risultati qualsiasi.'],
  9: ['Chokhmah', 'Meno penalità', 'Risolvere una carta con avversari presenti costa un D in meno. Il ±1 a un dado non costa più un F.'],
  10: ['Keter', 'Un risultato in meno', 'Ti serve un risultato in meno per risolvere una carta con 3 dadi. Se scarti una carta risolta con 5 dadi, togli un altro segnalino a scelta.']
};
/* Regole opzionali: tavolo = carte in più o in meno; limF e limD = oltre quanti segnalini si perde (0 = nessun limite);
   cambio = quanti F valgono un D; attesa = in due giocatori, due turni prima di salire sulla carta avversaria; dieci = quante abilità servono già per la 10; inizio = fino a quale abilità si può sbloccare per prima (4 = la base, 7 = tutte tranne la cima); dono = un F scartato passa a un avversario con l'abilità 5;
   carta = da quanti dadi in su si prendono insieme abilità e carta (3, 5, oppure 0 = mai); paga = rilanci dal secondo in poi (0 gratis, 1 a 1 F con un dado, 2 a 1 F con quanti dadi si vuole); quota = quanti F si pagano al massimo per i dadi avversari;
   giro = si completa il giro prima di decidere chi vince; intralcio = 8, 13, 14 e 16 costano 1 D nel turno di un altro. */
const BASE = { facile: false, tavolo: 0, limF: 12, limD: 6, cambio: 4, attesa: false, dono: false, carta: 3, paga: 2, quota: 1, giro: true, intralcio: true, dieci: 4, inizio: 4 };
/* Le partite salvate prima di queste regole continuano senza. */
const PRIMA = { carta: 0, paga: 0, quota: 5, giro: false, dieci: 0, inizio: 7 };
const INTRALCIO = [8, 13, 14, 16];
const LOW = [2, 3, 4], ALL = [0, 1, 2, 3, 4], HAND = 3, SUPPLY = 12;

const LIBERE = [8, 32]; /* non contano nel limite di una carta per turno */
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

class Game {
  constructor(ui, rnd) { this.ui = ui; this.r = rnd || Math.random; this.queue = []; this.dead = false; }

  caso() { if (this.ui.caso) this.ui.caso(); }
  d6() { return 1 + Math.floor(this.r() * 6); }

  /* ---------- preparazione ---------- */
  setup(list, opt) {
    opt = Object.assign({}, BASE, opt === true ? { facile: true } : opt || {});
    const S = this.S = { v: 8, opt, mid: false, again: false, done: false, players: [], market: [], deck: shuffle(Object.keys(CARDS).map(Number), this.r), discard: [],
      supply: SUPPLY * list.length, uid: 0, cur: 0, turnNo: 0, phase: 'P', rolled: [], mods: [], log: [], over: null, fx: null };
    list.forEach((d, i) => {
      const p = { id: i, name: d.name, ai: !!d.ai, liv: d.liv || 0, F: 4, D: 3, ab: {}, tmp: [], stock: {}, hand: [], pos: null, posT: 0, rem: !!d.rem, turns: 0, out: false, plays: 0, max: 1,
        st: { noF: 0, noD: 0, dToF: 0, fToD: 0, dbl: 0, twoF: 0, plusF: 0, xF: 0, fast: 0, libero: 0, corto: 0 }, t: {} };
      p.dice = [1, 2, 3, 4, 5, 6].map(b => ({ b, v: this.d6(), loc: 'res' }));
      /* Si comincia tutti con i dadi che si bloccano su 3, 4, 5 e 6. Quelli dell'1 e del 2 arrivano con le abilità 6 e 7. */
      p.stock = { 6: 1, 7: 2 };
      p.dice.forEach(x => { if (x.b < 3) x.loc = 'stock'; });
      S.supply -= 4;
      S.players.push(p);
    });
    for (let i = 0; i < Math.max(1, (list.length === 2 ? 3 : list.length) + opt.tavolo); i++) this.addCard();
    this.log(null, 'La partita comincia: 4 F e 3 D a testa.');
  }

  /* ---------- interrogazioni ---------- */
  get cur() { return this.S.players[this.S.cur]; }
  pl(i) { return this.S.players[i]; }
  alive() { return this.S.players.filter(p => !p.out); }
  others(p) { const k = this.S.players.length, o = []; for (let i = 1; i < k; i++) { const q = this.S.players[(p.id + i) % k]; if (!q.out) o.push(q); } return o; }
  has(p, k) { return !!p.ab[k] || p.tmp.includes(k); }
  card(uid) { return this.S.market.find(c => c.uid === uid); }
  reserve(p) { return p.dice.filter(d => d.loc === 'res'); }
  onCard(p) { return p.dice.filter(d => d.loc === 'card'); }
  rolled(p) { return p.dice.filter(d => this.S.rolled.includes(d.b) && d.loc === 'res'); }
  blocked(d) { return d.v === d.b; }
  pawnsOn(c, but) { return this.alive().filter(q => q.pos === c.uid && q !== but); }
  diceOn(c, but) { return c.slots.filter(s => s && s.p !== but.id); }
  handMax(p) { return this.has(p, 8) ? 5 : HAND; }
  /* In due: sulla carta dell'avversario si sale solo dopo che sono passati due turni dal suo arrivo. */
  attesa(p, c) {
    const S = this.S; if (!S.opt.attesa || S.players.length !== 2 || p.pos === c.uid || c.slots.some(s => s && s.p === p.id)) return 0;
    const q = this.pawnsOn(c, p)[0]; return q ? Math.max(0, 3 - (S.turnNo - q.posT)) : 0;
  }
  /* Carta 54: fino al turno dopo di chi l'ha giocata nessun altro sale sulla sua carta. */
  chiusa(p, c) { const s = this.S.sigillo; return !!s && s.uid === c.uid && s.by !== p.id && p.pos !== c.uid; }
  canPlace(p, c) { const no = m => this.attesa(p, m) || this.chiusa(p, m); return !no(c) || this.S.market.every(no); }
  move(p, uid) { if (p.pos !== uid) p.posT = this.S.turnNo; p.pos = uid; }
  rows(p) { return this.has(p, 5) ? ALL : LOW; }
  /* Tre step: la base (1-4), da cui si comincia, il centro (5-7) e la cima (8-10), che vuole 5 dadi. Si sale lungo i sentieri. */
  abOpts(p, n) {
    const got = Object.keys(p.ab).map(Number), out = [];
    for (let k = 1; k <= (n === 5 ? 10 : 7); k++) if (!p.ab[k] && !(k === 10 && got.length < this.S.opt.dieci) && (got.length ? PATHS.some(([a, b]) => (a === k && p.ab[b]) || (b === k && p.ab[a])) : k <= this.S.opt.inizio)) out.push(k);
    return out;
  }

  /* Quali dadi andranno su quali riquadri: prima la fila inferiore. */
  /* Dadi bloccati che si possono riporre: quelli della carta 50. */
  usabili(p) { return p.t.block || 0; }
  plan(p) {
    const c = this.card(p.pos); if (!c) return [];
    const v = CARDS[c.n].v, free = this.rows(p).filter(i => !c.slots[i]).sort((a, b) => (a < 2) - (b < 2) || a - b);
    let blk = this.usabili(p); const out = [];
    const pref = p.t.pref || [], dice = this.rolled(p).filter(d => d.b !== p.t.hold).sort((a, b) => pref.includes(b.b) - pref.includes(a.b) || this.blocked(a) - this.blocked(b));
    for (const d of dice) {
      if (this.blocked(d) && blk <= 0) continue;
      const k = free.findIndex(i => v[i] === d.v);
      if (k < 0) continue;
      if (this.blocked(d)) blk--;
      out.push({ b: d.b, slot: free[k] }); free.splice(k, 1);
    }
    return out;
  }
  /* Un dado escluso che ha lo stesso valore di uno già destinato alla carta: si può scegliere questo. */
  rival(p, b) { const d = this.rolled(p).find(x => x.b === b), pl = this.plan(p).map(x => x.b); if (!d || pl.includes(b) || (this.blocked(d) && !(this.usabili(p) > 0))) return null; const z = this.rolled(p).find(x => x.v === d.v && pl.includes(x.b)); return z ? z.b : null; }
  wouldFit(p, b) { const h = p.t.hold; p.t.hold = null; const r = this.plan(p).some(x => x.b === b); p.t.hold = h; return r; }

  /* Risultati che mancano; il jolly dell'abilità 8 ne vale due qualsiasi. */
  missing(c, n, jolly) { return Math.max(0, (n === 5 ? ALL : LOW).filter(i => !c.slots[i]).length - (jolly ? 2 : 0)); }
  /* L'abilità 10 toglie un risultato solo alle risoluzioni con 3 dadi. */
  sconto(p, n) { return n === 3 && this.has(p, 10) ? 1 : 0; }
  jolly(p) { return this.has(p, 8) ? p.hand.filter(h => this.ready(h)) : []; }
  solveOpts(p) {
    const c = this.card(p.pos); if (!c) return [];
    const out = [], jolly = this.jolly(p).length > 0;
    for (const n of this.has(p, 5) ? [5, 3] : [3]) {
      const senza = this.missing(c, n) <= this.sconto(p, n);
      if (!senza && !(jolly && this.missing(c, n, true) <= this.sconto(p, n))) continue;
      const o = { n, joker: senza ? null : 1 };
      /* Abilità 7, solo insieme alla 5: 3 dadi valgono come 5, prendendo 2 F. */
      if (n === 3 && this.has(p, 7) && this.has(p, 5) && (p.D > 0 || this.abOpts(p, 5).some(k => k > 7))) out.push({ ...o, c5: 1 });
      out.push(o);
    }
    return out;
  }
  penalty(p, c) {
    const pawns = this.pawnsOn(c, p).length;
    return { D: Math.max(0, pawns - (this.has(p, 9) ? 1 : 0)), F: Math.min(this.S.opt.quota, this.diceOn(c, p).length) };
  }
  /* Il primo rilancio del turno è gratis, i successivi costano 1 F (regola opzionale). La carta 11 ne dà due gratis. */
  costoRilancio(p) { return this.S.opt.paga && !p.t.libero && !(p.t.gratis > 0) ? 1 : 0; }
  /* Quanti dadi si possono rilanciare insieme adesso. */
  insieme(p) { return p.t.libero ? 6 : this.S.opt.paga === 2 && this.costoRilancio(p) ? 6 : this.has(p, 3) && !this.costoRilancio(p) ? 2 : 1; }
  /* Un dado bloccato si rilancia solo col rilancio gratis di chi ha l'abilità 2, o nel turno in cui si gioca la carta 35. */
  sciolti(p) { return !!p.t.sciolti || (this.has(p, 2) && !this.costoRilancio(p)); }
  rilanciabile(p, d) { return !this.blocked(d) || this.sciolti(p); }
  blockPenalty(p) {
    if (p.t.libero) return null; /* dopo un ritiro (carta 53) */
    const k = this.rolled(p).filter(d => this.blocked(d)).length - (this.has(p, 2) ? 1 : 0);
    return k >= 3 ? 'D' : k >= 1 && !p.t.noF ? 'F' : null;
  }
  ready(h) { return h.since < this.S.turnNo || h.fast; }
  usable(p, h, win, ctx) {
    const c = CARDS[h.n], e = FX[h.n];
    if (!e || p.out || !this.ready(h) || (p.plays >= p.max && !LIBERE.includes(h.n) && !h.fast)) return false;
    const w = c.when.split(' ');
    if (!(win.length === 1 ? w.some(x => x === x.toUpperCase() && x.includes(win)) : w.includes(win))) return false;
    return !e.ok || !!e.ok(this, p, ctx || {});
  }

  /* ---------- movimenti ---------- */
  log(p, text) { this.S.log.push({ p: p ? p.id : null, t: text, n: this.S.turnNo }); if (this.S.log.length > 400) this.S.log.shift(); }
  draw() { const S = this.S; if (!S.deck.length && S.discard.length) { S.deck = shuffle(S.discard, this.r); S.discard = []; this.caso(); this.log(null, 'Il mazzo è finito: si rimescolano gli scarti.'); } return S.deck.length ? S.deck.pop() : null; }
  addCard(at) {
    const n = this.draw(); if (n == null) { if (at != null) this.S.market.splice(at, 1); return; }
    const c = { uid: ++this.S.uid, n, slots: [null, null, null, null, null] };
    if (at != null) this.S.market[at] = c; else this.S.market.push(c);
  }
  give(p, n) { p.hand.push({ uid: ++this.S.uid, n, since: this.S.turnNo }); }
  dieHome(p, b) { const d = p.dice.find(x => x.b === b); if (d.loc === 'card') for (const c of this.S.market) c.slots = c.slots.map(s => s && s.p === p.id && s.b === b ? null : s); if (d.loc !== 'stock') d.loc = 'res'; }
  clearCard(c) { c.slots.forEach(s => s && this.dieHome(this.pl(s.p), s.b)); this.S.players.forEach(q => { if (q.pos === c.uid) q.pos = null; }); }
  removeCard(c) { this.clearCard(c); this.S.market.splice(this.S.market.indexOf(c), 1); this.S.discard.push(c.n); }
  trim() {
    if (this.S.market.length < 2) return;
    const w = c => this.pawnsOn(c).length + c.slots.filter(Boolean).length;
    this.removeCard([...this.S.market].sort((a, b) => w(a) - w(b))[0]);
  }

  /* Prendere segnalini, con gli effetti in attesa sul giocatore. */
  gain(p, t, k, why) {
    let f = 0, d = 0; const st = p.st, note = [];
    for (let i = 0; i < k; i++) {
      let type = t, q = 1;
      if (type === 'F') { if (st.fToD) { st.fToD--; type = 'D'; note.push('un F diventa D'); } else if (st.dbl) { st.dbl--; q = 2; note.push('un F raddoppia'); } }
      if (type === 'D') { if (st.noD) { st.noD--; note.push('un D evitato'); continue; } if (st.dToF) { st.dToF--; type = 'F'; note.push('un D diventa F'); } }
      if (type === 'F') while (q--) {
        if (st.noF) { st.noF--; note.push('un F evitato'); continue; }
        if (this.S.supply > 0) { this.S.supply--; p.F++; f++; } else { p.D++; d++; note.push('riserva di F finita'); }
      } else { p.D++; d++; }
    }
    if ((f || d) && st.xF) { st.xF--; p.F++; f++; this.S.supply--; note.push('un F in più'); }
    const what = [f && f + ' F', d && d + ' D'].filter(Boolean).join(' e ');
    this.log(p, (what ? 'prende ' + what : 'non prende segnalini') + (why ? ' (' + why + ')' : '') + (note.length ? ': ' + note.join(', ') : '') + '.');
    this.tick(p, f, d);
  }
  /* Scartare un segnalino: restituisce il tipo scartato. */
  shed(p, t, why) {
    let r = null, x = 0; const st = p.st;
    if (p[t] > 0) r = t; else if (t === 'D' && p.F > 0) r = 'F';
    if (!r) { this.log(p, 'non ha ' + t + ' da scartare.'); return null; }
    p[r]--;
    if (r === 'F' && st.twoF) { st.twoF--; x += 2; }
    if (st.plusF) { st.plusF--; x++; }
    if (this.has(p, 4)) x++;
    x = Math.min(x, p.F); p.F -= x;
    this.S.supply += (r === 'F' ? 1 : 0) + x;
    const f = x + (r === 'F' ? 1 : 0), d = r === 'D' ? 1 : 0; this.tolti = { F: f, D: d };
    this.log(p, 'scarta ' + [d && '1 D', f && f + ' F'].filter(Boolean).join(' e ') + (why ? ' (' + why + ')' : '') + '.');
    this.tick(p, -f, -d);
    return r;
  }
  tick(p, f, d) { if (this.ui.tick) this.ui.tick(p, f, d); }
  /* Il dado riposto sull'abilità passa nella riserva, se non è già in gioco grazie alla carta 31. */
  libera(p, k) { const d = p.stock[k] && p.dice.find(x => x.b === p.stock[k]); if (d && d.loc === 'stock') d.loc = 'res'; }
  unlock(p, k, tok) {
    p.ab[k] = { tok }; if (tok === 'F') this.S.supply--;
    this.libera(p, k);
    this.log(p, "sblocca l'abilità " + k + ' (' + ABIL[k][1] + ').');
  }
  lock(p, k) {
    const a = p.ab[k]; delete p.ab[k];
    if (p.stock[k] && !p.tmp.includes(k)) { this.dieHome(p, p.stock[k]); p.dice.find(d => d.b === p.stock[k]).loc = 'stock'; }
    if (a.tok === 'F') this.S.supply++;
    return a.tok;
  }

  /* ---------- domande ---------- */
  ask(p, req) { return this.ui.ask(p, req); }
  async beat(kind, ms) {
    await this.ui.show(kind, ms);
    if (this.dead) return new Promise(() => {});
    while (this.queue.length && !this.S.over) { const q = this.queue.shift(); await this.play(this.pl(q.p), q.uid, q.p === this.S.cur ? this.S.phase : 'O', {}); }
  }
  async choose(p, tag, title, options, must) {
    if (!options.length) return null;
    if (options.length === 1) return options[0].id;
    return this.ask(p, { kind: 'pick', tag, title, options, must: !!must });
  }
  async offer(trigger, who, ctx, depth) {
    for (const q of who) {
      if (this.S.over || ctx.cancel || ctx.taken) return;
      const cards = q.hand.filter(h => this.usable(q, h, trigger, ctx));
      if (!cards.length) continue;
      const uid = await this.ask(q, { kind: 'react', trigger, cards: cards.map(h => h.uid), ctx });
      if (uid != null) await this.play(q, uid, trigger, ctx, depth || 0);
    }
  }

  /* ---------- giocare una carta dalla mano ---------- */
  async play(p, uid, win, ctx, depth) {
    depth = depth || 0;
    const h = p.hand.find(x => x.uid === uid);
    if (!h || !this.usable(p, h, win, ctx)) return false;
    const e = FX[h.n], x = e.pick ? await e.pick(this, p, ctx) : {};
    if (x == null) return false;
    const at = p.hand.indexOf(h); if (at < 0) return false;
    p.hand.splice(at, 1);
    if (!LIBERE.includes(h.n) && !h.fast) p.plays++;
    this.log(p, 'gioca «' + (CARDS[h.n].nome ? CARDS[h.n].nome + '»: ' + minu(CARDS[h.n].short) + '.' : CARDS[h.n].short + '».'));
    this.S.fx = { play: h.n, by: p.id };
    await this.beat('card', 1100);
    const stop = { n: h.n, by: p.id, cancel: false, contro: h.n === 49 ? this.others(p).map(q => q.id) : [x.t, h.n === 6 ? x.b : null].filter(k => Number.isInteger(k) && k !== p.id) };
    Object.defineProperty(stop, 'x', { value: x, enumerable: false });
    if (depth < 2) await this.offer('played', this.others(p), stop, depth + 1);
    if (stop.cancel) { this.S.discard.push(h.n); this.S.fx = null; return true; }
    const resta = await e.do(this, p, x, ctx) === 'tavolo'; /* la 41 finisce sul tavolo, non negli scarti */
    this.checkWin();
    const aft = { n: h.n, by: p.id, taken: resta };
    if (!this.S.over && depth < 1) await this.offer('after', this.others(p), aft, depth + 1);
    if (!aft.taken) this.S.discard.push(h.n);
    this.ostacolo(p, h.n);
    this.S.fx = null;
    await this.beat('state', 350);
    return true;
  }
  /* Ostacolare qualcuno nel suo turno è un peccato capitale. */
  ostacolo(p, n) { if (INTRALCIO.includes(n) && this.S.opt.intralcio && this.cur !== p && !this.S.over) this.gain(p, 'D', 1, 'ha ostacolato ' + this.cur.name); }

  /* ---------- risolvere una carta ---------- */
  async solve(p, c, n, o) {
    o = o || {};
    if (!o.auto) {
      this.log(p, 'sta per risolvere una carta con ' + n + ' dadi.');
      await this.offer('solve', this.others(p), { card: c.uid, by: p.id, n });
      if (this.S.over) return true;
      let j = o.joker && this.jolly(p).length;
      if (!this.S.market.includes(c) || p.pos !== c.uid || this.missing(c, n, j) > this.sconto(p, n)) {
        this.log(p, 'non può più risolvere la carta.'); await this.beat('state', 700); return false;
      }
      if (j) {
        const v = this.jolly(p), u = await this.choose(p, 'cedi', 'Quale carta scarti come jolly?', v.map(h => ({ id: h.uid, label: CARDS[h.n].short, n: h.n })), true);
        j = v.find(h => h.uid === u) || v[0]; p.hand.splice(p.hand.indexOf(j), 1); this.S.discard.push(j.n); this.log(p, 'scarta una carta come jolly: vale due risultati.');
      }
    }
    const pen = this.penalty(p, c), ctx = { card: c.uid, D: pen.D, F: pen.F, dadi: this.diceOn(c, p).length };
    if (pen.D || ctx.dadi) await this.offer('mysolve', [p], ctx);
    if (this.S.over) return true;
    if (o.auto) this.gain(p, 'D', 1, 'risoluzione automatica');
    if (ctx.D) this.gain(p, 'D', ctx.D, 'pedine avversarie sulla carta');
    if (ctx.F) this.gain(p, 'F', ctx.F, 'dadi avversari sulla carta');
    this.log(p, 'risolve la carta con ' + n + ' dadi' + (o.c5 ? ', come se fossero 5.' : '.'));
    const m = o.c5 ? 5 : n; /* quanto vale la risoluzione */
    /* Con 5 dadi si scarta sempre un segnalino (un D, o un F se non ci sono più D); poi si decide della carta. */
    let tok = this.shed(p, m === 5 ? 'D' : 'F'); const had10 = this.has(p, 10), via = tok ? this.tolti : null;
    if (o.c5) this.gain(p, 'F', 2, 'abilità 7');
    if (tok) await this.offer('success', this.others(p), { tok, by: p.id, card: c.uid });
    if (this.S.over) return true;
    if (tok && this.S.opt.dono && this.has(p, 5)) tok = await this.dono(p, tok, via);
    let kept = false;
    if (p.F + p.D > 0) {
      const opts = this.abOpts(p, m).map(k => ({ id: 'ab' + k, ab: k })), extra = n === 5 && had10;
      const posto = p.hand.length < this.handMax(p), insieme = posto && this.S.opt.carta > 0 && m >= this.S.opt.carta;
      /* Con abilità e carta insieme rinunciare a sbloccare non ha senso: si sceglie solo quale abilità. */
      if (!(opts.length && this.S.opt.carta > 0 && m >= this.S.opt.carta)) { if (posto) opts.unshift({ id: 'keep' }); opts.push({ id: 'drop' }); }
      const u = opts.length === 1 && opts[0].id === 'drop' ? 'drop' : await this.ask(p, { kind: 'use', n: m, card: c.n, options: opts, tok, extra, insieme });
      let tieni = u === 'keep';
      if (u && u.startsWith('ab')) {
        this.unlock(p, +u.slice(2), tok);
        /* Carta 7: una seconda abilità, collegata a quelle che ora ha. */
        if (p.st.fast > 0) {
          const altre = this.abOpts(p, m).map(k => ({ id: 'ab' + k, ab: k }));
          if (altre.length) { p.st.fast--; const z = await this.ask(p, { kind: 'use', n: m, card: c.n, options: altre, doppia: true }); if (z && z.startsWith('ab')) this.unlock(p, +z.slice(2), this.S.supply > 0 ? 'F' : null); } /* il segnalino viene dalla riserva */
        }
        /* L'abilità e la carta insieme; con 5 dadi e l'abilità 10 scartarla può valere di più, e allora si chiede. */
        if (insieme && p.hand.length < this.handMax(p)) tieni = !extra || await this.ask(p, { kind: 'pick', must: true, tag: 'anche', title: 'Tieni anche la carta?', options: [{ id: 'si', label: 'La conservo in mano: ' + CARDS[c.n].short, n: c.n }, { id: 'no', label: 'La scarto e tolgo un altro segnalino' }] }) === 'si';
      }
      if (tieni) { kept = true; await this.conserva(p, c.n); }
    }
    if (!kept) {
      this.S.discard.push(c.n);
      if (n === 5 && had10 && p.F + p.D > 0) {
        const t = p.F && p.D ? await this.ask(p, { kind: 'pick', must: true, tag: 'token', title: 'Quale altro segnalino togli?', options: [{ id: 'D', label: 'Un D (capitale)' }, { id: 'F', label: 'Un F (veniale)' }] }) : p.D ? 'D' : 'F';
        this.shed(p, t || 'D', 'Keter');
      }
    }
    const at = this.S.market.indexOf(c);
    this.clearCard(c); if (at >= 0) this.addCard(at);
    this.checkWin();
    await this.beat('solved', 1300);
    return true;
  }
  async conserva(p, n) {
    const k = { ladro: null, by: p.id, card: n };
    await this.offer('oppkeep', this.others(p), k);
    let got = n;
    if (k.ladro != null) { got = this.draw(); this.give(this.pl(k.ladro), n); this.log(this.pl(k.ladro), 'prende la carta risolta da ' + p.name + '.'); }
    if (got == null) return;
    this.give(p, got);
    this.log(p, k.ladro != null ? 'prende la prima carta del mazzo.' : 'mette da parte la carta.');
  }
  /* Regola opzionale dell'abilità 5: uno solo dei segnalini scartati passa a un avversario. */
  async dono(p, tok, via) {
    if (!via.F) return tok; /* si può dare solo un F */
    /* Non a chi ha già finito: altrimenti nell'ultimo giro sarebbe favorito chi gioca per ultimo. */
    const v = this.others(p).filter(q => q.F + q.D > 0); if (!v.length) return tok;
    const o = v.map(q => ({ id: 'F' + q.id, label: '1 F a ' + q.name, pl: q.id }));
    const x = await this.ask(p, { kind: 'pick', must: true, tag: 'dono', title: 'Dai a un avversario il F che hai scartato?', options: [...o, { id: 'no', label: 'No, a nessuno' }] });
    if (!x || x === 'no') return tok;
    const t = x[0], q = this.pl(+x.slice(1)); this.log(p, 'assegna un segnalino scartato a ' + q.name + '.'); this.gain(q, t, 1, 'da ' + p.name);
    return t === tok && via[t] < 2 ? null : tok;
  }

  /* ---------- turno ---------- */
  async turn(ripresa) {
    const S = this.S, p = this.cur;
    if (!ripresa) {
      S.mid = false; if (this.ui.save) this.ui.save(S);
      S.turnNo++; p.turns++; S.phase = 'P'; S.rolled = []; S.done = false; S.again = false; S.mid = true;
      S.players.forEach(q => { q.plays = 0; q.max = 1; });
      if (S.sigillo && S.sigillo.by === p.id) S.sigillo = null;
      p.t = { rr: p.st.corto ? 0 : 3, gratis: 1, libero: !!p.st.libero, mod: false, hold: null, pref: [], block: S.opt.facile ? 99 : 0, noF: false }; p.st.libero = 0; if (p.st.corto) p.st.corto--; p.t.max = p.t.rr;
      this.log(p, 'inizia il turno.');
      await this.beat('turn', 700);
      for (const q of this.others(p)) if (q.ai && !S.over) { const uid = await this.ask(q, { kind: 'free' }); if (uid != null) await this.play(q, uid, 'O', {}); }
    }
    if (S.phase === 'P' && !S.again) { await this.scelta(p); if (S.over) return; await this.lancio(p); }
    if (S.phase === 'P' && S.again) await this.replace(p);
    if (S.phase === 'R') await this.lanci(p);
    if (S.over) return;

    /* 3. risoluzione e fine turno */
    S.phase = 'S';
    for (;;) {
      if (S.over) return;
      const opts = S.done || p.t.fermo ? [] : this.solveOpts(p);
      const a = await this.ask(p, { kind: 'act', phase: 'S', opts, done: S.done });
      if (await this.common(p, a, 'S')) { if (p.t.bis) { await this.ancora(p); if (S.over) return; } continue; }
      if (a.a === 'solve') { const o = opts.find(x => x.n === a.n && !x.joker === !a.joker && !x.c5 === !a.c5); if (o) S.done = await this.solve(p, this.card(p.pos), o.n, { joker: o.joker, c5: o.c5 }); continue; }
      if (a.a === 'end') break;
    }
    await this.endTurn(p);
  }
  /* Carta 20: si riparte dalla scelta di una carta, con tutti i dadi e i rilanci. */
  async ancora(p) {
    const S = this.S; Object.assign(p.t, { bis: false, rr: p.t.max == null ? 3 : p.t.max, gratis: 1, hold: null, pref: [] });
    S.done = false; S.rolled = []; S.phase = 'P'; await this.scelta(p); if (S.over) return;
    await this.lancio(p); if (S.phase === 'R') await this.lanci(p); S.phase = 'S';
  }
  /* 1. scegliere la carta */
  async scelta(p) {
    const S = this.S;
    while (!S.over && S.market.length) {
      const a = await this.ask(p, { kind: 'act', phase: 'P' });
      if (await this.common(p, a, 'P')) { if (p.t.fermo) return; continue; }
      if (a.a === 'dump' && p.hand.length) { S.discard.push(...p.hand.map(h => h.n)); p.hand = []; this.log(p, 'scarta tutta la mano.'); this.gain(p, 'D', 1, 'mano scartata'); await this.beat('state', 300); continue; }
      if (a.a === 'place' && this.card(a.card) && this.canPlace(p, this.card(a.card))) { this.place(p, this.card(a.card)); break; }
    }
    if (!S.over) await this.beat('place', p.ai ? 800 : 0);
  }
  /* 2. lanci */
  async lancio(p) {
    const S = this.S, pool = this.reserve(p); S.phase = 'S';
    if (!pool.length || p.t.fermo) return;
    S.phase = 'R'; this.caso(); pool.forEach(d => d.v = this.d6()); S.rolled = pool.map(d => d.b);
    S.fx = { roll: [...S.rolled] };
    this.log(p, 'lancia ' + pool.map(d => d.v).join(', ') + '.');
    await this.beat('roll', 1000);
  }
  async lanci(p) {
    const S = this.S;
    for (;;) {
      if (S.over) return;
      if (!this.card(p.pos)) break;
      const a = await this.ask(p, { kind: 'act', phase: 'R' });
      S.fx = null;
      if (await this.common(p, a, 'R')) {
        /* Giocare una carta non chiude il turno: se la pedina ha perso il posto, ne sceglie un altro e tiene i dadi lanciati. */
        if (a && a.a === 'play' && !this.card(p.pos)) await this.replace(p);
        continue;
      }
      if (a.a === 'reroll') {
        const ds = this.rolled(p).filter(d => a.dice.includes(d.b) && this.rilanciabile(p, d)).slice(0, this.insieme(p));
        if (!ds.length || p.t.rr < 1) continue;
        p.t.rr--;
        const ctx = { by: p.id, dice: ds.map(d => d.b), cancel: false };
        await this.offer('reroll', this.others(p), ctx);
        if (!ctx.cancel) {
          const costa = this.costoRilancio(p); if (p.t.gratis > 0) p.t.gratis--;
          this.reroll(p, ds); if (costa) this.gain(p, 'F', 1, 'rilancio in più');
          await this.beat('roll', 850);
        }
        continue;
      }
      if (a.a === 'mod' && this.canMod(p)) {
        const d = this.rolled(p).find(x => x.b === a.die), v = d && d.v + a.d;
        if (!d || this.blocked(d) || v < 1 || v > 6 || v === d.b || Math.abs(a.d) !== 1) continue;
        p.t.mod = true; this.log(p, 'porta un dado da ' + d.v + ' a ' + v + '.'); d.v = v;
        if (!this.has(p, 9)) this.gain(p, 'F', 1, '±1 a un dado');
        await this.beat('state', 500); continue;
      }
      if (a.a === 'hold') { p.t.hold = p.t.hold === a.die ? null : a.die; await this.beat('state', 0); continue; }
      if (a.a === 'prefer') { const z = this.rival(p, a.die); if (z != null) p.t.pref = [...(p.t.pref || []).filter(b => b !== z && b !== a.die), a.die]; await this.beat('state', 0); continue; }
      if (a.a === 'done') break;
    }
    if (this.card(p.pos)) await this.offer('assign', this.others(p), { by: p.id });
    if (S.over) return;
    const bp = this.blockPenalty(p), k = this.rolled(p).filter(d => this.blocked(d)).length;
    if (bp) this.gain(p, bp, 1, k === 1 ? '1 dado bloccato' : k + ' dadi bloccati');
    if (p.t.hold && this.wouldFit(p, p.t.hold)) this.gain(p, 'F', 3, 'dado trattenuto'); else p.t.hold = null;
    const pl = this.plan(p), c = this.card(p.pos);
    if (c) pl.forEach(x => { c.slots[x.slot] = { p: p.id, b: x.b, v: CARDS[c.n].v[x.slot] }; p.dice.find(d => d.b === x.b).loc = 'card'; });
    if (c) this.log(p, pl.length ? 'ripone ' + pl.length + (pl.length === 1 ? ' dado' : ' dadi') + ' sulla carta.' : 'non ripone dadi.');
    S.phase = 'S';
    await this.beat('assign', 900);
  }
  place(p, c) {
    const same = c.slots.some(s => s && s.p === p.id);
    for (const d of this.onCard(p)) if (!c.slots.some(s => s && s.p === p.id && s.b === d.b)) this.dieHome(p, d.b);
    this.move(p, c.uid); this.log(p, same ? 'resta sulla sua carta.' : 'si posiziona su una carta.');
  }
  async replace(p) {
    const S = this.S;
    while (!S.over && S.market.length && !this.card(p.pos)) {
      S.phase = 'P'; S.again = true;
      const a = await this.ask(p, { kind: 'act', phase: 'P', again: true });
      if (await this.common(p, a, 'P')) continue;
      if (a.a === 'place' && this.card(a.card) && this.canPlace(p, this.card(a.card))) this.place(p, this.card(a.card));
    }
    S.phase = 'R'; S.again = false; if (!S.over) await this.beat('place', p.ai ? 800 : 0);
  }
  /* Riprende una partita salvata, anche di versioni precedenti e anche a metà turno. */
  load(S) {
    this.S = S; const ok = n => !!CARDS[n];
    S.opt = Object.assign({}, BASE, PRIMA, { facile: !!S.easy }, S.opt && S.opt.dadi ? { quota: 0 } : {}, S.opt && S.opt.rilanci ? { paga: 1 } : {}, S.opt && S.opt.due != null ? { attesa: S.opt.due } : {}, S.opt && S.opt.premio ? { carta: 5 } : {}, S.opt || {}); delete S.opt.vietate; delete S.opt.premio; delete S.opt.due; delete S.opt.dadi; delete S.opt.rilanci; delete S.easy;
    S.deck = S.deck.filter(ok); S.discard = S.discard.filter(ok); S.mods = S.mods || []; S.fx = null;
    /* Prima della versione 3 la fila superiore era la 6 e il dado in più la 5. */
    if ((S.v || 0) < 3) { S.v = 3; const gira = k => k === 5 ? 6 : k === 6 ? 5 : k; S.players.forEach(p => { for (const c of ['ab', 'stock']) { const o = p[c] || {}, n = {}; for (const k in o) n[gira(+k)] = o[k]; p[c] = n; } p.tmp = (p.tmp || []).map(gira); }); }
    /* Dalla versione 4 dodici carte hanno un'altra sequenza: se sono sul tavolo, i dadi riposti tornano ai proprietari. */
    if (S.v < 4) { S.v = 4; for (const c of S.market) if ([3, 4, 8, 14, 28, 29, 30, 33, 40, 44, 46, 47].includes(c.n)) c.slots.forEach(s => s && this.dieHome(this.pl(s.p), s.b)); }
    /* Sequenze nuove: tornano a casa i dadi che non corrispondono più. */
    if (S.v < 8) { S.v = 8; for (const c of S.market) c.slots.forEach((s, i) => { if (s && s.v !== CARDS[c.n].v[i]) this.dieHome(this.pl(s.p), s.b); }); }
    S.players.forEach(p => { p.hand = p.hand.filter(h => ok(h.n)); if (p.out && S.sigillo && S.sigillo.by === p.id) S.sigillo = null; p.posT = p.posT || 0; p.rem = !!p.rem; p.st.corto = p.st.corto || 0; if (p.st.dToF) p.st.dToF = 0; });
    for (const c of S.market.filter(c => !ok(c.n))) { this.clearCard(c); this.addCard(S.market.indexOf(c)); }
    this.ripresa = !!S.mid && !S.over; return this;
  }
  canMod(p) { return this.has(p, 1) && !p.t.mod; }
  reroll(p, ds) {
    this.caso(); const was = ds.map(d => d.v); ds.forEach(d => d.v = this.d6());
    this.S.fx = { roll: ds.map(d => d.b) };
    this.log(p, 'rilancia ' + was.join(', ') + ': esce ' + ds.map(d => d.v + (this.blocked(d) ? ' (bloccato)' : '')).join(', ') + '.');
  }
  async common(p, a, phase) {
    if (!a) return true;
    if (a.a === 'play') { if (!await this.play(p, a.uid, phase, {}) && p.ai) (p.t.no = p.t.no || []).push(a.uid); return true; } /* il computer non riprova una carta rifiutata */
    if (a.a === 'intrude') { await this.play(this.pl(a.p), a.uid, 'O', {}); return true; }
    return false;
  }
  async endTurn(p) {
    const S = this.S;
    p.tmp.slice().forEach(k => { p.tmp = p.tmp.filter(x => x !== k); if (p.stock[k] && !p.ab[k]) { this.dieHome(p, p.stock[k]); p.dice.find(d => d.b === p.stock[k]).loc = 'stock'; } });
    const O = S.opt, k = O.cambio;
    /* Lo scambio è una scelta: chi rifiuta tiene i suoi F, finché non supera il limite. */
    if (p.F > 9 && await this.ask(p, { kind: 'pick', must: true, tag: 'scambio', title: 'Hai ' + p.F + ' F: li scambi?', options: [{ id: 'si', label: 'Sì: ' + k + ' F diventano 1 D e la pedina torna sulla plancia' }, { id: 'no', label: 'No, li tengo' + (O.limF && p.F > O.limF ? ' (oltre ' + O.limF + ' F sei fuori)' : '') }] }) === 'si') {
      p.F -= k; S.supply += k; p.pos = null; this.log(p, 'scambia ' + k + ' F con un D e riporta la pedina sulla plancia.'); this.tick(p, -k, 0); this.gain(p, 'D', 1);
    }
    const troppiF = O.limF && p.F > O.limF, troppiD = O.limD && p.D > O.limD;
    if (troppiF || troppiD) {
      p.out = true; p.pos = null; p.dice.forEach(d => { if (d.loc === 'card') this.dieHome(p, d.b); });
      S.discard.push(...p.hand.map(h => h.n)); p.hand = [];
      if (S.sigillo && S.sigillo.by === p.id) S.sigillo = null; /* chi è fuori non tiene più chiusa la sua carta */
      this.log(p, 'ha più di ' + (troppiD ? O.limD + ' D' : O.limF + ' F') + ': è fuori dal gioco.');
      this.trim();
      const left = this.alive(); if (left.length === 1) S.over = { win: left[0].id, why: 'Tutti gli altri sono stati travolti dai peccati.' };
      await this.beat('out', 1200);
    }
    for (const m of [...S.mods]) if (m.owner === p.id && --m.left <= 0) { S.mods.splice(S.mods.indexOf(m), 1); if (m.delta > 0) this.trim(); else this.addCard(); }
    S.mods = S.mods.filter(m => !this.pl(m.owner).out);
    this.checkWin(!this.alive().some(q => q.id > p.id)); S.fx = null; S.mid = false;
    await this.beat('end', 250);
  }
  /* Vittoria e spareggi: meno abilità, poi meno carte in mano; se sono pari anche quelle, si vince insieme. */
  checkWin(fineGiro) {
    const S = this.S; if (S.over) return;
    const z = this.alive().filter(p => p.F + p.D <= 0);
    /* Regola del giro: chi finisce i segnalini aspetta che tutti abbiano giocato lo stesso numero di turni. */
    if (S.opt.giro && !fineGiro) {
      const dopo = this.alive().some(q => q.id > S.cur);
      if (dopo || z.length !== 1 || z[0].id !== S.cur) {
        const chi = z.length && dopo ? z[0].id : z.length ? S.ultimo : null;
        if (chi != null && S.ultimo == null) this.log(z[0], 'ha finito i segnalini: si completa il giro.');
        if (chi == null && S.ultimo != null) this.log(null, 'Nessuno è più senza segnalini: la partita continua.');
        S.ultimo = chi == null ? null : z.some(q => q.id === S.ultimo) ? S.ultimo : chi; return;
      }
    }
    if (!z.length) { S.ultimo = null; return; }
    const conf = (a, b) => Object.keys(a.ab).length - Object.keys(b.ab).length || a.hand.length - b.hand.length; z.sort(conf);
    const w = z.filter(p => !conf(p, z[0])), ab = z.filter(p => Object.keys(p.ab).length === Object.keys(z[0].ab).length).length;
    this.S.over = { win: w[0].id, why: w.length > 1 ? 'Alla pari in tutto: la vittoria è condivisa.' : z.length === 1 ? 'Si è liberato di tutti i segnalini.' : ab === 1 ? 'A zero in più di uno: vince chi ha meno abilità.' : 'A zero in più di uno, con le stesse abilità: vince chi ha meno carte in mano.' };
    if (w.length > 1) this.S.over.pari = w.map(p => p.id);
    w.forEach(p => this.log(p, w.length > 1 ? 'vince la partita, alla pari!' : 'vince la partita!'));
  }
  async run() {
    while (!this.S.over && !this.dead) {
      if (!this.ripresa && this.ui.ferma && this.ui.ferma(this.cur)) return;
      const rip = this.ripresa; this.ripresa = false;
      await this.turn(rip);
      if (this.S.over) break;
      do this.S.cur = (this.S.cur + 1) % this.S.players.length; while (this.cur.out);
    }
    if (this.ui.save) this.ui.save(null);
    await this.ui.show('over', 0);
  }
}

/* ---------- gli effetti delle carte ---------- */
const pOpt = q => ({ id: q.id, label: q.name, pl: q.id });
const dadiMiei = (g, p) => { const c = g.card(p.pos); return c ? c.slots.filter(s => s && s.p === p.id).length : 0; };
/* Dadi di p su una carta precisa; avversari con meno segnalini di p. */
const suoi = (g, p, uid) => { const c = g.card(uid); return c ? c.slots.filter(s => s && s.p === p.id).length : 0; };
const avanti = (g, p) => g.others(p).filter(q => q.F + q.D < p.F + p.D).length;
const oppPick = (tag, title, f) => async (g, p) => { const t = await g.choose(p, tag, title, g.others(p).filter(q => !f || f(q, p)).map(pOpt)); return t == null ? null : { t }; };
/* Un D può andare solo a chi ne ha quanti chi lo manda, o meno. Nello scambio con un F, solo a chi ne ha meno. */
const riceve = (da, a) => a.D <= da.D, meno = (da, a) => a.D < da.D;
const cardOpt = (g, c) => ({ id: c.uid, label: 'Carta ' + CARDS[c.n].v.join('-'), market: c.uid });
const oppDice = (g, p, uid) => g.S.market.filter(c => !uid || c.uid === uid).flatMap(c => c.slots.filter(s => s && s.p !== p.id).map(s => ({ id: s.p + ':' + s.b, label: 'Dado di ' + g.pl(s.p).name + ' sul ' + s.v, die: { p: s.p, v: s.v, b: s.b }, card: c.uid })));
const oppPawns = (g, p) => g.others(p).filter(q => q.pos != null);
const killDie = (g, id) => { const [a, b] = id.split(':').map(Number); g.dieHome(g.pl(a), b); };
const movePawn = {
  ok: (g, p, c) => (c.by != null ? oppPawns(g, p).some(q => q.id === c.by) : oppPawns(g, p).length) && g.S.market.length > 1,
  pick: async (g, p, c) => {
    const t = c.by != null ? c.by : await g.choose(p, 'pawn', 'Quale pedina sposti?', oppPawns(g, p).map(pOpt)); if (t == null) return null;
    const to = await g.choose(p, 'dest', 'Su quale carta la sposti?', g.S.market.filter(m => m.uid !== g.pl(t).pos && !g.chiusa(g.pl(t), m)).map(m => cardOpt(g, m)));
    return to == null ? null : { t, to };
  },
  do: (g, p, x) => { g.move(g.pl(x.t), x.to); g.log(p, 'sposta la pedina di ' + g.pl(x.t).name + '.'); }
};
/* Carte che colpiscono un avversario preciso, o tutti: si possono rimandare con la 52. */
const RITORNA = [3, 4, 5, 6, 8, 13, 18, 21, 24, 25, 28, 44, 45, 46, 49];
const roller = g => g.cur;
const libera = (g, m) => !g.pawnsOn(m).length && !m.slots.some(Boolean);
const postiPer = (g, p, da) => g.S.market.filter(c => da ? c.uid !== da : true).flatMap(c => g.rows(p).filter(i => !c.slots[i]).map(i => ({ id: c.uid + '/' + i, label: 'Sul ' + CARDS[c.n].v[i] + ' della carta ' + CARDS[c.n].v.join('-'), market: c.uid })));
/* Quanti dei tre step della plancia ha raggiunto. */
const gradi = p => [[1, 4], [5, 7], [8, 10]].filter(([a, b]) => Object.keys(p.ab).some(k => +k >= a && +k <= b)).length;
const dieOpts = (g, q, f) => g.rolled(q).filter(f || (() => true)).map(d => ({ id: d.b, label: 'Dado ' + d.v + (g.blocked(d) ? ' (bloccato)' : ''), die: { p: q.id, v: d.v, b: d.b } }));
const setFace = cost => ({
  ok: (g, p, c) => g.rolled(roller(g)).length && g.cur === p,
  pick: async (g, p) => {
    const q = roller(g), b = await g.choose(p, 'facedie', 'Quale dado?', dieOpts(g, q)); if (b == null) return null;
    const v = await g.choose(p, 'face', 'Quale faccia?', [1, 2, 3, 4, 5, 6].map(v => ({ id: v, label: v + (v === b ? ' (bloccata)' : ''), die: { p: q.id, v, b } })));
    return v == null ? null : { b, v };
  },
  do: (g, p, x) => { const d = roller(g).dice.find(k => k.b === x.b); d.v = x.v; g.log(p, 'mette un dado sul ' + x.v + '.'); g.gain(p, cost, 1, 'costo della carta'); }
});
const swapFD = (g, a, b) => { a.D--; a.F++; b.F--; b.D++; g.tick(a, 1, -1); g.tick(b, -1, 1); };

const FX = {
  1: { do: (g, p) => { p.st.noF += 2; } },
  2: { do: (g, p) => { p.st.noD++; } },
  3: { pick: oppPick('hit3', 'Chi prende 1 F per ogni carta che ha in mano?'), do: (g, p, x) => g.gain(g.pl(x.t), 'F', Math.max(1, Math.min(3, g.pl(x.t).hand.length)), 'carta di ' + p.name) },
  4: { pick: oppPick('hit', 'Chi prende 2 F?'), do: (g, p, x) => g.gain(g.pl(x.t), 'F', 2, 'carta di ' + p.name) },
  5: { ok: (g, p) => p.D > 0 && g.others(p).some(q => q.F > 0 && meno(p, q)), pick: oppPick('hit', 'Con chi scambi il tuo D?', (q, p) => q.F > 0 && meno(p, q)),
       do: (g, p, x) => { swapFD(g, p, g.pl(x.t)); g.log(p, 'dà un D a ' + g.pl(x.t).name + ' e prende un F.'); } },
  6: { ok: g => g.alive().some(a => a.D > 0 && g.alive().some(b => b !== a && b.F > 0 && meno(a, b))),
       pick: async (g, p) => {
         const a = await g.choose(p, 'giveD', 'Chi cede un D?', g.alive().filter(q => q.D > 0 && g.alive().some(b => b !== q && b.F > 0 && meno(q, b))).map(pOpt)); if (a == null) return null;
         const b = await g.choose(p, 'hit', 'Chi lo riceve, cedendo un F?', g.alive().filter(q => q.id !== a && q.F > 0 && meno(g.pl(a), q)).map(pOpt)); return b == null ? null : { a, b };
       },
       do: (g, p, x) => { swapFD(g, g.pl(x.a), g.pl(x.b)); g.log(p, 'fa passare un D da ' + g.pl(x.a).name + ' a ' + g.pl(x.b).name + ', in cambio di un F.'); } },
  7: { do: (g, p) => { p.st.fast++; } },
  8: movePawn,
  9: { ok: (g, p) => g.onCard(p).length && postiPer(g, p).length,
       pick: async (g, p) => {
         const d = await g.choose(p, 'mio', 'Quale tuo dado sposti?', g.S.market.flatMap(c => c.slots.filter(s => s && s.p === p.id).map(s => ({ id: s.b, label: 'Il tuo dado sul ' + s.v, die: { p: p.id, v: s.v, b: 0 }, card: c.uid })))); if (d == null) return null;
         const da = g.S.market.find(c => c.slots.some(s => s && s.p === p.id && s.b === d)), t = await g.choose(p, 'posto', 'Dove lo metti?', postiPer(g, p, da.uid)); if (t == null) return null;
         /* Il secondo dado, se c'è, va sulla stessa carta. */
         const m = [[d, t]], a = da.slots.find(s => s && s.p === p.id && s.b !== d), r = postiPer(g, p, da.uid).filter(k => k.market === +String(t).split('/')[0] && k.id !== t);
         if (a && r.length) { const w = await g.ask(p, { kind: 'pick', must: true, tag: 'posto2', title: 'Sposti anche un secondo dado?', options: [...r, { id: 'no', label: 'No, basta uno' }] }); if (w && w !== 'no') m.push([a.b, w]); }
         return { m };
       },
       do: (g, p, x) => { for (const [b, t] of x.m) { const [u, i] = String(t).split('/').map(Number), c = g.card(u); if (!c || c.slots[i]) continue; g.dieHome(p, b); const v = CARDS[c.n].v[i], d = p.dice.find(k => k.b === b); d.v = v; d.loc = 'card'; c.slots[i] = { p: p.id, b, v }; g.log(p, "sposta un suo dado su un'altra carta, sul " + v + '.'); } } },
  10: { ok: (g, p, c) => c.dadi > 0 && (c.F > 0 || p.F > 0), do: (g, p, x, c) => { c.F = 0; if (p.F > 0) g.shed(p, 'F', 'dadi avversari'); } },
  11: { do: (g, p) => { p.t.rr += 2; p.t.gratis = (p.t.gratis || 0) + 2; g.log(p, 'ha altri due rilanci gratis.'); } },
  12: { ok: (g, p, c) => c.D > 0, do: (g, p, x, c) => { c.D = 0; } },
  13: { ok: (g, p, c) => c.by != null ? g.pl(c.by).pos != null : g.alive().some(q => q.pos != null),
        pick: async (g, p, c) => {
          const t = c.by != null ? c.by : await g.choose(p, 'pawn', 'Quale pedina?', g.alive().filter(q => q.pos != null).map(pOpt)); if (t == null) return null;
          const to = await g.choose(p, 'dest', 'Dove la metti?', [{ id: 'home', label: 'Sulla plancia del proprietario' }, ...g.S.market.filter(m => m.uid !== g.pl(t).pos && !g.chiusa(g.pl(t), m)).map(m => cardOpt(g, m))]);
          return to == null ? null : { t, to };
        },
        do: (g, p, x) => { g.move(g.pl(x.t), x.to === 'home' ? null : x.to); g.log(p, (x.to === 'home' ? 'rimanda sulla plancia' : 'sposta') + ' la pedina di ' + g.pl(x.t).name + '.'); } },
  14: { ok: (g, p, c) => g.S.market.some(m => (!c.card || m.uid === c.card) && (g.pawnsOn(m, p).length || g.diceOn(m, p).length)),
        pick: async (g, p, c) => { const to = c.card || await g.choose(p, 'clear', 'Quale carta sgomberi?', g.S.market.filter(m => g.pawnsOn(m, p).length || g.diceOn(m, p).length).map(m => cardOpt(g, m))); return to == null ? null : { to }; },
        do: (g, p, x) => { const c = g.card(x.to); if (!c) return; oppDice(g, p, x.to).forEach(o => killDie(g, o.id)); g.pawnsOn(c, p).forEach(q => { q.pos = null; }); g.log(p, 'sgombera una carta da dadi e pedine avversari.'); } },
  15: { ok: (g, p) => g.rolled(p).length > 0,
        pick: async (g, p) => {
          const o = g.rolled(p).map(d => ({ id: d.b, label: 'Dado ' + d.v + (g.blocked(d) ? ' (bloccato)' : '') + ': diventa ' + (7 - d.v) + (7 - d.v === d.b ? ', bloccato' : ''), die: { p: p.id, v: d.v, b: d.b } }));
          const a = await g.choose(p, 'gira', 'Quale dado giri sulla faccia opposta?', o); if (a == null) return null;
          const r = o.filter(k => k.id !== a), b = r.length ? await g.ask(p, { kind: 'pick', must: true, tag: 'gira2', title: 'Giri anche un secondo dado?', options: [...r, { id: 'no', label: 'No, basta uno' }], primo: a }) : 'no';
          return { d: b == null || b === 'no' ? [a] : [a, b] };
        },
        do: (g, p, x) => { const ds = g.rolled(p).filter(d => x.d.includes(d.b)); ds.forEach(d => { d.v = 7 - d.v; }); g.log(p, ds.length > 1 ? 'gira due dadi sulla faccia opposta.' : 'gira un dado sulla faccia opposta.'); } },
  16: { ok: (g, p, c) => oppDice(g, p, c.card).length,
        pick: async (g, p, c) => {
          const all = oppDice(g, p, c.card), a = await g.choose(p, 'kill', 'Primo dado da rimuovere', all); if (a == null) return null;
          const from = all.find(o => o.id === a).card, b = await g.choose(p, 'kill', 'Secondo dado, dalla stessa carta', all.filter(o => o.card === from && o.id !== a));
          return { d: b == null ? [a] : [a, b] };
        },
        do: (g, p, x) => { x.d.forEach(d => killDie(g, d)); g.log(p, x.d.length > 1 ? 'rimuove due dadi avversari.' : 'rimuove un dado avversario.'); } },
  17: { ok: (g, p, c) => p.F > 0 && suoi(g, p, c.card) > 0, do: (g, p, x, c) => { for (let k = suoi(g, p, c.card); k-- && p.F > 0;) g.shed(p, 'F', 'suo dado sfruttato'); } },
  18: { ok: (g, p) => p.F > 0, pick: async (g, p) => { const m = Math.min(...g.others(p).map(q => q.F + q.D)); const t = await g.choose(p, 'hit', 'A chi dai 1 F?', g.others(p).filter(q => q.F + q.D === m).map(pOpt)); return t == null ? null : { t }; },
        do: (g, p, x) => { p.F--; g.S.supply++; g.tick(p, -1, 0); g.log(p, 'dà 1 F a ' + g.pl(x.t).name + '.'); g.gain(g.pl(x.t), 'F', 1, 'da ' + p.name); } },
  19: { ok: (g, p) => p.F > 0 && gradi(p) > 0, do: (g, p) => { for (let k = gradi(p); k-- && p.F > 0;) g.shed(p, 'F', 'ascesa'); } },
  20: { ok: (g, p) => g.S.done && !p.t.bis && p.F + p.D > 0, do: (g, p) => { p.t.bis = true; g.log(p, 'riparte con un\'altra carta.'); } },
  21: { ok: (g, p) => p.D > 0 && p.hand.length > 1 && g.others(p).some(q => riceve(p, q)),
        pick: async (g, p) => {
          const t = await g.choose(p, 'hit', 'A chi dai 1 D e una carta?', g.others(p).filter(q => riceve(p, q)).map(pOpt)); if (t == null) return null;
          const h = await g.choose(p, 'cedi', 'Quale carta della mano gli dai?', p.hand.filter(h => h.n !== 21).map(h => ({ id: h.uid, label: CARDS[h.n].short, n: h.n }))); return h == null ? null : { t, h };
        },
        do: (g, p, x) => { const q = g.pl(x.t), h = p.hand.find(k => k.uid === x.h); if (!h || p.D < 1) return; p.hand.splice(p.hand.indexOf(h), 1); g.give(q, h.n); p.D--; q.D++; g.tick(p, 0, -1); g.tick(q, 0, 1); g.log(p, 'dà 1 D e una carta a ' + q.name + '.'); } },
  22: { ok: (g, p) => g.rolled(p).some(d => g.rilanciabile(p, d)),
        pick: async (g, p) => { const d = await g.ask(p, { kind: 'multi', tag: 'reroll', title: 'Quali dadi rilanci?', fare: 'Rilancia', options: dieOpts(g, p, d => g.rilanciabile(p, d)) }); return d && d.length ? { d } : null; },
        do: (g, p, x) => { p.t.noF = true; g.reroll(p, g.rolled(p).filter(d => x.d.includes(d.b))); } },
  23: { ok: (g, p) => p.t.rr > 0 && p.t.rr === (p.t.max == null ? 3 : p.t.max) && p.F > 0, do: (g, p) => { p.t.rr = 0; g.log(p, 'rinuncia ai rilanci.'); g.shed(p, 'F', 'penitenza'); } },
  24: { ok: (g, p) => g.others(p).some(q => riceve(p, q)), pick: oppPick('hit', 'Su chi ricade?', (q, p) => riceve(p, q)), do: (g, p, x) => { g.pl(x.t).st.fToD++; g.log(p, 'segna ' + g.pl(x.t).name + ': il suo prossimo F sarà un D.'); } },
  25: { pick: oppPick('hit', 'Su chi ricade?'), do: (g, p, x) => { g.pl(x.t).st.dbl += 2; g.log(p, 'segna ' + g.pl(x.t).name + ': i suoi prossimi 2 F raddoppiano.'); } },
  26: { do: (g, p) => { p.st.twoF++; } },
  27: { ok: g => g.S.deck.length > 0,
        pick: async (g, p) => { g.caso(); const top = g.S.deck.slice(-3).reverse(), n = await g.choose(p, 'scrap', 'Quale carta prendi?', top.map(n => ({ id: n, label: CARDS[n].text, n })), true); return n == null ? null : { n }; },
        do: (g, p, x) => { const i = g.S.deck.lastIndexOf(x.n); if (i < 0) return; g.S.deck.splice(i, 1); g.give(p, x.n); g.log(p, 'sceglie una carta dalla cima del mazzo.'); } },
  28: { ok: (g, p) => g.others(p).some(q => Object.keys(q.ab).length),
        pick: async (g, p) => {
          const t = await g.choose(p, 'hit', 'La plancia di chi?', g.others(p).filter(q => Object.keys(q.ab).length).map(pOpt)); if (t == null) return null;
          const k = await g.choose(p, 'abil', 'Quale abilità disattivi?', Object.keys(g.pl(t).ab).map(k => ({ id: +k, label: k + '. ' + ABIL[k][1] + (g.pl(t).ab[k].tok ? ', prendi 1 ' + g.pl(t).ab[k].tok : '') }))); return k == null ? null : { t, k };
        },
        do: (g, p, x) => { const q = g.pl(x.t); if (!q.ab[x.k]) return; const tok = g.lock(q, x.k); g.log(p, "disattiva l'abilità " + x.k + ' di ' + q.name + '.'); if (tok) g.gain(p, tok, 1, "segnalino dell'abilità"); } },
  29: { do: (g, p, x, c) => { c.cancel = true; g.log(p, (c.dice ? 'nega il rilancio di ' : 'annulla la carta di ') + g.pl(c.by).name + '.'); } },
  30: { ok: (g, p, c) => c.n !== 30 && FX[c.n] && CARDS[c.n].when.split(' ')[0].includes('O') && (!FX[c.n].ok || FX[c.n].ok(g, p, {})),
        pick: async (g, p, c) => FX[c.n].pick ? FX[c.n].pick(g, p, {}) : {},
        do: async (g, p, x, c) => { g.log(p, 'copia «' + (CARDS[c.n].nome || CARDS[c.n].short) + '».'); const r = await FX[c.n].do(g, p, x, {}); g.ostacolo(p, c.n); return r; } },
  31: { pick: async (g, p) => {
          const free = [1,2,3,4,5,6,7].filter(k => !g.has(p, k));
          if (!free.length) { const t = await g.choose(p, 'token', 'Quale segnalino togli?', ['D', 'F'].filter(t => p[t]).map(t => ({ id: t, label: 'Un ' + t }))); return t == null ? null : { t }; }
          const k = await g.choose(p, 'borrow', 'Quale abilità usi per questo turno?', free.map(k => ({ id: k, label: k + '. ' + ABIL[k][1] }))); return k == null ? null : { k };
        },
        do: (g, p, x) => { if (x.t) return g.shed(p, x.t); p.tmp.push(x.k); g.libera(p, x.k); g.log(p, "attiva l'abilità " + x.k + ' fino a fine turno.'); } },
  32: { do: (g, p) => { p.max = Math.max(p.max, p.plays + 2); g.log(p, 'può giocare altre due carte.'); if (p.F) g.shed(p, 'F', 'carta 32'); } },
  33: { ok: (g, p, c) => g.rolled(g.pl(c.by)).length, pick: async (g, p, c) => { const b = await g.choose(p, 'spoil', 'Quale dado gli fai rilanciare?', dieOpts(g, g.pl(c.by))); return b == null ? null : { b }; },
        do: async (g, p, x, c) => { const q = g.pl(c.by); g.reroll(q, [q.dice.find(d => d.b === x.b)]); await g.beat('roll', 800); } },
  34: { ok: (g, p, c) => p[c.tok] > 0, do: (g, p, x, c) => { g.shed(p, c.tok, 'successo di ' + g.pl(c.by).name); } },
  35: { ok: (g, p) => p.t.rr > 0 && !g.sciolti(p) && g.rolled(p).some(d => g.blocked(d)), do: (g, p) => { p.t.sciolti = true; g.log(p, 'può rilanciare anche i dadi bloccati fino a fine turno.'); } },
  36: setFace('F'),
  37: { ok: (g, p) => p.F > 0 && p.hand.length > 1,
        pick: async (g, p) => { const h = await g.ask(p, { kind: 'multi', tag: 'lascia', title: 'Quali carte lasci?', fare: 'Scarta', options: p.hand.filter(h => h.n !== 37).map(h => ({ id: h.uid, label: CARDS[h.n].short, n: h.n })) }); return h && h.length ? { h } : null; },
        do: (g, p, x) => { for (const u of x.h) { const h = p.hand.find(k => k.uid === u); if (!h || p.F < 1) continue; p.hand.splice(p.hand.indexOf(h), 1); g.S.discard.push(h.n); g.shed(p, 'F', 'una carta lasciata'); } } },
  38: { do: (g, p, x, c) => { c.ladro = p.id; } },
  39: { ok: (g, p, c) => c.n !== 39, do: (g, p, x, c) => { c.taken = true; g.give(p, c.n); g.log(p, 'prende in mano la carta di ' + g.pl(c.by).name + '.'); } },
  40: { ok: (g, p, c) => p.pos !== c.card && !g.chiusa(p, g.card(c.card)), do: (g, p, x, c) => { g.move(p, c.card); g.log(p, 'salta sulla carta che sta per essere risolta.'); } },
  41: { ok: (g, p) => g.S.market.some(m => libera(g, m)),
        pick: async (g, p) => { const to = await g.choose(p, 'prendi', 'Quale carta prendi?', g.S.market.filter(m => libera(g, m)).map(m => cardOpt(g, m)), true); return to == null ? null : { to }; },
        do: (g, p, x) => { const c = g.card(x.to); if (!c || !libera(g, c)) return; g.S.market[g.S.market.indexOf(c)] = { uid: ++g.S.uid, n: 41, slots: [null, null, null, null, null] }; g.give(p, c.n); g.log(p, 'mette la sua carta sul tavolo e ne prende un\'altra.'); return 'tavolo'; } },
  42: { ok: g => g.S.discard.length, pick: async (g, p) => { const n = await g.choose(p, 'scrap', 'Quale carta prendi dagli scarti?', g.S.discard.map(n => ({ id: n, label: CARDS[n].short, n }))); return n == null ? null : { n }; },
        do: (g, p, x) => { const i = g.S.discard.indexOf(x.n); if (i >= 0) { g.S.discard.splice(i, 1); g.give(p, x.n); g.log(p, 'prende una carta dagli scarti.'); } } },
  43: { ok: (g, p) => p.F > 0 && avanti(g, p) > 0, do: (g, p) => { for (let k = avanti(g, p); k-- && p.F > 0;) g.shed(p, 'F', 'misericordia'); } },
  44: { ok: (g, p) => g.others(p).some(q => q.F > 0 && riceve(p, q)), pick: oppPick('hit', 'Di chi è il F che diventa D?', (q, p) => q.F > 0 && riceve(p, q)),
        do: (g, p, x) => { const q = g.pl(x.t); if (q.F < 1) return; q.F--; q.D++; g.S.supply++; g.tick(q, -1, 1); g.log(p, 'trasforma un F di ' + q.name + ' in un D.'); } },
  45: { pick: oppPick('hit', 'Chi prende 1 F e salta i rilanci?'), do: (g, p, x) => { const q = g.pl(x.t); g.gain(q, 'F', 1, 'carta di ' + p.name); q.st.corto++; g.log(p, 'segna ' + q.name + ': nel suo prossimo turno non avrà rilanci.'); } },
  46: { ok: (g, p) => g.others(p).some(q => q.hand.length), pick: oppPick('hit', 'A chi rubi una carta?', q => q.hand.length),
        do: (g, p, x) => { const q = g.pl(x.t); if (!q.hand.length) return; g.caso(); const [h] = q.hand.splice(Math.floor(g.r() * q.hand.length), 1); g.give(p, h.n); g.log(p, 'ruba una carta a ' + q.name + '.'); } },
  47: { ok: g => g.S.market.length, pick: async (g, p) => { const to = await g.choose(p, 'auto', 'Quale carta risolvi?', g.S.market.map(m => cardOpt(g, m))); return to == null ? null : { to }; },
        do: async (g, p, x) => { const c = g.card(x.to); if (c) await g.solve(p, c, 3, { auto: true }); } },
  48: { ok: g => g.S.market.length, pick: async (g, p) => { const to = await g.choose(p, 'cambia', 'Quale carta sostituisci?', g.S.market.map(m => cardOpt(g, m)), true); return to == null ? null : { to }; },
        do: (g, p, x) => { const c = g.card(x.to); if (!c) return; g.caso(); const at = g.S.market.indexOf(c); g.clearCard(c); g.S.discard.push(c.n); g.addCard(at); g.log(p, 'sostituisce una carta sul tavolo.'); } },
  49: { do: (g, p) => { g.others(p).forEach(q => g.gain(q, 'F', 1, 'carta di ' + p.name)); } },
  50: { ok: (g, p) => g.rolled(p).some(d => g.blocked(d)), do: (g, p) => { p.t.block = 99; } },
  51: { ok: (g, p) => p.F > 0 && dadiMiei(g, p) > 0, do: (g, p) => { for (let k = Math.min(3, dadiMiei(g, p)); k-- && p.F > 0;) g.shed(p, 'F', 'veglia'); } },
  /* L'effetto si applica a parti invertite; dove non si può, la carta è solo annullata. */
  52: { ok: (g, p, c) => (c.contro || []).includes(p.id) && RITORNA.includes(c.n),
        do: async (g, p, x, c) => {
          const q = g.pl(c.by), y = c.x; c.cancel = true; g.log(p, 'rimanda «' + (CARDS[c.n].nome || CARDS[c.n].short) + '» a ' + q.name + '.');
          if (c.n === 49) return g.gain(q, 'F', 1, 'carta 52 di ' + p.name);
          if (c.n === 5 || c.n === 6) { if (p.D > 0 && q.F > 0 && meno(p, q)) { swapFD(g, p, q); g.log(p, 'dà un D a ' + q.name + ' e prende un F.'); } return; }
          if (c.n === 21) { if (p.D > 0 && riceve(p, q)) { p.D--; q.D++; g.tick(p, 0, -1); g.tick(q, 0, 1); g.log(p, 'dà 1 D a ' + q.name + '.'); } return; }
          if ((c.n === 24 || c.n === 44) && !riceve(p, q)) return;
          if (c.n === 18 && p.F < 1) return;
          if (c.n === 28) { const k = Object.keys(q.ab); if (!k.length) return; y.k = q.ab[y.k] ? y.k : +k[k.length - 1]; }
          if (c.n === 8 || c.n === 13) { if (q.pos == null || (y.to !== 'home' && (y.to === q.pos || g.chiusa(q, g.card(y.to))))) return; }
          return FX[c.n].do(g, p, { ...y, t: q.id }, {});
        } },
  53: { ok: (g, p) => p.D > 0 && !g.S.again, do: (g, p) => { p.t.fermo = true; p.st.libero = 1; g.log(p, 'rinuncia al turno: nel prossimo i lanci non gli daranno peccati.'); g.shed(p, 'D', 'ritiro'); } },
  54: { ok: (g, p) => !!g.card(p.pos), do: (g, p) => { g.S.sigillo = { uid: p.pos, by: p.id }; g.log(p, 'sigilla la sua carta fino al prossimo turno.'); } }
};

root.Peni = { Game, CARDS, ABIL, PATHS, FX, HAND, SUPPLY, BASE, PRIMA };
})(typeof window !== 'undefined' ? window : globalThis);
