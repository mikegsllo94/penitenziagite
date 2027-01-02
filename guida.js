/* Penitenziagite! tutorial interattivo. Otto lezioni sul tavolo vero, con dadi e avversario preparati, e una sfida finale libera.
   I passi: si legge (su), si tocca un punto (clic), si sceglie fra più mosse (tra), si risponde a una domanda (quiz).
   Chi sbaglia legge perché e riprova; al secondo errore si accende la risposta. */
window.Guida = api => {
'use strict';
const { Game, CARDS, ABIL } = window.Peni, FATTE = 'penitenziagite.tutorial2';
const sh = document.getElementById('sheet'), anello = document.getElementById('anello'), fumetto = document.getElementById('fumetto');
const q = s => document.querySelector(s), tutti = s => [...document.querySelectorAll(s)];
const meta = document.createElement('section'); meta.id = 'obiettivo'; meta.hidden = true; meta.setAttribute('aria-live', 'polite'); q('#game header').after(meta);
let L = null, passi = [], i = 0, visto = -1, dadi = [], timer = 0, errori = 0, detto = null, apri = null, porta = null, sfida = null;

/* ---------- preparare il tavolo ---------- */
function scena(o) {
  const G = new Game({}); G.setup([{ name: api.nome() }, { name: 'Fra Ginepro', ai: true }], {}); const S = G.S;
  S.players.forEach(p => { p.stock = { 6: 1, 7: 2 }; p.dice.forEach(d => { d.v = d.b % 6 + 1; d.loc = d.b < 3 ? 'stock' : 'res'; }); p.t = { rr: 3, gratis: 1, mod: false, hold: null, pref: [], block: 0, noF: false }; });
  const [io, lui] = S.players; S.uid = 50; S.discard = []; S.log = [];
  S.deck = Object.keys(CARDS).map(Number); const togli = n => { S.deck.splice(S.deck.indexOf(n), 1); return n; };
  const abil = (p, l) => { for (const k of l || []) { p.ab[k] = { tok: 'F' }; if (p.stock[k]) p.dice.find(d => d.b === p.stock[k]).loc = 'res'; } };
  if (o.F != null) io.F = o.F; if (o.D != null) io.D = o.D; if (o.luiF != null) lui.F = o.luiF; if (o.luiD != null) lui.D = o.luiD;
  abil(io, o.ab); abil(lui, o.luiAb);
  io.hand = (o.mano || []).map((n, k) => ({ uid: 60 + k, n: togli(n), since: 0 })); lui.hand = (o.luiMano || []).map((n, k) => ({ uid: 70 + k, n: togli(n), since: 0 }));
  for (let k = S.deck.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [S.deck[k], S.deck[j]] = [S.deck[j], S.deck[k]]; }
  S.market = (o.carte || S.deck.slice(0, 3)).map((n, k) => ({ uid: k + 1, n: togli(n), slots: [null, null, null, null, null] })); if (!o.carte) S.uid = 80;
  const metti = (p, c, x) => x.forEach(([b, s]) => { const v = CARDS[S.market[c].n].v[s], d = p.dice.find(d => d.b === b); S.market[c].slots[s] = { p: p.id, b, v }; d.v = v; d.loc = 'card'; });
  if (o.lui) { lui.pos = o.lui.c + 1; lui.posT = 1; metti(lui, o.lui.c, o.lui.d); }
  if (o.io) { io.pos = o.io.c + 1; io.posT = 1; metti(io, o.io.c, o.io.d); }
  S.supply = 24 - io.F - lui.F - (o.ab || []).length - (o.luiAb || []).length; S.turnNo = o.turno || 0; S.cur = o.tocca || 0;
  if (o.fase) { S.mid = true; S.phase = o.fase; S.done = !!o.fatto; }
  return S;
}
const voce = t => () => tutti('#sheet .opt').filter(e => e.textContent.includes(t)).slice(0, 1);
const io = g => g.S.players[0], lui = g => g.S.players[1], F = g => g.S.players[1].F;
const nodi = l => l.map(k => `#mine [data-k="ab${k}"]`).join();
const OPZIONI = '#sheet [data-a="opt"]';

const LEZIONI = [
  { t: 'Lancia e risolvi', d: 'Scegliere quali dadi rilanciare e quando fermarsi',
    s: { carte: [39, 34] }, dadi: [5, 6, 2, 6, 3, 2, 5, 1, 5, 2, 4], passi: [
      { x: 'Questi sono i tuoi peccati: 4 veniali, lilla (F), e 3 capitali, rossi (D). Vince il primo frate che se ne libera.', su: '[data-k="pl0"]' },
      { x: 'Una carta si risolve ottenendo con i dadi i 3 valori della fila in basso. Qui servono 3, 5 e 4. Toccala.', clic: '[data-k="c1"]' },
      { x: 'Conferma: la tua pedina sale sulla carta e lanci 4 dadi.', clic: '[data-a="go"]' },
      { x: 'Tutti cominciano con questi quattro dadi. Si bloccano su 3, 4, 5 e 6, la faccia con la ✕. Qui è uscito proprio 6: il dado non vale e resta fermo.', su: '[data-k="d6"]', fase: 'R' },
      { x: 'Hai un rilancio gratis, con un dado. Ti mancano il 3 e il 4: quale dado rilanci?', tra: '#tray .die', giusto: '[data-k="d5"]', fase: 'R', no: {
        '[data-k="d3"]': 'Il 5 serve già alla carta: è cerchiato di rosso. Tienilo.',
        '[data-k="d4"]': 'Si può, ma questo dado si blocca proprio sul 4. Un altro può darti sia il 3 sia il 4.',
        '[data-k="d6"]': 'È bloccato. Per rilanciarlo ti servirebbe l’abilità 2.' } },
      { x: 'Giusto: può darti sia il 3 sia il 4. Rilancialo.', clic: '[data-a="reroll"]:not(:disabled)', fase: 'R' },
      { x: 'È uscito 3! Ora manca solo il 4 e ti resta un dado libero, quello con ✕4. Dal secondo rilancio paghi 1 veniale. Che fai?', su: '#tray .dice', fase: 'R', se: g => io(g).t.rr === 2, quiz: [
        ['Rilancio ancora', 'Quel dado, quando fa 4, si blocca: pagheresti per niente.'],
        ['Mi fermo e ripongo i 2 dadi buoni', 'Giusto. Quando paghi puoi rilanciare insieme tutti i dadi che vuoi, ma qui non serve.', 1]] },
      { x: 'Riponi i dadi sulla carta.', clic: '[data-a="done"]', fase: 'R' },
      { x: 'Il dado bloccato ti è costato 1 veniale. I dadi riposti restano lì per il prossimo turno: finisci questo.', clic: '[data-a="end"]', fase: 'S' },
      { x: 'Ginepro ha giocato e tocca di nuovo a te. Resta sulla tua carta e lancia i dadi rimasti.', clic: '[data-a="go"]', fase: 'P', se: g => g.S.turnNo === 3 },
      { x: 'Ecco il 4! Riponilo.', clic: '[data-a="done"]', fase: 'R' },
      { x: 'La fila è completa: risolvi la carta.', clic: '[data-a="solve"]', fase: 'S' },
      { x: 'Hai scartato 1 veniale. In più sblocchi un’abilità della base e prendi la carta in mano. Scegli l’abilità che preferisci.', tra: OPZIONI, foglio: true },
      { x: g => `Fatto! Hai un peccato in meno, l’abilità ${Object.keys(io(g).ab)[0]} e una carta da giocare più avanti. È così ogni volta che risolvi.`, su: '#tray', fase: 'S', se: g => Object.keys(io(g).ab).length === 1 }
    ] },
  { t: 'La plancia', d: 'Quali abilità puoi sbloccare, e in che ordine',
    s: { carte: [34, 53], ab: [3], turno: 3, fase: 'P' }, dadi: [], passi: [
      { x: 'Le abilità sono dieci e si sbloccano dal basso, a step: base (1-4), centro (5-7) e cima (8-10).', su: '#mine .tree' },
      { x: 'Hai già la 3. Tocca un’abilità che potresti sbloccare con la prossima carta.', tra: '#mine .tree g[data-a]', giusto: nodi([1, 2, 4, 5, 6]), senza: true, breve: 'Parti dalla 3 e segui le linee: quale puoi sbloccare?', no: {
        [nodi([3])]: 'Questa ce l’hai già: il segnalino sopra vuol dire che è attiva.',
        [nodi([7])]: 'La 7 non è collegata alla 3. Segui le linee che partono dalla 3.',
        [nodi([8, 9, 10])]: 'È nella cima. Prima si passa dal centro, e poi serve una carta risolta con 5 dadi.' } },
      { x: 'Giusto: un sentiero la collega alla 3. Ora trova l’abilità che apre la fila in alto delle carte. Tocca i cerchi per leggere che cosa fanno.', tra: '#mine .tree g[data-a]', giusto: nodi([5]), senza: true, leggi: true, breve: 'Quale abilità apre la fila in alto?' },
      { x: 'Trovata: è la 5, al centro. Con la fila in alto risolvi con 5 dadi e scarti i capitali. E per salire in cima, all’8 per esempio, che cosa serve?', su: nodi([5]), quiz: [
        ['Pagare 1 capitale', 'No, le abilità non si comprano: si sbloccano risolvendo carte.'],
        ['Una carta risolta con 5 dadi', 'Giusto. Basta anche con 3 dadi, se hai sia la 5 sia la 7. Per la 10 devi avere già altre 4 abilità.', 1],
        ['Avere tutta la base', 'No, basta un’abilità collegata. Quello che conta è con quanti dadi risolvi.']] }
    ] },
  { t: 'Dadi bloccati e rilanci', d: 'L’abilità 2 e i rilanci a pagamento',
    s: { carte: [34, 53], ab: [2], turno: 5, fase: 'P' }, dadi: [3, 1, 5, 1, 4, 2, 3], passi: [
      { x: 'Ora hai l’abilità 2. Tocca questa carta: servono 2, 4 e 3.', clic: '[data-k="c1"]' },
      { x: 'Lancia.', clic: '[data-a="go"]' },
      { x: 'Due dadi bloccati. Di solito 1 o 2 costano 1 veniale, da 3 in su 1 capitale. L’abilità 2 ne perdona uno. Se ti fermassi adesso, che cosa prenderesti?', su: '#tray .dice', fase: 'R', quiz: [
        ['Niente', 'Ne perdona uno solo: l’altro conta ancora.'],
        ['1 veniale', 'Giusto: ne conta uno solo.', 1],
        ['1 capitale', 'Servirebbero 3 blocchi da contare.']] },
      { x: 'Con l’abilità 2 il rilancio gratis vale anche per un dado bloccato. Quale rilanci?', tra: '#tray .die', giusto: '#tray .die.bl', fase: 'R', no: {
        '#tray .die:not(.bl)': 'Si può, ma ti resterebbero due blocchi e il veniale da prendere. Meglio liberarne uno.' } },
      { x: 'Così togli anche la penalità. Rilancialo.', clic: '[data-a="reroll"]:not(:disabled)', fase: 'R' },
      { x: 'È uscito 4 e i blocchi da contare sono zero. Mancano il 2 e il 3, e hai due 1 inutili. Pagando 1 veniale li rilanci insieme: tocca il primo.', clic: '[data-k="d4"]', fase: 'R', se: g => io(g).t.rr === 2 },
      { x: 'E ora il secondo.', clic: '[data-k="d6"]', fase: 'R' },
      { x: 'Dal secondo rilancio puoi prendere quanti dadi vuoi, sempre per 1 veniale in tutto. Rilancia.', clic: '[data-a="reroll"]:not(:disabled)', fase: 'R' },
      { x: 'Escono 2 e 3: la fila è completa! Riponi.', clic: '[data-a="done"]', fase: 'R', se: g => io(g).t.rr === 1 },
      { x: 'Risolvi: il veniale che hai pagato lo scarti subito.', clic: '[data-a="solve"]', fase: 'S' },
      { x: 'Scegli l’abilità che ti sembra più utile.', tra: OPZIONI, foglio: true },
      { x: 'Ogni rilancio è un rischio: può costare un veniale o bloccare un dado. Vale la pena quando ti manca poco.', su: '#tray', fase: 'S', se: g => Object.keys(io(g).ab).length === 2 }
    ] },
  { t: 'Cinque dadi', d: 'La fila in alto e i peccati capitali',
    s: { carte: [53, 34], ab: [3, 5, 6], turno: 7, fase: 'P' }, dadi: [3, 5, 2, 4, 5, 1], passi: [
      { x: 'Con la 5 il lucchetto è sparito: contano tutti e 5 i valori. Con la 6 hai anche un quinto dado, quello che si blocca sull’1. Tocca la carta.', clic: '[data-k="c1"]' },
      { x: 'Lancia 5 dadi.', clic: '[data-a="go"]' },
      { x: 'Servono tutti i valori da 1 a 5. Ne manca uno solo: quale dado rilanci?', tra: '#tray .die', giusto: '[data-k="d3"],[data-k="d6"]', fase: 'R', no: {
        '#tray .die': 'Questo valore serve alla carta. Cerca quello doppio: lo spazio per il 5 è uno solo.' } },
      { x: 'Giusto, dei due 5 ne basta uno. Rilancialo.', clic: '[data-a="reroll"]:not(:disabled)', fase: 'R' },
      { x: 'È uscito 1: vanno sulla carta tutti e 5 i dadi.', clic: '[data-a="done"]', fase: 'R', se: g => io(g).t.rr === 2 },
      { x: 'Puoi risolverla con 5 dadi o con 3. Che cosa ti conviene?', tra: '#tray [data-a="solve"]', giusto: '[data-a="solve"][data-n="5"]', fase: 'S', no: {
        '[data-a="solve"][data-n="3"]': 'Con 3 dadi scarti solo 1 veniale. Con 5 te ne vai con un capitale in meno.' } },
      { x: 'Un capitale in meno! Con 5 dadi puoi sbloccare anche le abilità della cima. Scegli.', tra: OPZIONI, foglio: true },
      { x: 'I capitali si tolgono quasi solo così: per questo la 5 è fra le abilità più importanti.', su: '[data-k="pl0"]', fase: 'S', se: g => Object.keys(io(g).ab).length === 4 }
    ] },
  { t: 'Le carte in mano', d: 'Quando giocarle e contro chi',
    s: { carte: [34, 53], ab: [3, 5, 6], mano: [1, 3, 4], luiMano: [11, 23, 49], turno: 9, fase: 'P' }, dadi: [], passi: [
      { x: 'Le carte con il bordo d’oro si possono giocare adesso. Tocca la prima.', clic: '#mine [data-k="h60"]' },
      { x: 'Qui leggi l’effetto e quando si può usare. Giocala.', clic: '#sheet [data-a="play"]', foglio: true },
      { x: 'L’effetto resta in attesa: i prossimi 2 veniali non li prenderai. E il turno non è finito.', su: '#mine .tags', se: g => io(g).plays === 1 },
      { x: 'Hai cambiato idea? «Annulla» torna indietro di una mossa. Toccalo.', clic: '#undo:not(:disabled)' },
      { x: 'La carta è tornata in mano. Ora mira a Ginepro, che ha 3 carte in mano: quale gli dà più peccati?', tra: '#mine .hc', giusto: '#mine [data-k="h61"]', se: g => io(g).hand.length === 3, no: {
        '#mine [data-k="h60"]': 'Questa protegge te: non gli fa niente.',
        '#mine [data-k="h62"]': 'Questa gliene dà 2. Un’altra conta le carte che ha in mano.' } },
      { x: 'Una per ogni carta, fino a 3. Giocala.', clic: '#sheet [data-a="play"]', foglio: true },
      { x: 'Tre veniali in un colpo! Hai giocato la tua carta. Quando puoi giocarne un’altra?', su: '[data-k="pl1"]', se: g => F(g) === 7, quiz: [
        ['Subito', 'Se ne gioca una per turno. Fanno eccezione la 8 e la 32.'],
        ['Dal prossimo turno, anche se è di Ginepro', 'Giusto: una per ogni turno, tuo o di un altro. Le mosse che toccano un avversario però non si annullano.', 1],
        ['Solo quando tocca di nuovo a me', 'Anche prima: molte carte si giocano nel turno degli altri.']] }
    ] },
  { t: 'Una carta in due', d: 'Quanto costa risolvere dove c’è un avversario',
    s: { carte: [34, 53], ab: [3, 6], F: 3, D: 2, lui: { c: 0, d: [[3, 2], [5, 3]] }, turno: 11, fase: 'P' }, dadi: [3, 1, 6, 2, 1], passi: [
      { x: 'Ginepro è su questa carta con 2 dadi. Valgono anche per te: ti basta un 3. Ma se la risolvi tu, che cosa prendi?', su: '[data-k="c1"]', quiz: [
        ['2 veniali, uno per dado', 'I dadi avversari costano 1 veniale in tutto. E c’è anche la pedina.'],
        ['1 veniale e 1 capitale', 'Giusto: 1 veniale in tutto per i dadi, 1 capitale per ogni pedina.', 1],
        ['Niente', 'Approfittare del lavoro degli altri ha un prezzo.']] },
      { x: 'Questa volta accettiamo. Tocca la carta.', clic: '[data-k="c1"]' },
      { x: 'Sotto alla carta c’è sempre scritto quanto ti costerebbe. Lancia.', clic: '[data-a="go"]' },
      { x: 'Il 3 è uscito: riponilo.', clic: '[data-a="done"]', fase: 'R' },
      { x: 'Risolvi, e guarda i tuoi peccati.', clic: '[data-a="solve"]', fase: 'S' },
      { x: 'In cambio hai un’abilità e la carta. Scegli.', tra: OPZIONI, foglio: true },
      { x: 'Hai scartato 1 veniale, ma ne hai ripreso 1 per i dadi e 1 capitale per la pedina. Conviene se l’abilità o la carta ti servono davvero.', su: '[data-k="pl0"]', fase: 'S', se: g => Object.keys(io(g).ab).length === 3 }
    ] },
  { t: 'Ostacolare', d: 'Fermare un avversario nel suo turno, e quanto costa',
    s: { carte: [34, 53], ab: [3], mano: [14], lui: { c: 0, d: [[3, 2], [5, 3], [4, 4]] }, tocca: 1, turno: 12, fase: 'S' }, dadi: [], passi: [
      { x: 'Tocca a Ginepro. Ha completato la fila e sta per risolvere la carta.', su: '[data-k="c1"]', libero: true },
      { x: 'Tu hai la 14, che toglie da una carta tutti i dadi e le pedine avversari. Puoi giocarla anche adesso, proprio mentre risolve.', su: '#mine .hand', libero: true, apre: true },
      { x: 'Decidi tu. Nel turno di un altro le carte 8, 13, 14 e 16 ti costano 1 capitale.', tra: '#sheet [data-a="ans"]', foglio: true },
      { x: g => io(g).D > 3 ? 'Fermato! I suoi dadi tornano a casa e non risolve più. Tu però hai preso 1 capitale.' : 'L’hai lasciato fare: ha un veniale in meno e un’abilità in più. Tu hai ancora la carta e nessun peccato nuovo.', su: '#folk', fase: 'P', se: g => g.S.turnNo === 13 },
      { scena: { carte: [34, 53], ab: [3], mano: [14], io: { c: 0, d: [[3, 2], [5, 3], [4, 4]] }, lui: { c: 0, d: [] }, turno: 13, fase: 'S' },
        x: 'Ora il contrario: è il tuo turno, la fila è completa ma c’è la pedina di Ginepro. Che cosa fai?', su: '[data-k="c1"]', fase: 'S', quiz: [
        ['Risolvo subito', 'Prenderesti 1 capitale per la sua pedina. Hai in mano la carta che la toglie.'],
        ['Gioco la 14, poi risolvo', 'Giusto: nel tuo turno la 14 è gratis.', 1],
        ['Finisco il turno', 'Al prossimo turno potrebbe risolverla lui, con i tuoi dadi.']] },
      { x: 'Tocca la carta.', clic: '#mine [data-k="h60"]' },
      { x: 'Giocala.', clic: '#sheet [data-a="play"]', foglio: true },
      { x: 'La pedina è tornata a casa e tu non hai pagato nulla. Ora risolvi.', clic: '[data-a="solve"]', fase: 'S', se: g => !lui(g).pos },
      { x: 'Scegli un’abilità.', tra: OPZIONI, foglio: true },
      { x: 'Stessa carta, due usi: nel tuo turno ti libera la strada, in quello di un altro lo ferma ma costa 1 capitale.', su: '#tray', fase: 'S', se: g => Object.keys(io(g).ab).length === 2 }
    ] },
  { t: 'Fine turno e vittoria', d: 'Lo scambio, i limiti e l’ultimo giro',
    s: { carte: [34, 53], ab: [3, 5, 6], F: 11, D: 2, io: { c: 0, d: [[4, 2]] }, turno: 13, fase: 'S', fatto: true }, dadi: [], ferma: true, passi: [
      { x: 'Hai 11 veniali. Quando sono più di 9, a fine turno puoi scambiarne 4 con 1 capitale. Finisci il turno.', clic: '[data-a="end"]' },
      { x: 'Decidi tu. Più di 12 veniali, o più di 6 capitali, e sei fuori dal gioco.', tra: OPZIONI, foglio: true },
      { x: g => io(g).F === 7 ? 'Ora hai 7 veniali e 3 capitali. La pedina è tornata sulla plancia, i dadi restano sulla carta.' : 'Hai tenuto 11 veniali: ti basta prenderne altri 2 per essere fuori. È un rischio, ma i capitali sono più difficili da togliere.', su: '[data-k="pl0"]', libero: true, se: g => !api.pend() && !sh.open },
      { x: 'Hai cominciato tu e resti senza segnalini. Hai già vinto?', su: '#folk', libero: true, quiz: [
        ['Sì, subito', 'Non ancora: tutti devono giocare lo stesso numero di turni.'],
        ['No, Ginepro gioca ancora il suo turno', 'Giusto: si completa il giro. Vince chi è a zero alla fine, oppure l’ultimo rimasto in gioco.', 1]] },
      { x: 'E se alla fine del giro siete a zero tutti e due?', su: '#folk', libero: true, quiz: [
        ['Vince chi ha sbloccato meno abilità', 'Giusto. Se è ancora parità, chi ha meno carte in mano; se siete pari anche lì, vincete insieme.', 1],
        ['Vince chi ha finito per primo', 'No, il giro serve proprio a non premiare chi comincia.'],
        ['Vince chi ha più carte in mano', 'Al contrario: averne meno è un vantaggio, ma prima si guardano le abilità.']] }
    ] },
  { t: 'La sfida', d: 'Un finale di partita vero: ti mancano 3 segnalini', sfida: true,
    s: { ab: [2, 3, 4, 5, 6], F: 2, D: 1, luiF: 4, luiD: 3, luiAb: [2, 4], mano: [1, 14] }, dadi: [], passi: [] }
];

/* ---------- mostrare i passi ---------- */
const trova = p => { const s = p.clic || p.tra || p.su; return !s ? [] : typeof s === 'function' ? s() : tutti(s); };
const dire = x => typeof x === 'function' ? x(api.g()) : x;
function nascondi() { anello.hidden = fumetto.hidden = true; visto = -1; }
function pronto(p) {
  const g = api.g(), k = api.pend(); if (!g) return false;
  if (p.foglio) return sh.open && !!(k || p.clic);
  if (sh.open) return false;
  if (!p.libero && !(k && k.req.kind === 'act' && k.p.id === 0 && (!p.fase || k.req.phase === p.fase))) return false;
  return !p.se || !!p.se(g);
}
function area(els) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const e of els) { const r = e.getBoundingClientRect(); a = Math.min(a, r.left); b = Math.min(b, r.top); c = Math.max(c, r.right); d = Math.max(d, r.bottom); } return { l: a - 6, t: b - 6, r: c + 6, b: d + 6 }; }
function inquadra(els) {
  const e = els[0], a = area(els), alto = a.b - a.t, giu = innerWidth >= 980 ? null : e.closest('#mine') ? 'mine' : e.closest('#cards') ? 'cards' : e.closest('header') ? null : 'su';
  const y = innerWidth >= 980 ? (a.t < 60 || a.b > innerHeight ? scrollY + a.t - 74 : null) : giu === 'mine' ? scrollY + a.t - Math.max(60, (innerHeight - alto - fumetto.offsetHeight) / 2) : giu === 'cards' ? scrollY + a.t - 150 : giu === 'su' ? 0 : null;
  if (y != null) scrollTo({ top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
const testata = () => `<div class="nl"><span>${L + 1}. ${LEZIONI[L].t}</span><button data-a="fineguida">Esci</button></div>`;
const acceso = p => p.clic || (p.giusto && errori > 1); /* il punto da toccare lampeggia */
function giro() {
  if (L == null) return; if (LEZIONI[L].sfida) return arbitro();
  const p = passi[i]; if (!p || !pronto(p)) return nascondi();
  const els = trova(p); if ((p.clic || p.su || p.tra) && !els.length) return nascondi();
  if (p.foglio) { /* nelle finestre la spiegazione sta in cima, sopra le scelte */
    anello.hidden = fumetto.hidden = true; if (p.clic) els[0].classList.add('scelta');
    if (!q('#sheet .nota')) { const n = document.createElement('div'); n.className = 'nota'; n.innerHTML = `${testata()}<p>${dire(p.x)}</p>`; q('#sheet>div').prepend(n); if (p.clic) els[0].scrollIntoView({ block: 'center' }); }
    return;
  }
  if (visto !== i) {
    const primo = visto !== i && !detto; visto = i; const ult = i === passi.length - 1, ok = detto && detto.ok, dopo = `<button class="b go" data-g="${ult ? 'dopo' : 'avanti'}">${!ult ? 'Avanti' : L < LEZIONI.length - 1 ? 'Prossima lezione' : 'Finisci'}</button>`;
    fumetto.innerHTML = `${testata()}${ok ? '' : `<p>${detto && p.breve || dire(p.x)}</p>`}${detto ? `<p class="esito ${ok ? 'si' : 'no'}">${ok ? '' : `<b>${p.leggi && !detto.no ? 'Non è questa.' : 'Non proprio.'}</b> `}${detto.x}</p>` : ''}${p.quiz && !ok ? `<div class="quiz">${p.quiz.map((r, n) => `<button data-g="risposta" data-n="${n}"${detto && detto.fatte.includes(n) ? ' disabled' : ''}>${r[0]}</button>`).join('')}</div>` : ''}<div class="pie"><span class="punti" aria-label="Passo ${i + 1} di ${passi.length}"><i style="width:${(i + 1) / passi.length * 100}%"></i></span>${ok ? dopo : p.quiz ? '<span class="tocca">Tu che dici?</span>' : p.tra ? `<span class="tocca">${errori > 1 && p.giusto ? 'È quello evidenziato' : 'Scegli tu'}</span>` : p.clic ? '<span class="tocca">Tocca il punto evidenziato</span>' : dopo}</div>`;
    fumetto.hidden = false; const mira = acceso(p) && p.giusto ? tutti(p.giusto) : els; if (primo && mira[0]) inquadra(mira); const b = fumetto.querySelector('.b'); if (b) b.focus({ preventScroll: true });
  }
  anello.classList.toggle('batte', !!acceso(p)); anello.hidden = fumetto.hidden = false; posa(p.giusto && errori > 1 ? tutti(p.giusto).slice(0, 1) : els);
}
function posa(els) {
  const h = fumetto.offsetHeight, w = fumetto.offsetWidth, H = innerHeight;
  if (!els.length) { Object.assign(anello.style, { left: '50%', top: '40%', width: '0', height: '0' }); fumetto.style.left = (innerWidth - w) / 2 + 'px'; fumetto.style.top = (H - h) / 2 + 'px'; return; }
  const a = area(els); Object.assign(anello.style, { left: a.l + 'px', top: a.t + 'px', width: a.r - a.l + 'px', height: a.b - a.t + 'px' });
  const y = H - a.b >= h + 20 ? a.b + 12 : a.t - 60 >= h + 12 ? a.t - h - 12 : a.t > H - a.b ? 58 : H - h - 10;
  /* Schermo largo e zona alta, come la plancia: il fumetto va di fianco. */
  if (innerWidth >= 980 && a.b - a.t > H * .5 && a.l > w + 24) { fumetto.style.left = a.l - w - 14 + 'px'; fumetto.style.top = Math.max(66, Math.min(H - h - 10, (a.t + a.b - h) / 2)) + 'px'; return; }
  fumetto.style.top = Math.max(8, y) + 'px'; fumetto.style.left = Math.max(10, Math.min(innerWidth - w - 10, (a.l + a.r) / 2 - w / 2)) + 'px';
}
function avanti() {
  const p = passi[i]; i++; errori = 0; detto = null; nascondi(); if (p && p.apre && apri) { apri(); apri = porta = null; }
  const n = passi[i]; if (n && n.scena) { dadi = [...(n.dadi || [])]; api.avvia(scena(n.scena)); }
}
const scuoti = () => { if (!fumetto.hidden) fumetto.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 220 }); };
function sbaglia(x, no) { errori++; detto = { ok: false, x, no, fatte: detto ? detto.fatte : [] }; visto = -1; api.snd('negato'); giro(); scuoti(); }
function rispondi(n) {
  const r = passi[i].quiz[n]; if (r[2]) { detto = { ok: true, x: r[1], fatte: [] }; visto = -1; api.snd('abilita'); giro(); }
  else { const f = detto ? detto.fatte : []; f.push(n); sbaglia(r[1], true); detto.fatte = f; visto = -1; giro(); }
}

/* Durante una lezione funziona solo ciò che il passo permette. */
document.addEventListener('click', e => {
  if (L == null) return; const t = e.target, b = t.closest && t.closest('[data-g]');
  if (b) { e.stopPropagation(); const v = b.dataset.g; if (b.disabled) return; if (v === 'avanti') avanti(); else if (v === 'risposta') rispondi(+b.dataset.n); else if (v === 'consiglio') consiglio(); else finita(); return; }
  if (LEZIONI[L].sfida) { spegni(); return; }
  if (t.closest && t.closest('[data-a="mute"],[data-a="fineguida"],[data-a="home"],[data-lez]')) return;
  const p = passi[i], tocca = p && !p.quiz && (p.clic || p.tra) && pronto(p) ? trova(p).find(x => x.contains(t)) : null;
  if (tocca && (p.clic || !p.giusto || tocca.matches(p.giusto))) { if (p.giusto) api.snd('abilita'); if (p.senza) { e.preventDefault(); e.stopPropagation(); } avanti(); return; }
  e.preventDefault(); e.stopPropagation();
  if (!tocca) return scuoti();
  const k = +(tocca.dataset.v || 0), s = Object.keys(p.no || {}).find(s => tocca.matches(s));
  sbaglia(p.leggi ? `La ${k}, «${ABIL[k][1]}»: ${api.rich(ABIL[k][2])}` : p.no[s], !p.leggi);
}, true);
document.addEventListener('keydown', e => { if (L != null && !LEZIONI[L].sfida && e.target.matches && e.target.matches('g[data-a]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } }, true);
sh.addEventListener('cancel', e => { if (L != null && !LEZIONI[L].sfida) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
for (const n of ['scroll', 'resize']) addEventListener(n, () => { if (L != null && !fumetto.hidden) giro(); }, { passive: true });

/* ---------- la sfida: si gioca liberi, con un consiglio quando serve ---------- */
/* Quello che succede si commenta la prima volta che capita. */
const FATTI = [
  ['blocco', /prende 1 (F|D).*dad[oi] bloccat/, 0, 'Quel peccato viene dai dadi bloccati. Con l’abilità 2 ne conti uno in meno, e il rilancio gratis può liberarne uno.'],
  ['pagato', /rilancio in più/, 0, 'Hai pagato 1 veniale per il rilancio. Conviene quando ti manca un solo valore.'],
  ['pedina', /pedine avversarie sulla carta/, 0, 'La pedina di Ginepro ti è costata 1 capitale.'],
  ['ostacolo', /ha ostacolato/, 0, 'Hai preso 1 capitale per averlo ostacolato nel suo turno.'],
  ['doppio', /scarta 1 D e 1 F/, 0, 'Grazie all’abilità 4 hai tolto un capitale e un veniale insieme.'],
  ['due', /scarta 2 F/, 0, 'Grazie all’abilità 4 hai tolto due veniali insieme.'],
  ['lui', /risolve la carta/, 1, 'Ginepro ha risolto una carta. Tieni d’occhio i suoi segnalini.']
];
const spegni = () => tutti('.consigliato').forEach(e => e.classList.remove('consigliato'));
function racconta(x) { sfida.x = x; disegna(); }
function disegna() {
  const g = api.g(), p = io(g), n = p.F + p.D;
  meta.innerHTML = `<div class="nl"><span>${L + 1}. ${n ? `Ti ${n === 1 ? 'manca 1 segnalino' : `mancano ${n} segnalini`}` : 'Sei a zero!'}</span><button data-g="consiglio">Consiglio</button></div><p>${sfida.x}</p>`;
}
function arbitro() {
  const g = api.g(); if (!g || !sfida) return; const S = g.S, p = io(g);
  if (sfida.log > S.log.length) sfida.log = S.log.length;
  for (; sfida.log < S.log.length; sfida.log++) { const l = S.log[sfida.log], f = FATTI.find(f => !sfida.detti[f[0]] && l.p === f[2] && f[1].test(l.t)); if (f) { sfida.detti[f[0]] = 1; racconta(f[3]); } }
  if (S.ultimo != null && !sfida.detti.ultimo && !S.over) { sfida.detti.ultimo = 1; racconta(S.ultimo === 0 ? 'Sei senza peccati! Ora si completa il giro: resisti al turno di Ginepro.' : 'Ginepro ha finito i segnalini: questo è il tuo ultimo turno per raggiungerlo.'); }
  const n = p.F + '/' + p.D; if (n !== sfida.n) { sfida.n = n; disegna(); }
  const k = api.pend(); if (sh.open && k && k.p.id === 0 && ['use', 'pick', 'react', 'multi'].includes(k.req.kind) && !S.over && !q('#sheet .nota')) { const d = document.createElement('div'); d.className = 'nota'; d.innerHTML = '<div class="nl"><span>Scegli tu, oppure</span><button data-g="consiglio">chiedi un consiglio</button></div>'; q('#sheet>div').prepend(d); }
}
/* Il consiglio lo dà il computer: sceglie la carta o i dadi, accende il pulsante da toccare e dice perché. */
function consiglio() {
  const g = api.g(), k = api.pend(); spegni(); if (!g || g.S.over) return;
  if (!k || k.p.id !== 0) return racconta('Ora gioca Ginepro. Aspetta il tuo turno.');
  if (sh.open && k.req.kind === 'act') return;
  const p = k.p, r = k.req, m = window.Peni.think(g, p, r), luce = s => { const e = tutti(s); e.forEach(x => x.classList.add('consigliato')); if (e[0]) e[0].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  if (r.kind === 'react') { luce(`#sheet [data-a="ans"][data-v="${m == null ? '' : m}"]`); return; }
  if (r.kind === 'multi') { const l = (m || []).map(x => r.options.findIndex(o => o.id === x)); r.options.forEach((_, n) => { const e = q(`#sheet [data-a="tog"][data-i="${n}"]`); if (e && (e.getAttribute('aria-pressed') === 'true') !== l.includes(n)) e.click(); }); luce(l.length ? '#sheet [data-a="multi"]' : '#sheet [data-a="ans"]'); return; }
  if (r.kind !== 'act') { const n = (r.options || []).findIndex(o => o.id === m); luce(n < 0 ? '#sheet [data-a="ans"]' : `#sheet [data-a="opt"][data-i="${n}"]`); return; }
  if (m.a === 'play') { const h = p.hand.find(h => h.uid === m.uid); luce(`#mine [data-k="h${m.uid}"]`); return racconta(`Gioca questa carta. ${api.rich(CARDS[h.n].text)}.`); }
  if (m.a === 'place') {
    const c = g.card(m.card), v = CARDS[c.n].v, manca = g.rows(p).filter(i => !c.slots[i]).length, mia = c.slots.some(s => s && s.p === 0), altri = g.pawnsOn(c, p).length, e = q(`[data-k="c${c.uid}"]`); if (!e.classList.contains('sel')) e.click(); luce('#tray [data-a="go"]');
    return racconta(`${mia ? 'Continua su questa carta' : 'Vai su questa carta'}: ${manca ? `${manca === 1 ? 'manca 1 valore' : `mancano ${manca} valori`} su 5` : 'è già completa'}${altri ? ', ma c’è la pedina di Ginepro' : ''}. Con 5 dadi togli il capitale.`);
  }
  const prendi = l => tutti('#tray .die').map(e => e.dataset.k).forEach(k => { const e = q(`#tray [data-k="${k}"]`); if ((e.getAttribute('aria-pressed') === 'true') !== l.includes(+k.slice(1))) e.click(); });
  if (m.a === 'reroll') { prendi(m.dice); luce('#tray [data-a="reroll"]'); const gratis = !g.costoRilancio(p); return racconta(`Rilancia ${m.dice.length === 1 ? 'questo dado' : 'questi dadi'}: ${gratis ? 'è gratis' : 'costa 1 veniale, ma ti manca poco'}.`); }
  if (m.a === 'mod') { prendi([m.die]); luce(`#tray [data-a="mod"][data-v="${m.d}"]`); return racconta(`Porta questo dado da ${p.dice.find(d => d.b === m.die).v} a ${p.dice.find(d => d.b === m.die).v + m.d}: serve alla carta.`); }
  if (m.a === 'done') { luce('#tray [data-a="done"]'); return racconta(g.plan(p).length ? 'Fermati qui e riponi i dadi buoni.' : 'Fermati qui: rilanciare rischia di costarti altri peccati.'); }
  if (m.a === 'solve') { luce(`#tray [data-a="solve"][data-n="${m.n}"]${m.c5 ? '[data-c="1"]' : '[data-c=""]'}`); return racconta(`Risolvi con ${m.n} dadi: ${m.n === 5 ? 'togli il capitale e un veniale' : 'togli i veniali'}.`); }
  luce('#tray [data-a="end"]'); racconta(r.opts && r.opts.length ? 'Meglio non risolverla adesso: aspetta un turno.' : 'Finisci il turno: i dadi riposti ti aspettano.');
}

const fatte = () => api.mem.get(FATTE) || [];
const segna = () => { const f = fatte(); if (!f.includes(L)) { f.push(L); api.mem.set(FATTE, f); } };
function comincia(k) {
  L = k; const l = LEZIONI[k]; passi = l.passi; i = 0; errori = 0; detto = null; nascondi(); spegni(); dadi = [...l.dadi]; clearInterval(timer); porta = new Promise(r => { apri = r; });
  document.body.classList.add('in-guida'); document.body.classList.toggle('sfida', !!l.sfida); meta.hidden = !l.sfida; sfida = l.sfida ? { log: 0, detti: {}, n: '', x: 'Batti Ginepro! Hai 5 abilità e due carte. Gioca libero: se hai un dubbio, chiedi un consiglio.' } : null;
  api.avvia(scena(l.s)); timer = setInterval(giro, 110);
}
function finita() { segna(); if (L < LEZIONI.length - 1) comincia(L + 1); else { chiudi(); api.finito(); } }
function chiudi() { L = null; sfida = null; clearInterval(timer); nascondi(); spegni(); meta.hidden = true; document.body.classList.remove('in-guida', 'sfida'); }
return {
  attiva: () => L != null, comincia, chiudi, ferma: () => L != null && !!LEZIONI[L].ferma,
  aggancia(g) { g.d6 = () => dadi.length ? dadi.shift() : 1 + Math.floor(Math.random() * 6); return g; },
  /* Fra Ginepro: nelle lezioni recita la sua parte, nella sfida gioca davvero. */
  async avversario(req) {
    const g = api.g(); if (LEZIONI[L].sfida) return window.Peni.think(g, lui(g), req);
    if (req.kind === 'use') return req.options[0].id;
    if (req.kind !== 'act') return req.kind === 'pick' ? req.options[0].id : null;
    if (req.phase === 'S' && req.opts.length) { await porta; return { a: 'solve', n: 3, joker: null, c5: null }; }
    return req.phase === 'P' ? { a: 'place', card: 2 } : req.phase === 'R' ? { a: 'done' } : { a: 'end' };
  },
  /* Fine della sfida: vero se se ne occupa il tutorial. */
  esito() {
    if (L == null || !LEZIONI[L].sfida) return false; const fine = api.g().S.over, w = (fine.pari || [fine.win]).includes(0);
    if (w) { segna(); chiudi(); api.finito(true); } else { const n = L; chiudi(); api.persa(n); } return true;
  },
  elenco() { const f = fatte(), k = LEZIONI.findIndex((_, n) => !f.includes(n)); return `<h2>Tutorial</h2><p>Otto lezioni brevi e una sfida finale, sul tavolo vero. Le mosse le decidi tu: se sbagli, il gioco ti spiega perché.</p><button class="b go" data-a="lezione" data-v="${Math.max(0, k)}">${f.length === 0 ? 'Comincia' : k < 0 ? 'Ricomincia da capo' : k === LEZIONI.length - 1 ? 'Affronta la sfida' : 'Continua dalla lezione ' + (k + 1)}</button><div class="opts">${LEZIONI.map((l, n) => `<button class="opt" data-a="lezione" data-v="${n}"><span class="ic">${n + 1}</span><span><b>${l.t}${f.includes(n) ? ' <em>fatta</em>' : ''}</b>${l.d}</span></button>`).join('')}</div>`; },
  _prova: () => { const p = passi[i]; return { L, i, tot: passi.length, tipo: !p ? 'sfida' : p.quiz ? 'quiz' : p.tra ? 'tra' : p.clic ? 'clic' : 'su', ok: !!(detto && detto.ok), giusto: p && p.giusto, nq: p && p.quiz ? p.quiz.findIndex(r => r[2]) : -1, pronto: !!(p && pronto(p)), els: p ? trova(p) : [] }; }
};
};
