/* Penitenziagite! schermate, tocchi e ritmo della partita. */
{
'use strict';
const { Game, CARDS, ABIL, PATHS, HAND, BASE, think } = window.Peni, { Rete, Carte } = window;
const $ = id => document.getElementById(id), q = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COL = ['#f5c02e', '#35c9a5', '#f58abb', '#9fd4ff', '#ff9248', '#b9e34f'], NAMES = ['Fra Martino', 'Fra Ginepro', 'Fra Pacifico', 'Fra Leone', 'Fra Egidio', 'Fra Rufino'];
const KEY = 'penitenziagite.partita', CFG = 'penitenziagite.scelte', CONTI = 'penitenziagite.conti';
const mem = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const pause = ms => new Promise(r => setTimeout(r, ms));

let g = null, pend = null, me = 0, sel = { card: null, dice: [] }, delta = {}, skip = false, snap = null, wake = null, sheetReq = false, pickd = [], abil = null;
const cfg = Object.assign({ n: 2, names: [...NAMES], tipo: null, opt: {}, pace: 1, music: 2, fx: 1, mute: false, anim: true }, mem.get(CFG) || {});
cfg.tipo = NAMES.map((_, i) => cfg.tipo && cfg.tipo[i] || (cfg.ai ? (cfg.ai[i] === false ? 'qui' : 'pc') : i ? 'pc' : 'qui')); cfg.names = NAMES.map((n, i) => cfg.names[i] || n);
if (cfg.easy) cfg.opt.facile = true; delete cfg.easy; delete cfg.ai; cfg.opt = Object.assign({}, BASE, cfg.opt); delete cfg.opt.vietate; delete cfg.opt.dadi; delete cfg.opt.rilanci; delete cfg.opt.due; delete cfg.opt.premio;

/* ---------- pezzi disegnati ---------- */
const use = (id, c) => `<svg class="${c || ''}" aria-hidden="true"><use href="#${id}"/></svg>`;
const monk = i => `<svg style="color:${COL[i]}" aria-hidden="true"><use href="#monk"/></svg>`;
const rich = s => esc(s).replace(/(\d+ |\+ ?|\()?\b([FD])\b([.,:;)]*)/g, (m, a, t, b) => `<span class="nw">${a || ''}${use(t === 'F' ? 'ven' : 'cap', 't')}<span class="vh">${t === 'F' ? 'veniale' : 'capitale'}</span>${b}</span>`);
const PIP = { 1: [[20, 20]], 2: [[11, 11], [29, 29]], 3: [[11, 11], [20, 20], [29, 29]], 4: [[11, 11], [29, 11], [11, 29], [29, 29]], 5: [[11, 11], [29, 11], [20, 20], [11, 29], [29, 29]], 6: [[11, 10], [11, 20], [11, 30], [29, 10], [29, 20], [29, 30]] };
const die = (v, col, blk) => `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1.500" y="1.500" width="37" height="37" rx="8" fill="${col || '#fff'}" stroke="${blk ? '#d5381e' : '#17113d'}" stroke-width="${blk ? 4 : 2}"/>${col ? '<path d="M3 30q17 5 34 0v0a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7Z" fill="#17113d" opacity=".16"/>' : ''}${PIP[v].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.900" fill="#17113d"/>`).join('')}${blk ? '<circle cx="38" cy="2" r="8" fill="#d5381e" stroke="#fff" stroke-width="1.500"/><path d="M35-1l6 6M41-1l-6 6" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>' : ''}</svg>`;
const seq = n => { const v = CARDS[n].v; return `<span class="seq" aria-label="${v.join(' ')}"><span>${die(v[0])}${die(v[1])}</span><span>${die(v[2])}${die(v[3])}${die(v[4])}</span></span>`; };
/* La carta intera: miniatura, e sopra dadi, nome ed effetto. */
const scritta = n => `<span class="eff"><b>${esc(Carte.nome(n))}</b><span>${rich(CARDS[n].short)}</span></span>`;
const cartone = n => `<div class="cartone">${Carte.arte(n)}${seq(n)}${scritta(n)}</div>`;
const mini = n => `<span class="mini">${Carte.arte(n)}${seq(n)}</span>`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
const NODE = { 1: [160, 456], 2: [160, 366], 3: [56, 312], 4: [264, 312], 5: [160, 252], 6: [56, 202], 7: [264, 202], 8: [56, 92], 9: [264, 92], 10: [160, 36] };
/* I tre step della plancia: nome e altezza. */
const STEP = [['Cima', 12, 134], ['Centro', 172, 276], ['Base', 294, 498]];
function tree(p, open) {
  return `<svg class="tree" viewBox="-42 0 374 514" role="group" aria-label="Plancia di ${esc(p.name)}">${STEP.map(([t, a, b]) => `<path d="M-16 ${a}V${b}" stroke="#8fa0ff" stroke-width="3" stroke-linecap="round"/><text class="step" transform="translate(-26 ${(a + b) / 2})rotate(-90)">${t}</text>`).join('')}${PATHS.map(([a, b]) => { const on = g.has(p, a) && g.has(p, b); return `<path d="M${NODE[a]}L${NODE[b]}" stroke="${on ? '#f5c02e' : '#5a6df0'}" stroke-width="${on ? 6 : 3}"/>`; }).join('')}${Object.keys(NODE).map(k => {
    const [x, y] = NODE[k], on = g.has(p, k), a = p.ab[k], can = open && open.includes(+k), st = p.stock[k] && !on;
    return `<g data-a="abil" data-v="${k}" data-k="ab${k}" tabindex="0" role="button" aria-label="${k}, ${ABIL[k][1]}${on ? ', attiva' : ''}"><circle cx="${x}" cy="${y}" r="27" fill="${on ? '#f5c02e' : k > 7 ? '#0e1657' : k > 4 ? '#2438c4' : '#4a5fe6'}" stroke="${abil == k ? '#fff' : on ? '#fff9ee' : '#8fa0ff'}" stroke-width="${abil == k ? 5 : 2.5}"${k > 7 && !on ? ' stroke-dasharray="6 4"' : ''}/>${a && a.tok ? `<svg x="${x - 17}" y="${y - 18}" width="34" height="34"><use href="#${a.tok === 'F' ? 'ven' : 'cap'}"/></svg>` : `<text class="num" x="${x}" y="${y + 9}" style="fill:${on ? '#17113d' : '#fff'}">${k}</text>`}${st ? `<svg x="${x + 12}" y="${y - 34}" width="26" height="26">${die(p.stock[k], COL[p.id])}</svg>` : ''}<text x="${x}" y="${y + 43}">${ABIL[k][1]}</text></g>`;
  }).join('')}</svg>`;
}
const abilText = k => `<p><b>${k}. ${ABIL[k][0]}, «${ABIL[k][1]}».</b> ${rich(ABIL[k][2])}${k > 7 ? ` È nella cima: si sblocca solo con una carta da 5 dadi, o da 3 usando insieme la 5 e la 7${k == 10 && (g ? g.S.opt.dieci : BASE.dieci) ? ', dopo altre 4 abilità' : ''}.` : k > 4 ? ((g ? g.S.opt : BASE).inizio > 4 ? '' : ' È nel centro: ci arrivi da un\'abilità collegata che hai già.') : ' È nella base: può essere la tua prima abilità.'}</p>`;
const WHEN = n => { const w = CARDS[n].when;
  if (w.startsWith('PRSO')) return 'Si gioca in qualsiasi momento, anche nel turno di un altro' + ([8, 13, 14, 16].includes(+n) ? ' e mentre sta risolvendo una carta' + (g && !g.S.opt.intralcio ? '.' : ', ma allora prendi 1 D.') : '.');
  return { mysolve: 'Si gioca quando risolvi una carta con avversari presenti: te lo chiederà il gioco.', PRS: 'Si gioca nel tuo turno.', S: 'Si gioca nel tuo turno, dopo aver risolto una carta.', played: 'Si gioca quando un avversario gioca una carta contro di te: te lo chiederà il gioco.', PR: 'Si gioca nel tuo turno, prima di riporre i dadi.', R: 'Si gioca nel tuo turno, durante i lanci.', 'R assign': 'Si gioca durante i lanci, tuoi o di un avversario.', P: 'Si gioca nel tuo turno, prima di posizionarti.', PS: 'Si gioca nel tuo turno, ma non durante i lanci.', 'played reroll': 'Si gioca quando un avversario gioca una carta o rilancia: te lo chiederà il gioco.', after: 'Si gioca subito dopo una carta avversaria: te lo chiederà il gioco.', assign: 'Si gioca quando un avversario ha finito i lanci: te lo chiederà il gioco.', success: 'Si gioca quando un avversario risolve una carta e scarta un segnalino: te lo chiederà il gioco.', oppkeep: 'Si gioca quando un avversario sta per prendere in mano la carta risolta: te lo chiederà il gioco.', solve: 'Si gioca quando un avversario sta per risolvere una carta: te lo chiederà il gioco.' }[w] || ''; };

/* ---------- suono e movimento ---------- */
const { Suono, Moto } = window, muto = () => skip;
const snd = (n, o) => { if (!muto()) Suono.effetto(n, o); };
Moto.acceso = () => cfg.anim && !skip; Moto.passo = () => g && !qui(g.cur) ? [1.3, 1, 0.55][cfg.pace] : 1; Moto.suono = snd;
Moto.dado = (i, v) => die(v, COL[i]);
function audio() { Suono.volume(cfg.mute ? 0 : cfg.music, cfg.mute ? 0 : cfg.fx); document.querySelectorAll('[data-a="mute"]').forEach(b => { b.innerHTML = use(cfg.mute ? 'mut' : 'son'); b.setAttribute('aria-pressed', !cfg.mute); b.setAttribute('aria-label', cfg.mute ? 'Attiva audio' : 'Disattiva audio'); }); }
let abPrima = null, conti = null;
/* Abilità appena accese: un medaglione al centro e un suono d'arpa. */
function novita(S) {
  const ab = S.players.map(p => Object.keys(p.ab).join()), ct = S.players.map(p => p.F + '/' + p.D);
  if (abPrima) S.players.forEach((p, i) => { const k = Object.keys(p.ab).find(k => !abPrima[i].split(',').includes(k)); if (k) { snd('abilita', { dopo: 150 }); Moto.centro(`<span class="n">${k}</span><b>${ABIL[k][1]}</b><span>${esc(p.name)} sblocca ${ABIL[k][0]}</span>`, 'medal', 1500 * Moto.passo()); } });
  if (conti) ct.forEach((c, i) => { if (c !== conti[i]) setTimeout(() => Moto.sbalzo(q(`[data-k="pl${i}"]`)), 520 * Moto.passo()); });
  abPrima = ab; conti = ct;
}

/* ---------- disegno della partita ---------- */
const human = p => p && !p.ai;
/* Chi gioca su questo schermo: tutte le persone, tranne quelle a distanza. */
let ospite = null, io = 0, att = null, rid = 0;
const qui = p => human(p) && (ospite ? p.id === ospite.me : g.S.corr ? p.id === io : !p.rem);
const acting = () => pend && pend.req.kind === 'act' ? pend : null;
function render() {
  if (!g) return;
  const prima = Moto.misura(), S = g.S, cur = g.cur, act = acting(), P = act && act.p, foc = document.activeElement && document.activeElement.dataset.k;
  if (qui(cur)) me = cur.id;
  const my = g.pl(me);
  const corto = x => innerWidth < 700 ? x.replace(/^Fra /, '') : x, ann = $('undo');
  $('who').textContent = S.over ? 'Partita finita' : (qui(cur) && innerWidth < 700 ? '' : 'Tocca a ') + corto(cur.name);
  ann.hidden = S.over || !qui(cur); ann.disabled = !(act && act.req.undo);
  $('cards').style.setProperty('--t', -(performance.now() % 3400) + 'ms');
  /* giocatori */
  const k = S.players.length;
  $('folk').style.setProperty('--k', k > 4 && innerWidth < 700 ? 3 : k);
  $('folk').className = k === 3 ? 'three' : k > 3 ? 'four' : '';
  $('folk').innerHTML = S.players.map(p => { const d = delta[p.id] || [0, 0], f = x => x ? `<i>${x > 0 ? '+' : '−'}${Math.abs(x)}</i>` : ''; return `<button class="chip${p === cur ? ' on' : ''}${p.out ? ' out' : ''}" style="--c:${COL[p.id]}" data-a="player" data-v="${p.id}" data-k="pl${p.id}" aria-label="${esc(p.name)}: ${p.F} veniali, ${p.D} capitali">${monk(p.id)}<b>${esc(k > 2 && innerWidth < 700 ? p.name.replace(/^Fra /, '') : p.name)}</b><span class="n">${p.out ? 'Fuori' : `<span>${use('ven', 't')} ${p.F}${f(d[0])}</span><span>${use('cap', 't')} ${p.D}${f(d[1])}</span>`}</span></button>`; }).join('');
  /* carte */
  const n = S.market.length, plan = S.phase === 'R' && S.rolled.length ? g.plan(cur) : [], six = g.has(qui(cur) ? cur : my, 5);
  $('cards').style.setProperty('--c', innerWidth < 700 ? (n === 4 || n === 2 ? 2 : n === 1 ? 1 : 3) : n > 4 ? Math.ceil(n / 2) : Math.max(n, 2));
  $('cards').className = ['', '', '', 'tre', 'quattro'][n] ?? 'molte';
  $('cards').innerHTML = S.market.map(c => {
    const v = CARDS[c.n].v, slot = i => { const s = c.slots[i], gh = cur.pos === c.uid && plan.some(x => x.slot === i); return `<span${s ? ` data-m="d${s.p}-${s.b}"` : ''} class="slot${i < 2 && !six && !s ? ' far' : ''}${gh ? ' ghost' : ''}">${s ? die(v[i], COL[s.p]) : die(v[i])}</span>`; };
    const on = g.pawnsOn(c), pickable = P && act.req.phase === 'P';
    return `<button class="carta${(pickable && sel.card === c.uid) ? ' sel' : ''}" data-m="k${c.uid}" data-a="card" data-v="${c.uid}" data-k="c${c.uid}"${pickable ? ` aria-pressed="${sel.card === c.uid}"` : ''} aria-label="${esc(Carte.nome(c.n))}, ${v.join(' ')}. ${esc(CARDS[c.n].text)}${on.length ? '. Pedine: ' + esc(list(on.map(x => x.name))) : ''}">${Carte.arte(c.n, 'k' + c.uid)}<span class="top"><span class="row${six ? '' : ' chiusa'}">${slot(0)}${slot(1)}${six ? '' : use('lock', 'luc')}</span><span class="row">${slot(2)}${slot(3)}${slot(4)}</span></span><span class="mid">${S.sigillo && S.sigillo.uid === c.uid ? `<span class="sig" title="Sigillata">${use('lock')}</span>` : ''}${on.map(x => `<span class="paw${x === cur ? ' me' : ''}" data-m="p${x.id}">${monk(x.id)}</span>`).join('')}</span>${scritta(c.n)}</button>`;
  }).join('');
  Carte.posa($('cards'));
  $('deck').innerHTML = `Mazzo ${S.deck.length}, scarti ${S.discard.length}, riserva ${S.supply} ${rich('F')}`;
  q('#tray>div').innerHTML = tray(S, cur, act, P);
  q('#last>div').innerHTML = `<h3>Ultime mosse</h3><ul class="log">${logRows(S.log.slice(-6).reverse())}</ul><button class="lk" data-a="log" data-k="log">Tutte le mosse</button>`;
  q('#mine>div').innerHTML = mine(my); Carte.posa($('mine')); Carte.anticipa([...S.deck.slice(-6).reverse(), ...S.players.flatMap(p => qui(p) ? p.hand.map(h => h.n) : [])].filter(n => CARDS[n]));
  novita(S); Moto.confronta(prima);
  if (foc) { const e = q(`[data-k="${foc}"]`); if (e && !$('sheet').open) e.focus({ preventScroll: true }); }
}
const logRows = a => a.map(l => `<li style="--c:${l.p == null ? '#17113d' : COL[l.p]}"><span>${l.p == null ? '' : `<b>${esc(g.pl(l.p).name)}</b> `}${rich(l.t)}</span></li>`).join('');
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);

function diceRow(p, live) {
  const S = g.S, r = g.rolled(p), plan = S.phase === 'R' ? g.plan(p).map(x => x.b) : [], roll = S.fx && S.fx.roll || [];
  return r.length ? `<div class="dice">${r.map(d => { const b = g.blocked(d), c = ['die']; if (b) c.push('bl'); if (plan.includes(d.b)) c.push('fit'); if (live && sel.dice.includes(d.b)) c.push('sel'); if (p.t.hold === d.b) c.push('hold'); if (roll.includes(d.b) && !live) c.push('roll');
    return `<button class="${c.join(' ')}" data-a="die" data-v2="${p.id}" data-v="${d.b}" data-k="d${d.b}"${live ? ` aria-pressed="${sel.dice.includes(d.b)}"` : ' disabled'} aria-label="Dado ${d.v}${b ? ', bloccato' : ', si blocca sul ' + d.b}${plan.includes(d.b) ? ', andrà sulla carta' : ''}"><span class="dd" data-m="d${p.id}-${d.b}">${die(d.v, COL[p.id], b)}</span><span>${b ? d.v + ' bloccato' : '✕' + d.b}</span></button>`; }).join('')}</div>` : '';
}
function penText(D, F) { return [D && D + ' D', F && F + ' F'].filter(Boolean).join(' e '); }

const ultimoGiro = S => S.ultimo != null && !S.over ? `<p class="sub"><b>Ultimo giro: ${esc(g.pl(S.ultimo).name)} ha finito i segnalini.</b></p>` : '';
function tray(S, cur, act, P) {
  if (S.over) return `<h2>${esc(g.pl(S.over.win).name)} ha vinto</h2><p>${esc(S.over.why)}</p><div class="acts"><button class="b go" ${ospite || S.corr ? 'data-a="home">Torna all\'inizio' : 'data-a="again">Rivincita'}</button>${ospite || S.corr ? '' : '<button class="b w" data-a="home">Cambia giocatori</button>'}</div>`;
  if (!act) {
    const l = [...S.log].reverse().find(x => x.p === cur.id) || { t: '' };
    const lontano = !ospite && att && att.p.rem, via = lontano && !Rete.presente(att.p.cid);
    return `<h2>${esc(cur.name)}</h2><p>${rich(l.t.charAt(0).toUpperCase() + l.t.slice(1))}</p>${ultimoGiro(S)}${lontano ? `<p class="sub">${via ? esc(att.p.name) + ' non è collegato: il tavolo lo aspetta.' : 'Aspetto la scelta di ' + esc(att.p.name) + '.'}</p>` : ospite && qui(cur) ? '<p class="sub">Mossa inviata al tavolo.</p>' : ''}${via ? '<div class="acts"><button class="b w" data-a="affida">Affida il posto al computer</button></div>' : ''}${diceRow(cur, false)}${!ospite && cur.ai && S.players.some(p => qui(p) && !p.out) ? `<div class="acts"><button class="b w" data-a="skip" data-k="skip">${skip ? 'Sto saltando…' : 'Vai alla mia prossima mossa'}</button></div>` : ''}`;
  }
  const ph = act.req.phase, gioc = (P.plays && !P.t.fermo ? '<p class="sub"><b>Carta giocata: il turno continua.</b></p>' : '') + ultimoGiro(S);
  if (ph === 'P') {
    const c = g.card(sel.card), mineOn = c && c.slots.some(s => s && s.p === P.id);
    if (!c) return `<h2>Scegli una carta</h2><p>Tocca una delle carte sul tavolo per mandarci la tua pedina. ${act.req.again ? 'Tieni i dadi già lanciati.' : `Poi lancerai ${plural(P.dice.filter(d => d.loc !== 'stock').length, 'dado', 'dadi')}.`}</p>${gioc}${dumpBtn(P)}`;
    const v = CARDS[c.n].v, need = i => i.filter(k => !c.slots[k]).map(k => v[k]), lo = need([2, 3, 4]), up = need([0, 1]), pen = g.penalty(P, c), left = g.onCard(P).length;
    const nd = P.dice.filter(d => d.loc !== 'stock').length - c.slots.filter(s => s && s.p === P.id).length;
    const ferma = !g.canPlace(P, c);
    return `<h2>${esc(Carte.nome(c.n))}</h2>${ferma ? `<p class="sub"><b>${g.chiusa(P, c) ? esc(g.pl(S.sigillo.by).name) + ' ha sigillato questa carta: per ora non puoi salirci.' : esc(g.pawnsOn(c, P)[0].name) + ' è arrivato qui da poco: potrai raggiungerlo dal tuo prossimo turno.'}</b></p>` : ''}<p>${lo.length ? `Fila inferiore: ti ${lo.length > 1 ? 'servono' : 'serve'} ${list(lo)}.` : 'Fila inferiore completa.'} ${g.has(P, 5) ? (up.length ? `Fila superiore: ${list(up)}.` : 'Fila superiore completa.') : ''}</p>${pen.D || pen.F ? `<p class="sub">Se la risolvi adesso prendi ${rich(penText(pen.D, pen.F))} per gli avversari presenti.</p>` : ''}${left && !mineOn ? `<p class="sub">Riprendi ${plural(left, 'dado lasciato', 'dadi lasciati')} sull'altra carta.</p>` : ''}
    ${gioc}<div class="acts"><button class="b go" data-a="go" data-k="go"${ferma ? ' disabled' : ''}>${mineOn ? 'Resta qui' : 'Posizionati'}${act.req.again ? ' con i dadi già lanciati' : nd ? ` e lancia ${plural(nd, 'dado', 'dadi')}` : ' (nessun dado da lanciare)'}</button></div>${dumpBtn(P)}`;
  }
  if (ph === 'R') {
    const ds = sel.dice.map(b => P.dice.find(d => d.b === b)), one = ds.length === 1 ? ds[0] : null, two = g.insieme(P), can = ds.length && ds.every(d => g.rilanciabile(P, d)) && P.t.rr > 0;
    const pen = g.blockPenalty(P), n = g.plan(P).length, fit = one && (P.t.hold === one.b || g.wouldFit(P, one.b)), riv = one && P.t.hold !== one.b && g.rival(P, one.b) != null;
    const modOk = d => one && !g.blocked(one) && one.v + d >= 1 && one.v + d <= 6 && one.v + d !== one.b;
    return `<h2>${P.t.rr === 3 ? 'I tuoi dadi' : P.t.rr ? plural(P.t.rr, 'rilancio rimasto', 'rilanci rimasti') : 'Rilanci finiti'}</h2>${diceRow(P, true)}
    <p class="sub">${pen ? `Dadi bloccati: prenderai ${rich('1 ' + pen)}.` : P.t.libero ? 'In questo turno i lanci non ti danno peccati.' : 'Nessuna penalità per i blocchi.'} ${sel.dice.length ? '' : two > 2 && P.t.rr > 0 ? rich((P.t.libero ? 'R' : 'Con 1 F r') + 'ilanci insieme tutti i dadi che vuoi: toccali.') : (two > 1 ? 'Tocca uno o due dadi da rilanciare' : 'Tocca un dado da rilanciare') + (g.sciolti(P) ? ', anche bloccati.' : '.')} ${riv ? 'Ha lo stesso valore di un dado già scelto: puoi riporre questo al suo posto.' : P.t.rr === 3 ? 'La ✕ indica la faccia che lo blocca.' : ''}</p>${gioc}
    <div class="acts"><button class="b" data-a="reroll" data-k="reroll"${can ? '' : ' disabled'}>Rilancia${ds.length > 1 ? ' ' + ds.length + ' dadi' : ''}${P.t.rr > 0 && g.costoRilancio(P) ? rich(' (F)') : S.opt.paga && P.t.rr > 0 ? ' gratis' : ''}</button>${g.canMod(P) ? `<button class="b" data-a="mod" data-v="-1" data-k="m1"${modOk(-1) ? '' : ' disabled'}>−1${g.has(P, 9) ? '' : rich(' (F)')}</button><button class="b" data-a="mod" data-v="1" data-k="m2"${modOk(1) ? '' : ' disabled'}>+1${g.has(P, 9) ? '' : rich(' (F)')}</button>` : ''}${fit ? `<button class="b" data-a="hold" data-k="hold">${P.t.hold === one.b ? 'Non trattenere' : rich('Trattieni (3 F)')}</button>` : ''}${riv ? '<button class="b" data-a="prefer" data-k="prefer">Riponi questo dado</button>' : ''}
    <button class="b go" data-a="done" data-k="done">${n ? `Riponi ${plural(n, 'dado', 'dadi')} sulla carta` : 'Termina i lanci'}</button></div>`;
  }
  const c = g.card(P.pos), pen = c ? g.penalty(P, c) : { D: 0, F: 0 }, o = act.req.opts, pay = pen.D || pen.F ? `prendi ${penText(pen.D, pen.F)}, poi ` : '';
  const l = [...S.log].reverse().filter(x => x.n === S.turnNo && x.p === P.id && !/inizia|posiziona|resta/.test(x.t)).slice(0, 2).reverse();
  return `<h2>${P.t.fermo ? 'Turno saltato' : act.req.done ? 'Carta risolta' : o.length ? 'Puoi risolvere la carta' : 'Carta non risolta'}</h2><p>${act.req.done || P.t.fermo ? l.map(x => rich(x.t.charAt(0).toUpperCase() + x.t.slice(1))).join(' ') : o.length ? 'Puoi farlo ora oppure lasciare lì i dadi e continuare al prossimo turno.' : 'I tuoi dadi restano sulla carta: al prossimo turno potrai continuare da qui.'}</p>${gioc}
  <div class="acts">${o.map(x => `<button class="b go" data-a="solve" data-n="${x.n}" data-j="${x.joker || ''}" data-c="${x.c5 || ''}" data-k="s${x.n}${x.joker ? 'j' : ''}${x.c5 ? 'c' : ''}">Risolvi con ${x.n} dadi${x.c5 ? ' come fossero 5' : ''}${x.joker ? ' e un jolly' : ''}<small>${rich(pay + (x.c5 ? 'prendi 2 F e ' : '') + 'scarti ' + ((x.n === 5 || x.c5) && P.D ? '1 D' : P.F || pen.F ? '1 F' : 'nessun segnalino, ma sblocchi un’abilità o tieni la carta'))}</small></button>`).join('')}<button class="b w${o.length ? '' : ' go'}" data-a="end" data-k="end">Fine turno</button></div>`;
}
const dumpBtn = p => p.hand.length >= HAND ? `<button class="lk" data-a="dump" data-k="dump">${rich('Scarta tutta la mano prendendo 1 D')}</button>` : '';

const TAGS = { noF: 'Eviti il prossimo F', noD: 'Eviti il prossimo D', fToD: 'Il prossimo F diventa D', dbl: 'Il prossimo F raddoppia', twoF: 'Scarti 3 F invece di 1', plusF: 'Scarti 1 F in più', xF: 'La prossima presa costa 1 F in più', fast: 'La prossima carta sblocca 2 abilità', corto: 'Niente rilanci nel prossimo turno' };
const tags = p => { const t = Object.keys(TAGS).filter(k => p.st[k]).map(k => `<span>${rich(TAGS[k])}${p.st[k] > 1 ? ' ×' + p.st[k] : ''}</span>`); return t.length ? `<div class="tags">${t.join('')}</div>` : ''; };
const winNow = p => g.cur === p ? (acting() ? pend.req.phase : g.S.phase) : 'O';
const sins = p => `<div class="sins"><section><p><b>${p.F}</b> veniali. ${g.S.opt.limF ? `Oltre ${g.S.opt.limF}, a fine turno, sei fuori.` : 'Nessun limite.'}</p><div>${use('ven').repeat(Math.max(0, p.F))}</div></section><section><p><b>${p.D}</b> capitali. ${g.S.opt.limD ? `Oltre ${g.S.opt.limD} sei fuori.` : 'Nessun limite.'}</p><div>${use('cap').repeat(Math.max(0, p.D))}</div></section></div>`;
const handRow = p => `<div class="hand">${p.hand.map(h => `<button class="hc${g.usable(p, h, winNow(p), {}) && !g.S.over ? ' ok' : ''}" data-a="hand" data-v="${h.uid}" data-p="${p.id}" data-k="h${h.uid}">${Carte.arte(h.n, 'h' + h.uid)}${seq(h.n)}${scritta(h.n)}</button>`).join('')}${'<div class="hc no">Posto libero</div>'.repeat(Math.max(0, g.handMax(p) - p.hand.length))}</div>`;
const mine = p => `<section><h2>I peccati di ${esc(p.name)}</h2>${sins(p)}${tags(p)}</section><section><h2>Carte in mano</h2>${handRow(p)}</section><section><h2>Abilità</h2><p style="color:var(--pale);margin-top:4px">${abil ? '' : 'Tocca un cerchio per leggere cosa fa.'}</p>${abil ? abilText(abil) : ''}${tree(p)}</section>`;

/* ---------- finestre ---------- */
const sh = $('sheet');
function open(html, req) { sheetReq = !!req; q('#sheet>div').innerHTML = html; if (!sh.open) sh.showModal(); sh.focus(); sh.scrollTop = 0; }
function close() { sheetReq = false; if (sh.open) sh.close(); }
sh.addEventListener('cancel', e => { if (!sheetReq) return; e.preventDefault(); if (pend && !pend.req.must && ['react', 'pick', 'multi'].includes(pend.req.kind)) answer(null); });
sh.addEventListener('click', e => { if (e.target === sh && !sheetReq) close(); });
const closeBtn = '<button class="b" data-a="close">Chiudi</button>';

function answer(v) { const p = pend; if (!p) return; pend = null; if (p.req.kind !== 'act') close(); sel.dice = []; p.res(v); if (ospite) render(); }

const optIcon = o => o.die ? die(o.die.v, COL[o.die.p], o.die.v === o.die.b) : o.pl != null ? monk(o.pl) : o.n ? mini(o.n) : o.market ? mini(g.card(o.market).n) : o.ab ? `<span class="ic">${o.ab}</span>` : '';
const nomeDi = o => { const n = o.n || (o.market ? (g.card(o.market) || {}).n : 0); return CARDS[n] ? `<b>${esc(Carte.nome(n))}</b>` : ''; };
const optBtn = (o, i, extra) => `<button class="opt" data-a="opt" data-i="${i}" ${extra || ''}>${optIcon(o)}<span>${o.html || nomeDi(o) + rich(o.label)}</span></button>`;
function showReq() {
  const { p, req } = pend, x = req.ctx || {}, by = x.by != null ? esc(g.pl(x.by).name) : '';
  if (req.kind === 'react') {
    const cn = x.n || (req.trigger === 'oppkeep' ? x.card : 0), n = CARDS[cn] ? '«' + esc(Carte.nome(cn)) + '»' : '', vista = CARDS[cn] && ['played', 'after', 'oppkeep'].includes(req.trigger) ? `<div class="contro">${mini(cn)}<p>${rich(CARDS[cn].text)}.</p></div>` : '';
    const why = { solve: `${by} sta per risolvere una carta con ${x.n} dadi.`, mysolve: x.D || x.F ? `Per gli avversari presenti prenderesti ${rich(penText(x.D, x.F))}.` : 'Sulla carta che risolvi ci sono dadi avversari.', success: `${by} ha appena scartato un segnalino ${rich(x.tok || '')}.`, reroll: `${by} vuole rilanciare ${x.dice && x.dice.length > 1 ? x.dice.length + ' dadi' : 'un dado'}.`, assign: `${by} ha finito i lanci.`, played: `${by} sta giocando ${n}.`, after: `${by} ha appena giocato ${n}.`, oppkeep: `${by} sta per prendere in mano la carta che ha risolto: ${n}.` }[req.trigger];
    return open(`<h2>${esc(p.name)}, vuoi intervenire?</h2><p>${why}</p>${vista}${['assign', 'reroll'].includes(req.trigger) ? diceRow(g.pl(x.by), false) : ''}<div class="opts">${req.cards.map(u => { const h = p.hand.find(k => k.uid === u); return `<button class="opt" data-a="ans" data-v="${u}">${mini(h.n)}<span><b>${esc(Carte.nome(h.n))}</b>${rich(CARDS[h.n].text)}</span></button>`; }).join('')}</div><button class="b" data-a="ans" data-v="">Lascia correre</button>`, 1);
  }
  if (req.kind === 'pick') return open(`<h2>${esc(req.title)}</h2>${p !== g.cur ? `<p>Sceglie ${esc(p.name)}.</p>` : ''}<div class="opts">${req.options.map((o, i) => optBtn(o, i)).join('')}</div>${req.must ? '' : '<button class="b" data-a="ans" data-v="">Annulla</button>'}`, 1);
  if (req.kind === 'use') {
    const tiene = req.options.some(o => o.id === 'keep');
    return open(`<h2>${req.doppia ? 'Una seconda abilità' : req.insieme ? 'Abilità e carta insieme' : 'Conservi o scarti la carta?'}</h2><p>${req.tok ? `Hai scartato ${rich('1 ' + req.tok + '.')} ` : ''}${req.doppia ? 'La carta che avevi giocato te ne fa sbloccare un\'altra.' : req.insieme ? `Sblocchi un'abilità e tieni anche la carta «${esc(Carte.nome(req.card))}».` : tiene ? '' : 'La mano è piena: non puoi conservarla.'}</p><div class="opts">${req.options.map((o, i) => optBtn({ ...o, html: o.ab ? `<b>${req.insieme || req.doppia ? 'Sblocca' : 'Scartala e sblocca'} «${ABIL[o.ab][1]}»</b>${rich(ABIL[o.ab][2])}` : o.id === 'keep' ? `<b>Conservala in mano</b>${rich(CARDS[req.card].text)}` : `<b>Scartala e basta</b>${req.extra ? 'Togli comunque un altro segnalino a scelta.' : 'Nessuna abilità.'}`, n: o.id === 'keep' ? req.card : null }, i)).join('')}</div>`, 1);
  }
  if (req.kind === 'multi') return open(`<h2>${esc(req.title)}</h2><div class="opts">${req.options.map((o, i) => `<button class="opt" data-a="tog" data-i="${i}" aria-pressed="${pickd.includes(o.id)}">${optIcon(o)}<span>${nomeDi(o)}${rich(o.label)}</span></button>`).join('')}</div><button class="b go" data-a="multi"${pickd.length ? '' : ' disabled'}>${req.fare || 'Rilancia'} ${pickd.length || ''}</button><button class="b" data-a="ans" data-v="">Annulla</button>`, 1);
}

function cardSheet(p, h) {
  const now = g.usable(p, h, winNow(p), {}) && !g.S.over && qui(p), free = !pend || acting();
  const why = !g.ready(h) ? 'Potrai giocarla dal prossimo turno.' : p.plays >= p.max && ![8, 32].includes(h.n) && !h.fast ? 'Hai già giocato la carta di questo turno: potrai usarla dal prossimo.' : now ? '' : 'Adesso non è il momento giusto.';
  open(`${cartone(h.n)}<h2 class="vh">${esc(Carte.nome(h.n))}</h2><p>${rich(CARDS[h.n].text)}.</p><p class="sub">${WHEN(h.n)} ${why}</p>${now && free ? `<button class="b go" data-a="play" data-v="${h.uid}" data-p="${p.id}">Gioca ora</button>` : ''}${closeBtn}`);
}
function tableSheet(c) {
  const v = CARDS[c.n].v, on = g.pawnsOn(c), dice = c.slots.filter(Boolean);
  open(`${cartone(c.n)}<h2 class="vh">${esc(Carte.nome(c.n))}</h2><p>${rich(CARDS[c.n].text)}.</p><p class="sub">${WHEN(c.n)}</p><p>${on.length ? 'Pedine: ' + esc(list(on.map(p => p.name))) + '. ' : 'Nessuna pedina. '}${dice.length ? 'Dadi riposti: ' + esc(list(g.S.players.map(p => [p.name, dice.filter(s => s.p === p.id).length]).filter(x => x[1]).map(x => x[1] + ' di ' + x[0]))) + '.' : 'Nessun dado riposto.'}</p>${closeBtn}`);
}
function playerSheet(p) {
  const hot = qui(p) && p.id !== me;
  open(`<h2>${esc(p.name)}</h2>${sins(p)}<p>${plural(p.hand.length, 'carta', 'carte')} in mano, ${plural(p.dice.filter(d => d.loc !== 'stock').length, 'dado', 'dadi')} in gioco.</p>${tags(p)}${hot && p.hand.length ? `<button class="b" data-a="peek" data-v="${p.id}">Mostra la mano di ${esc(p.name)}</button>` : ''}${tree(p)}${closeBtn}`);
}
const RULES = `<h2>Come si gioca</h2><div class="rules">
<p>Parti con 4 peccati veniali (F, facili) e 3 capitali (D, difficili). Quando un frate resta senza segnalini si completa il giro, così tutti giocano gli stessi turni: vince chi è a zero alla fine del giro.</p>
<h3>I dadi</h3><p>Ogni dado si blocca su una faccia diversa, da 1 a 6. Tutti cominciano con gli stessi quattro: quelli che si bloccano su 3, 4, 5 e 6. Gli altri due aspettano sulla plancia: quello dell'1 arriva con l'abilità 6, quello del 2 con l'abilità 7. Per questo i valori alti sono più difficili, e li hanno le carte più forti: più una carta pesa sulla partita, più sono alti i suoi numeri.</p>
<h3>Il tuo turno</h3><ol>
<li>Scegli una carta e mandaci la pedina. Se hai già dadi su una carta puoi restare e continuare.</li>
<li>Lancia i dadi della riserva. Hai 3 rilanci. Il primo è gratis, con un dado. Il secondo e il terzo costano 1 F l'uno, ma rilanci insieme tutti i dadi che vuoi.</li>
<li>Ogni dado ha una faccia che lo blocca, segnata con la ✕: non vale, e si rilancia solo con l'abilità 2, usando il rilancio gratis. Con 1 o 2 dadi bloccati prendi 1 F, con 3 o più 1 D.</li>
<li>I dadi che corrispondono vanno sulla carta. Se due dadi hanno lo stesso valore scegli tu quale riporre. Puoi trattenerne uno pagando 3 F.</li>
<li>Con la fila inferiore completa (3 dadi) scarti 1 F. Con tutte e due le file (5 dadi) scarti 1 D, o 1 F se non hai più D. La fila superiore è chiusa per chi non ha sbloccato l'abilità 5. Chi ha sia la 5 sia la 7 può prendere 2 F e far valere 3 dadi come 5, ma senza il segnalino in più dell'abilità 10.</li>
<li>Dopo aver scartato il segnalino sblocchi un'abilità e prendi in mano la carta, per giocarne l'effetto. La prima abilità è nella base della plancia, da 1 a 4; le altre devono essere collegate a quelle che hai. In mano tieni 3 carte, o 5 con l'abilità 8: se non c'è posto, la carta va negli scarti.</li>
<li>Una carta conservata si gioca dal turno dopo, anche in quello altrui: una per turno. Giocarla non esaurisce il turno.</li></ol>
<h3>Annulla</h3><p>Il tasto accanto al nome torna indietro di una mossa. Non vale per i lanci, per le carte pescate e per le mosse che hanno toccato un avversario.</p>
<h3>Avversari sulla stessa carta</h3><p>Puoi sfruttare i loro dadi, ma chi risolve prende 1 F se sulla carta ci sono dadi avversari, quanti che siano, e 1 D per ogni pedina avversaria.</p>
<h3>Ostacolare un altro</h3><p>Le carte 8, 13, 14 e 16 spostano o tolgono pedine e dadi altrui, e possono fermare chi sta per risolvere. Nel tuo turno sono gratis; se le giochi nel turno di un altro prendi 1 D.</p>
<h3>Fine turno</h3><p>Con più di 9 F puoi scambiarne 4 con 1 D: la pedina torna sulla plancia. È una scelta. Con più di 12 F o più di 6 D sei fuori: sul tavolo c'è una carta in meno e, se avevi sigillato una carta con la 54, il sigillo si toglie.</p>
<h3>In due giocatori</h3><p>Sul tavolo ci sono 3 carte invece di 2, così c'è più scelta. In più giocatori ce n'è una a testa.</p>
<h3>Parità</h3><p>Se alla fine del giro sono a zero in più di uno, vince chi ha meno abilità, poi chi ha meno carte in mano.</p>
<h3>Le dieci abilità</h3><dl>${Object.keys(ABIL).map(k => `<div><dt>${k}. ${ABIL[k][0]}: ${ABIL[k][1]}</dt><dd>${ABIL[k][2]}</dd></div>`).join('')}</dl>
<h3>Regole opzionali</h3><p>Si scelgono prima di cominciare. Si possono togliere, una per una: abilità e carta insieme, rilanci a pagamento, 1 F in tutto per i dadi avversari, giro completo, prima abilità nella base, abilità 10 dopo altre 4, 1 D a chi ostacola un altro nel suo turno. Si possono aggiungere: una carta in più o in meno sul tavolo, limiti di veniali e capitali, scambio con 3 o 4 F, attesa in due giocatori, un F scartato da dare a un avversario con l'abilità 5, valori bloccati utilizzabili.</p>
<h3>Punti interpretati</h3><p>Dove il regolamento lascia spazio, questa versione fa così.</p><ul>
<li>Nessun dado bloccato: nessuna penalità.</li>
<li>Le plance sono uguali per tutti.</li>
<li>Le caselle sono numerate dal basso e da sinistra a destra. Si sale in tre step lungo i 22 sentieri dell'albero: la base (1-4), dove si prende la prima, il centro (5-7) e la cima (8-10). La 8, la 9 e la 10 vogliono una carta da 5 dadi, o da 3 con le abilità 5 e 7 insieme, e la 10 anche altre 4 abilità già sbloccate.</li>
<li>Il ±1 vale una volta per turno, mai su un dado bloccato né verso la sua faccia bloccata.</li>
<li>Ogni riquadro ospita un solo dado, di chiunque sia.</li>
<li>La carta 8, la carta 32 e il jolly non contano nel limite di una carta per turno. Di jolly se ne usa uno per risoluzione.</li>
<li>La riserva è di 12 F per giocatore. Quando finisce si prendono D.</li></ul>
<h3>Le ${Object.keys(CARDS).length} carte</h3><dl>${Object.values(CARDS).map(c => `<div><dt>${c.n}. ${c.v.join('-')}</dt><dd>${c.text}</dd></div>`).join('')}</dl></div>`;
const rulesHtml = () => RULES.replace(/(^|>)([^<]+)/g, (m, a, b) => a + rich(b.replace(/&#39;/g, "'")));

/* ---------- collegamento col motore ---------- */
const firma = (S, i) => JSON.stringify(S.players.filter(q => q.id !== i).map(q => [q.F, q.D, q.ab, q.hand.length, q.pos, q.out, q.st, q.dice.map(d => d.loc)]));
let passi = []; /* le mosse che si possono annullare */
/* Mostra una richiesta su questo schermo, che venga dal motore o dal tavolo a distanza. */
function mostra(p, req, res) {
  skip = false; pickd = []; pend = { p, req, res };
  if (req.kind !== 'act') { render(); showReq(); return; }
  sel.dice = [];
  if (req.phase === 'P') { const c = g.card(p.pos); if (!g.card(sel.card) || sel.own !== g.S.turnNo) sel.card = c ? c.uid : (g.S.market.find(m => m.slots.some(s => s && s.p === p.id)) || {}).uid || null; sel.own = g.S.turnNo; }
  render(); $('live').textContent = q('#tray h2').textContent;
  if (req.phase === 'R' && p.t.rr === 3) { const e = q(`[data-k="c${p.pos}"]`); if (e) e.scrollIntoView({ block: 'nearest' }); }
}
/* Suoni e animazioni di un momento della partita, senza attese. */
let giroVisto = null;
function effetti(kind, ms) {
  const S = g.S;
  if (kind === 'turn') { delta = {}; abil = null; clima();
    if (qui(g.cur)) { render(); snd('turno'); if (S.players.filter(p => qui(p) && !p.out).length === 1 && S.turnNo > 1) Moto.centro('Tocca a te', 'ribbon', 1300); const r = $('table').getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .6) $('folk').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return; } }
  render();
  if (S.ultimo != null && !S.over && giroVisto !== S.ultimo) { Moto.centro('Ultimo giro', 'ribbon', 1500); snd('turno'); } giroVisto = S.ultimo != null ? S.ultimo : null;
  if (kind === 'roll') Moto.rotola();
  if (kind === 'card' && S.fx && S.fx.play) { snd('carta'); Moto.centro(`${cartone(S.fx.play)}<span class="da">Giocata da ${esc(g.pl(S.fx.by).name)}</span>`, 'giocata', ms * [1.5, 1, 0.6][cfg.pace] + 250); }
  if (kind === 'out') { Suono.annuncio('condanna'); snd('capitale'); Moto.scossa($('cards')); Moto.centro(`${use('cap')}<b>${esc(g.cur.name)} è dannato</b><span>Troppi peccati.</span>`, 'medal', 1700); }
  { const l = S.log[S.log.length - 1]; if (l && l.t !== sentito && /^(nega il|annulla la)/.test(l.t)) snd('negato'); sentito = l && l.t; }
  if (kind === 'over' && guida.esito()) return;
  if (kind === 'over') { skip = false; setTimeout(() => g && g.S.over && over(), 500); return; }
  if (!qui(g.cur) || kind === 'card') $('live').textContent = q('#tray p') ? q('#tray p').textContent : '';
}
const ui = {
  ask(p, req) {
    if (p.ai) return Promise.resolve(guida.attiva() ? guida.avversario(req) : think(g, p, req));
    const S = g.S, atto = req.kind === 'act'; let s, f;
    if (p !== g.cur) passi = [];
    if (S.corr && p.id !== io) return Promise.resolve(null);
    if (atto) {
      s = JSON.stringify(S); f = firma(S, p.id); passi = passi.filter(x => x.chi === p.id && x.f === f);
      if (passi.length && passi[passi.length - 1].s === s) passi.pop();
      req.undo = passi.length; this.salva(S);
    }
    return new Promise(res => {
      const fine = v => { if (atto) { if (v.a === 'undo') return annulla(); if (v.a !== 'end') passi.push({ s, f, chi: p.id }); } res(v); };
      if (p.rem && !S.corr) { pend = null; att = { id: ++rid, p, req, res: fine }; render(); diffondi('ask', 0); return; }
      if (S.cod) { att = null; diffondi('ask', 0); }
      mostra(p, req, fine);
    });
  },
  async show(kind, ms) {
    const S = g.S; att = null;
    if (S.cod) diffondi(kind, ms);
    effetti(kind, ms);
    if (kind === 'over') return;
    if (kind === 'turn' && qui(g.cur)) { if (S.players.filter(p => qui(p) && !p.out).length > 1) { open(`<h2>Tocca a ${esc(g.cur.name)}</h2><p>Passa lo schermo, poi comincia.</p><button class="b go" data-a="ready">Comincia il turno</button>`, 1); await new Promise(r => { wake = r; }); } return; }
    if (!g.cur.ai && kind === 'place' && Moto.on()) ms = 820;
    if (!g.cur.ai && kind === 'roll' && Moto.on()) ms = 1350;
    const f = skip ? 0 : !g.cur.ai && kind !== 'card' ? 0.55 : [1.7, 1, 0.45][cfg.pace];
    if (ms * f > 0) await pause(ms * f);
  },
  tick(p, f, d) { if (!skip && (f || d)) Moto.peccati(p.id, f, d); const x = delta[p.id] = delta[p.id] || [0, 0]; x[0] += f; x[1] += d; },
  caso() { passi = []; },
  salva(S) { if (guida.attiva()) return; snap = S ? JSON.parse(JSON.stringify(S)) : null; if (snap && snap.corr) snap.io = io; mem.set(KEY, snap); },
  save(S) { passi = []; if (!S && g && g.S.corr) S = null; this.salva(S); },
  /* Partita per messaggio: quando tocca a un altro, qui ci si ferma e si passa il codice. */
  ferma(p) { if (guida.ferma()) { render(); return true; } if (!g.S.corr || p.ai || p.id === io) return false; this.salva(g.S); render(); consegna(p); return true; }
};
/* Annulla: si riparte dalla copia fatta prima della mossa. */
function annulla() {
  const x = passi.pop(); if (!x) return;
  g.dead = true; pend = att = null; close(); delta = {}; abPrima = conti = null;
  g = new Game(ui); g.load(JSON.parse(x.s)); if (guida.attiva()) guida.aggancia(g); snd('carta'); g.run();
}

/* ---------- gioco a distanza ---------- */
const leggera = (S, mazzo) => { const o = Object.assign({}, S, { log: S.log.slice(-14) }); if (!mazzo) { o.mazzo = S.deck.length; o.deck = []; } return o; };
function diffondi(kind, ms) { const posti = {}; g.S.players.forEach(p => { if (p.cid) posti[p.cid] = p.id; }); Rete.manda({ k: 'gioco', kind, ms, S: leggera(g.S), posti, q: att ? { id: att.id, p: att.p.id, req: att.req } : null }); }
/* Le risposte arrivano da fuori: si accetta solo ciò che la domanda prevede. */
function valida(req, v) {
  if (req.kind === 'act') { if (!v || typeof v !== 'object' || !['place', 'dump', 'play', 'reroll', 'mod', 'hold', 'prefer', 'done', 'solve', 'end', 'undo'].includes(v.a)) return; const o = { a: v.a }; for (const k of ['card', 'uid', 'die', 'd', 'n', 'joker', 'c5']) if (v[k] != null) { if (!Number.isInteger(v[k])) return; o[k] = v[k]; } if (v.a === 'reroll') { if (!Array.isArray(v.dice)) return; o.dice = v.dice.filter(Number.isInteger).slice(0, 6); } return o; }
  if (req.kind === 'react') return v === null || req.cards.includes(v) ? v : undefined;
  if (req.kind === 'multi') return v === null ? v : Array.isArray(v) ? v.filter(x => req.options.some(o => o.id === x)) : undefined;
  return v === null && !req.must && req.kind === 'pick' ? null : req.options.some(o => o.id === v) ? v : undefined;
}
const ultimoIntr = {};
const linea = ok => { $('linea').hidden = ok; };
const daLontano = {
  ospiti() { if (sala) salaOste(); else if (g && att) render(); if (!sala && g && g.S.cod) riprendiPosti(); },
  risposta(cid, id, v) { if (!att || att.id !== id || att.p.cid !== cid) return; const w = valida(att.req, v); if (w === undefined) return; const r = att.res; att = null; r(w); },
  intr(cid, n, uid) { if (ultimoIntr[cid] === n) return; const primo = ultimoIntr[cid] === undefined; ultimoIntr[cid] = n; const p = g && g.S.players.find(x => x.cid === cid); if (!p || primo && !g) return;
    const m = { a: 'intrude', p: p.id, uid }; if (acting()) answer(m); else if (att && att.req.kind === 'act') { const r = att.res; att = null; r(m); } else g.queue.push({ p: p.id, uid }); },
  persa() { if (g && g.S.cod) open(`<h2>Collegamento perso</h2><p>Il tavolo a distanza non risponde più. La partita è salvata qui: ricarica la pagina e tocca «Riprendi la partita».</p>${closeBtn}`); }
};
/* Chi rientra con un altro telefono riprende un posto rimasto vuoto. */
function riprendiPosti() { const presi = g.S.players.map(p => p.cid); for (const [cid, o] of Rete.ospiti()) if (!presi.includes(cid)) { const l = g.S.players.filter(p => p.rem && !p.out && !Rete.presente(p.cid)), p = l.find(x => x.name === o.nome) || l[0]; if (p) { p.cid = cid; presi.push(cid); diffondi('ask', 0); render(); } } }
let sala = null; /* { cod, posti: [cid per ogni posto] } */
const invito = () => 'Vieni al mio tavolo di Penitenziagite! ' + (Rete.web && Rete.PAGINA ? `Apri ${Rete.PAGINA}#${Rete.c()}` : `Apri ${Rete.PAGINA || 'la pagina del gioco'} , tocca «Gioca online» e scrivi ${Rete.c()}`);
const CHI = Rete.web ? 'Non serve nessun account. Chi ha aperto il tavolo deve tenere la pagina aperta fino alla fine.' : 'Da questa pagina il tavolo dal vivo funziona solo con le persone invitate per nome da «Condividi», che devono essere entrate in Claude. Chi apre il link pubblico non può sedersi: con loro usa la partita per messaggio.';
function salaOste() {
  const o = Rete.ospiti(), P = sala.posti; for (const i in P) if (P[i] && !o.has(P[i])) P[i] = null;
  for (const cid of o.keys()) if (!Object.values(P).includes(cid)) { const i = Object.keys(P).find(i => !P[i]); if (i != null) P[i] = cid; }
  const nomi = Object.fromEntries(Object.keys(P).map(i => [i, P[i] ? o.get(P[i]).nome || cfg.names[i] : null])), manca = Object.values(P).some(x => !x); sala.nomi = nomi;
  Rete.manda({ k: 'sala', posti: Object.fromEntries(Object.entries(P).filter(x => x[1]).map(([i, c]) => [c, +i])), nomi: cfg.names.slice(0, cfg.n).map((n, i) => ({ nome: nomi[i] || n })) });
  open(`<h2>Il tuo tavolo</h2><p>${Rete.web && Rete.PAGINA ? 'Manda l\'invito: chi lo apre arriva a questo tavolo. In alternativa può toccare «Gioca online» e scrivere:' : 'Chi gioca da lontano apre la pagina, tocca «Gioca online» e scrive:'}</p><p class="cod">${Rete.c()}</p><button class="b" data-a="${navigator.share ? 'invita' : 'copia'}" data-v="invito">${navigator.share ? 'Manda l\'invito' : 'Copia l\'invito'}</button><ul class="rank">${Object.keys(P).map(i => `<li>${monk(+i)}<span><b>${esc(nomi[i] || cfg.names[i])}</b></span><span>${P[i] ? 'Al tavolo' : 'In attesa'}</span></li>`).join('')}</ul><p class="sub">${CHI}</p><button class="b go" data-a="parti">${manca ? 'Comincia: i posti vuoti vanno al computer' : 'Comincia la partita'}</button><button class="b" data-a="home">Annulla</button>`, 1);
}
const daOspite = {
  stato(b) {
    const mio = b.posti && b.posti[Rete.io];
    if (b.k === 'sala') { if (g) { g.dead = true; g = null; $('game').hidden = true; $('start').hidden = false; } ospite.me = mio; return open(`<h2>Tavolo ${esc(Rete.c())}</h2><p>${mio == null ? 'I posti a distanza sono tutti occupati. Se se ne libera uno entri da solo.' : 'Hai preso posto. Aspetta che la partita cominci.'}</p><ul class="rank">${b.nomi.map((n, i) => `<li>${monk(i)}<span><b>${esc(n.nome)}</b></span><span>${i === mio ? 'Tu' : ''}</span></li>`).join('')}</ul><button class="b" data-a="home">Lascia il tavolo</button>`, 1); }
    if (b.k !== 'gioco') return;
    const S = b.S; S.deck = Array(Math.min(60, S.mazzo | 0)).fill(1); if (!Array.isArray(S.players) || S.players.length > 6 || S.players.some((p, i) => p.id !== i) || S.market.some(c => !CARDS[c.n])) return;
    const primo = !g; if (primo) { close(); tavola(); g = new Game(ui); }
    const prima = g.S; g.S = S; if (prima && prima.over && !S.over) { close(); ospite.q = 0; } ospite.me = mio == null ? -1 : mio; me = Math.max(0, ospite.me);
    if (prima) S.players.forEach((p, i) => { const f = p.F - prima.players[i].F, d = p.D - prima.players[i].D; if (f || d) ui.tick(p, f, d); });
    if (b.q && b.q.p === ospite.me) { if (ospite.q !== b.q.id || !pend) { ospite.q = b.q.id; mostra(g.pl(ospite.me), b.q.req, v => Rete.rispondi(b.q.id, v)); } return; }
    if (pend) { pend = null; if (sheetReq) close(); }
    if (primo) clima(); if (b.kind === 'ask') render(); else effetti(b.kind, b.ms);
  },
  linea,
  persa(e) { linea(true); open(`<h2>${e && e.code === 'chiuso' ? 'Il tavolo è chiuso' : 'Collegamento perso'}</h2><p>${e && e.code === 'chiuso' ? 'Chi lo aveva aperto ha lasciato la partita.' : 'Non sei più collegato al tavolo. Ricarica la pagina e rientra con lo stesso codice.'}</p><button class="b go" data-a="home">Torna all'inizio</button>`, 1); }
};
const msgCodice = (c, p) => `Penitenziagite! ${p ? 'Tocca a ' + p.name : 'Partita finita'}. Apri ${Rete.PAGINA || 'la pagina del gioco'} , tocca «Gioca online» e incolla questo messaggio.\nPNT${c}`;
let daCopiare = '';
async function consegna(p) {
  daCopiare = msgCodice(await Rete.chiudiCodice(leggera(g.S, 1)), p);
  open(`<h2>${p ? 'Tocca a ' + esc(p.name) : 'Manda il risultato'}</h2><p>Copia il messaggio e mandaglielo${p ? ', per esempio su WhatsApp. Quando ti risponde, tocca «Gioca online» nella pagina iniziale e incolla il suo' : ' agli altri'}.</p><textarea readonly rows="4" id="testo" aria-label="Messaggio da mandare">${esc(daCopiare)}</textarea><button class="b go" data-a="copia" data-v="codice">Copia il messaggio</button><button class="b" data-a="codice">Ho ricevuto un codice</button><button class="lk" data-a="close">Guarda il tavolo</button>`);
}
async function usaCodice(t) {
  t = t.replace(/^.*#(?=[A-Za-z]{4}\s*$)/s, ''); const m = t.match(/PNT([01]\.[\w-]+)/), err = x => { $('errc').textContent = x; };
  if (m) { try { const S = await Rete.apriCodice(m[1]); if (!S.corr || !Array.isArray(S.players) || S.players.length < 2 || S.players.length > 6 || S.players.some((p, i) => p.id !== i || p.dice.length !== 6)) throw 0; io = S.cur; begin(S); } catch (e) { err('Questo codice non è completo o non è valido. Copia di nuovo tutto il messaggio.'); } return; }
  const c = t.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) return err('Scrivi le 4 lettere del tavolo, oppure incolla tutto il messaggio che hai ricevuto.');
  err('Mi collego al tavolo…'); const bt = q('[data-a="usa"]'); if (bt) bt.disabled = true;
  try { ospite = { me: -1, q: 0 }; const n = $('nomec').value.trim() || 'Ospite'; mem.set('penitenziagite.nome', n); if (g) { g.dead = true; g = null; } await Rete.entra(c, n, daOspite); mem.set('penitenziagite.tavolo', c); open(`<h2>Tavolo ${c}</h2><p>Sei collegato. Aspetto notizie da chi ha aperto il tavolo.</p><button class="b" data-a="home">Lascia il tavolo</button>`, 1); }
  catch (e) { ospite = null; if (bt) bt.disabled = false; if ($('errc')) err(!Rete.web ? 'Non riesco a collegarmi. Per il tavolo dal vivo devi essere entrato in Claude e invitato per nome a questa pagina. In alternativa chiedi una partita per messaggio.' : e.tipo === 'peer-unavailable' ? 'Non trovo questo tavolo. Controlla le lettere e che chi l\'ha aperto abbia ancora la pagina aperta.' : 'Non riesco a collegarmi. Controlla la connessione, o prova a passare dal Wi-Fi alla rete del telefono, e riprova.'); }
}

let sentito = null;
/* Quando qualcuno è a un passo dall'assoluzione, o dalla dannazione, entra il tamburo. */
function clima() { if (g && !g.S.over) Suono.scena(g.alive().some(p => p.F + p.D <= 3 || p.D >= 6) ? 'giudizio' : 'gioco'); }
/* Partite finite su questo dispositivo: con almeno un'altra persona, o solo contro il computer.
   Una partita finita si può riaprire: l'impronta evita di contarla due volte. */
const conteggi = () => { const c = mem.get(CONTI) || {}, n = x => Number.isInteger(x) && x > 0 ? x : 0; return { g: n(c.g), c: n(c.c), viste: Array.isArray(c.viste) ? c.viste : [] }; };
function segnaPartita(S) {
  const umani = S.umani || S.players.filter(p => !p.ai).length; if (!umani || !S.players.some(qui)) return;
  const c = conteggi(), sigla = JSON.stringify([S.turnNo, S.over.win, S.market.map(m => m.n), S.deck.length || S.mazzo, S.players.map(p => [p.name, p.turns, p.F, p.D])]); if (c.viste.includes(sigla)) return;
  c[umani > 1 ? 'g' : 'c']++; c.viste = [sigla, ...c.viste].slice(0, 12); mem.set(CONTI, c);
}
const contatori = () => { const c = conteggi(), t = (n, a) => `<div><b>${n}</b><span>${a}</span></div>`; return `<div class="conti" role="group" aria-label="Partite finite su questo dispositivo">${t(c.g, 'contro giocatori')}${t(c.c, 'contro il computer')}</div><p class="sub">Partite finite su questo dispositivo</p>`; };
function over() {
  segnaPartita(g.S);
  const S = g.S, w = g.pl(S.over.win), r = [...S.players].sort((a, b) => (b === w) - (a === w) || a.out - b.out || (a.F + a.D * 2) - (b.F + b.D * 2));
  Suono.scena('fine'); Suono.annuncio(qui(w) || !S.players.some(qui) ? 'vittoria' : 'condanna'); abPrima = null;
  open(`<div class="win" style="margin:-18px -16px 0"><svg class="rays" viewBox="-100 -100 200 200" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<path fill="#f5c02e" transform="rotate(${i * 30})" d="M0 0-9-100H9Z"/>`).join('')}</svg>${Array.from({ length: 14 }, (_, i) => Moto.STELLA.replace('<svg', `<svg class="pio" style="left:${(i * 37 + 4) % 97}%;animation-delay:-${(i * 0.73 % 3.4).toFixed(2)}s"`)).join('')}<h2>${esc(w.name)} è assolto</h2><p>${esc(S.over.why)}</p>${monk(w.id).replace('<svg', '<svg class="asc"')}</div><ul class="rank">${r.map(p => `<li>${monk(p.id)}<span><b>${esc(p.name)}</b><br>${plural(Object.keys(p.ab).length, 'abilità', 'abilità')}, ${plural(p.turns, 'turno', 'turni')}</span><span>${p.out ? 'Fuori' : `${p.F} ${rich('F')} ${p.D} ${rich('D')}`}</span></li>`).join('')}</ul>${contatori()}${S.corr ? '<button class="b go" data-a="esito">Manda il risultato</button>' : ospite ? '' : '<button class="b go" data-a="again">Rivincita</button>'}<button class="b" data-a="home">${ospite || S.corr ? "Torna all'inizio" : 'Cambia giocatori'}</button><button class="lk" data-a="close">Guarda il tavolo</button>`);
}
function tavola() {
  sel = { card: null, dice: [] }; delta = {}; skip = false; abil = null; abPrima = conti = null; Moto.vuota(); $('cards').innerHTML = $('folk').innerHTML = q('#tray>div').innerHTML = '';
  $('start').hidden = true; $('game').hidden = false; scrollTo(0, 0);
}
function begin(S, mod) {
  if (g) { g.dead = true; pend = null; }
  close(); tavola(); passi = []; att = null;
  const n = cfg.n, posti = sala && sala.posti; if (posti) mod = 'vivo';
  g = new Game(ui);
  if (S) g.load(JSON.parse(JSON.stringify(S)));
  else {
    g.setup(cfg.names.slice(0, n).map((x, i) => { const via = cfg.tipo[i] === 'via', cid = posti && posti[i]; return { name: posti && sala.nomi[i] || x.trim() || NAMES[i], liv: cfg.tipo[i] === 'esp' ? 1 : 0, ai: cfg.tipo[i] === 'pc' || cfg.tipo[i] === 'esp' || (via && (mod === 'vivo' ? !cid : mod !== 'messaggio')), rem: via }; }), cfg.opt);
    g.S.umani = g.S.players.filter(p => !p.ai).length;
    if (mod === 'vivo') { g.S.cod = Rete.c(); g.S.players.forEach((p, i) => { p.rem = !p.ai && !!posti[i]; if (p.rem) p.cid = posti[i]; }); }
    if (mod === 'messaggio') { g.S.corr = true; io = (g.S.players.find(p => !p.ai && !p.rem) || g.pl(0)).id; g.S.cur = io; }
  }
  sala = null; me = (g.S.players.find(qui) || g.pl(0)).id; clima();
  if (g.S.over) { render(); over(); return; }
  g.run();
}
/* ---------- tutorial ---------- */
let tornaA = false; /* se il tutorial è partito da dentro una partita, alla fine la si riprende */
const guida = window.Guida({
  g: () => g, pend: () => pend, mem, snd, rich, nome: () => (cfg.names[0] || '').trim() || NAMES[0],
  avvia(S) { if (g) { g.dead = true; pend = null; } close(); tavola(); passi = []; att = null; g = new Game(ui); g.load(S); guida.aggancia(g); me = 0; clima(); render(); g.run(); },
  persa(n) { if (g) g.dead = true; g = pend = null; open(`<h2>Ha vinto Ginepro</h2><p>Capita: i dadi hanno la loro parte. Riprova, e se hai un dubbio tocca «Consiglio».</p><button class="b go" data-a="lezione" data-v="${n}">Riprova la sfida</button><button class="b" data-a="fineguida">Esci dal tutorial</button>`, 1); },
  finito(vinta) { if (g) g.dead = true; pend = null; const c = tornaA && snap; tornaA = false; if (vinta) Suono.annuncio('vittoria'); open(`<h2>${vinta ? 'Hai battuto Ginepro!' : 'Tutorial finito'}</h2><p>${vinta ? 'Sei senza peccati, e pronto per una partita vera.' : 'Ora sai come si gioca.'} Trovi tutti i dettagli in «Come si gioca» e puoi rifare le lezioni quando vuoi.</p><button class="b go" data-a="${c ? 'resume' : 'nuova'}">${c ? 'Torna alla tua partita' : 'Inizia una partita'}</button><button class="b" data-a="home">Torna all'inizio</button>`, 1); }
});
/* Un tavolo online occupa tutti i posti tranne il primo; tornando all'inizio si rimettono le scelte di prima. */
const ricorda = () => { cfg.prima = cfg.prima || { tipo: cfg.tipo.slice(), n: cfg.n }; }, rimetti = () => { if (!cfg.prima) return; cfg.tipo = cfg.prima.tipo; cfg.n = cfg.prima.n; delete cfg.prima; mem.set(CFG, cfg); };
const soloIo = () => { ricorda(); const n = $('nomec').value.trim(); if (n) { mem.set('penitenziagite.nome', n); cfg.names[0] = n; } cfg.n = nOnline; cfg.tipo = cfg.tipo.map((_, i) => i ? 'via' : 'qui'); };
function home() { rimetti(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); linea(true); guida.chiudi(); if (g) g.dead = true; g = null; pend = att = sala = null; ospite = null; passi = []; Rete.chiudi(); close(); $('game').hidden = true; $('start').hidden = false; setup(); scrollTo(0, 0); Moto.vuota(); Suono.scena('soglia'); }

/* ---------- regole opzionali ---------- */
const OPZ = [
  ['carta', 'Abilità e carta insieme', 'Quando risolvi una carta sblocchi un’abilità e tieni anche la carta in mano. Altrimenti scegli una delle due.', [[3, 'Sempre'], [5, 'Con 5 dadi'], [0, 'Mai']], ['', 'abilità e carta insieme solo con 5 dadi', 'abilità o carta']],
  ['paga', 'Secondo e terzo rilancio', 'Il primo di ogni turno è sempre gratis, con un dado.', [[2, '1 F, più dadi'], [1, '1 F, un dado'], [0, 'Gratis']], ['', 'rilanci a pagamento con un dado', 'rilanci tutti gratis']],
  ['quota', 'Dadi avversari', 'Quanto paghi quando risolvi una carta su cui ci sono. Ogni pedina avversaria costa sempre 1 D.', [[1, '1 F in tutto'], [0, 'Gratis'], [5, '1 F l\'uno']], ['', 'dadi avversari gratis', 'dadi avversari a 1 F l\'uno']],
  ['giro', 'Fine della partita', 'Quando qualcuno finisce i segnalini.', [[true, 'A fine giro'], [false, 'Subito']], ['', 'vittoria immediata']],
  ['inizio', 'Prima abilità', 'Da dove si comincia a salire sulla plancia. Le altre devono essere collegate.', [[4, 'Base, da 1 a 4'], [7, 'Da 1 a 7']], ['', 'prima abilità da 1 a 7']],
  ['dieci', 'Abilità 10', 'Quando si può sbloccare, sempre con una carta da 5 dadi.', [[4, 'Dopo altre 4 abilità'], [0, 'Subito']], ['', 'abilità 10 subito']],
  ['intralcio', 'Ostacolare un altro', 'Le carte 8, 13, 14 e 16 spostano o tolgono pedine e dadi altrui. Nel turno di un altro costano 1 D?', [[true, 'Sì'], [false, 'No']], ['', 'ostacolare un altro non costa nulla']],
  ['tavolo', 'Carte sul tavolo', 'Di solito una per giocatore, 3 se si gioca in due.', [[-1, 'Una in meno'], [0, 'Normali'], [1, 'Una in più']], ['una carta in meno', '', 'una carta in più']],
  ['limF', 'Limite di peccati veniali', 'Chi lo supera a fine turno è fuori.', [[12, '12'], [15, '15'], [20, '20'], [0, 'Nessuno']], ['', 'limite 15 F', 'limite 20 F', 'nessun limite di F']],
  ['limD', 'Limite di peccati capitali', 'Chi lo supera a fine turno è fuori.', [[6, '6'], [8, '8'], [10, '10'], [0, 'Nessuno']], ['', 'limite 8 D', 'limite 10 D', 'nessun limite di D']],
  ['cambio', 'Scambio a fine turno', 'Con più di 9 F puoi cambiarne alcuni con 1 D. È sempre una scelta.', [[4, '4 F'], [3, '3 F']], ['', 'scambio con 3 F']],
  ['attesa', 'Attesa in due giocatori', "Sulla carta dell'avversario si sale solo dopo due turni dal suo arrivo.", [[false, 'No'], [true, 'Sì']], ['', 'attesa in due']],
  ['dono', "Veniale all'avversario", "Con l'abilità 5, quando risolvi puoi dare a un avversario uno dei F che scarti, ma non a chi ha già finito i segnalini.", [[false, 'No'], [true, 'Sì']], ['', "un veniale all'avversario"]],
  ['facile', 'Valori bloccati utilizzabili', 'Partita più facile: anche la faccia che blocca un dado risolve le carte.', [[false, 'No'], [true, 'Sì']], ['', 'valori bloccati utilizzabili']]
];
const scelte = () => OPZ.map(([k, , , v, d]) => d[v.findIndex(x => x[0] === cfg.opt[k])]).filter(Boolean);
const optSheet = () => `<h2>Regole opzionali</h2>${OPZ.map(([k, t, d, v]) => `<section class="opz"><h3 id="oz${k}">${t}</h3><p class="sub">${rich(d)}</p><div class="seg" role="group" aria-labelledby="oz${k}">${v.map((x, i) => `<button data-a="opz" data-v="${i}" data-w="${k}" data-k="${k}${i}" aria-pressed="${cfg.opt[k] === x[0]}">${rich(x[1])}</button>`).join('')}</div></section>`).join('')}<button class="b go" data-a="close">Fatto</button><button class="b" data-a="opzbase">Torna alle regole di base</button>`;

/* ---------- schermata iniziale ---------- */
function setup() {
  $('resume').hidden = !snap; if ($('conti')) $('conti').innerHTML = contatori();
  $('count').innerHTML = [2, 3, 4, 5, 6].map(n => `<button type="button" data-a="count" data-v="${n}" aria-pressed="${cfg.n === n}">${n}</button>`).join('');
  $('seats').innerHTML = Array.from({ length: cfg.n }, (_, i) => `<div class="seat">${monk(i)}<input type="text" id="name${i}" maxlength="18" autocomplete="off" aria-label="Nome del giocatore ${i + 1}" value="${esc(cfg.names[i])}"><select id="tipo${i}" aria-label="Chi gioca al posto ${i + 1}">${[['qui', 'Persona'], ['pc', 'Computer'], ['esp', 'Esperto'], ['via', 'A distanza']].map(([v, t]) => `<option value="${v}"${cfg.tipo[i] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`).join('');
  const l = scelte(); $('sceltaopt').innerHTML = l.length ? rich(l.join(', ')) : 'quelle di base';
}
$('setup').addEventListener('input', e => { const t = e.target; if (t.id.startsWith('tipo')) cfg.tipo[+t.id.slice(4)] = t.value; else if (t.id.startsWith('name')) cfg.names[+t.id.slice(4)] = t.value; mem.set(CFG, cfg); });
$('setup').addEventListener('submit', e => { e.preventDefault(); if (cfg.tipo.slice(0, cfg.n).includes('via')) A.distanza(); else begin(); });
$('stars').innerHTML = Array.from({ length: 60 }, (_, i) => { const x = (i * 61.8) % 100, y = (i * 37.7) % 96, r = 2 + (i * 7) % 4; return x > 5 && x < 95 && y > 6 && y < 66 ? '' : `<svg x="${x}%" y="${y}%" width="${r * 3}" height="${r * 3}" viewBox="-5 -5 10 10"><path fill="#f5c02e" d="M0-5 1.200-1.200 5 0 1.200 1.200 0 5-1.200 1.200-5 0-1.200-1.200Z"/></svg>`; }).join('');

const scelta = (t, k) => `<div class="how"><span id="lb${k}">${t}</span><div class="seg" role="group" aria-labelledby="lb${k}">${['No', 'Piano', 'Forte'].map((x, i) => `<button data-a="vol" data-v="${i}" data-w="${k}" aria-pressed="${(cfg.mute ? 0 : cfg[k]) === i}">${x}</button>`).join('')}</div></div>`;
document.addEventListener('change', e => { if (e.target.id === 'anim') { cfg.anim = e.target.checked; mem.set(CFG, cfg); if (!cfg.anim) Moto.vuota(); } });
for (const e of ['pointerup', 'click', 'keydown']) document.addEventListener(e, () => { if (!cfg.mute) Suono.sveglia(); }, true);

/* ---------- tocchi ---------- */
const TOC = ['card', 'die', 'hand', 'player', 'abil', 'count', 'seat', 'opt', 'ans', 'rules', 'menu', 'tog', 'go', 'done', 'end', 'opts', 'opz', 'codice', 'prefer', 'tutorial', 'lezione'];
let nOnline = 2;
const regoleDi = o => { const v = cfg.opt; cfg.opt = Object.assign({}, BASE, o); const l = scelte(); cfg.opt = v; return l.length ? rich(l.join(', ')) : 'quelle di base'; };
const A = {
  resume: async () => { if (!snap) return; if (snap.corr) { io = snap.io | 0; return begin(snap); } if (!snap.cod) return begin(snap);
    open(`<h2>Riapro il tavolo ${esc(snap.cod)}</h2><p>Un momento…</p>`, 1); try { await Rete.ospita(snap.cod, daLontano); begin(snap); } catch (e) { open(`<h2>Il tavolo a distanza non è raggiungibile</h2><p>Puoi riprovare più tardi, oppure continuare qui: i posti lontani passano al computer.</p><button class="b go" data-a="solo">Continua col computer</button>${closeBtn}`); } },
  solo: () => { const S = JSON.parse(JSON.stringify(snap)); delete S.cod; S.players.forEach(p => { if (p.rem) { p.rem = false; p.ai = true; } }); begin(S); },
  affida: () => { if (!att) return; const p = att.p, r = att.res, q = att.req; p.ai = true; p.rem = false; att = null; r(think(g, p, q)); },
  undo: () => { if (acting() && pend.req.undo) answer({ a: 'undo' }); }, prefer: () => answer({ a: 'prefer', die: sel.dice[0] }),
  tutorial: () => open(guida.elenco() + closeBtn),
  lezione: v => { if (g && !guida.attiva()) tornaA = !g.S.over; guida.comincia(+v); },
  fineguida: () => { guida.chiudi(); const c = tornaA && snap; tornaA = false; if (c) A.resume(); else home(); },
  nuova: () => { home(); $('begin').focus(); },
  opts: () => open(optSheet()), opz: (v, d, el) => { cfg.opt[d.w] = OPZ.find(x => x[0] === d.w)[3][+v][0]; mem.set(CFG, cfg); el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); setup(); },
  opzbase: () => { cfg.opt = Object.assign({}, BASE); mem.set(CFG, cfg); setup(); A.opts(); },
  distanza: async () => {
    const w = (ok, t) => `<h2>Gioco a distanza</h2><button class="opt" data-a="vivo"${ok ? '' : ' disabled'}>${use('son')}<span><b>Tavolo dal vivo</b>${t}</span></button><button class="opt" data-a="messaggio">${use('msg')}<span><b>Partita per messaggio</b>A fine turno copi un messaggio e lo mandi a chi tocca. Funziona per tutti, senza account. Le carte che rispondono al turno altrui non si possono usare.</span></button><button class="b" data-a="close">Indietro</button>`;
    open(w(false, 'Controllo se è disponibile…')); const r = await Rete.pronta(); if (sh.open && !sheetReq && q('[data-a="vivo"]')) open(w(!!r, r ? 'Tutti con la pagina aperta nello stesso momento. ' + CHI : Rete.web ? 'Questo browser non lo permette.' : CHI));
  },
  vivo: async () => { open('<h2>Apro il tavolo</h2><p>Un momento…</p>', 1); try { sala = { posti: {} }; cfg.tipo.slice(0, cfg.n).forEach((t, i) => { if (t === 'via') sala.posti[i] = null; }); await Rete.ospita(Rete.nuovo(), daLontano); salaOste(); } catch (e) { sala = null; open(`<h2>Non riesco ad aprire il tavolo</h2><p>Riprova fra poco, oppure scegli la partita per messaggio.</p><button class="b go" data-a="messaggio">Partita per messaggio</button>${closeBtn}`); } },
  parti: () => begin(), messaggio: () => begin(null, 'messaggio'), esito: () => consegna(null),
  codice: async () => {
    const T = mem.get('penitenziagite.tavolo') || '', c = /^#[A-Za-z]{4}$/.test(location.hash) ? location.hash.slice(1).toUpperCase() : T, inv = c && c !== T;
    const entra = `<h3>Entra in un tavolo</h3><label class="lab" for="cod">Le 4 lettere del tavolo, o il messaggio ricevuto</label><textarea id="cod" rows="1" autocomplete="off" autocapitalize="characters" spellcheck="false">${esc(c)}</textarea><p class="sub" id="errc" role="status"></p><button class="b${inv ? ' go' : ''}" data-a="usa">Entra</button>`;
    const apri = `<h3>Apri un tavolo</h3><div class="how"><span id="lblO">Giocatori</span><div class="seg" role="group" aria-labelledby="lblO">${[2, 3, 4, 5, 6].map(n => `<button type="button" data-a="quanti" data-v="${n}" aria-pressed="${nOnline === n}">${n}</button>`).join('')}</div></div><button class="b${inv ? '' : ' go'}" data-a="apri" id="apri" disabled>Apri il tavolo</button><p class="sub" id="chi">Controllo se è disponibile…</p>`;
    open(`<h2>Gioca online</h2><label class="lab" for="nomec">Il tuo nome</label><input type="text" id="nomec" maxlength="18" autocomplete="off" value="${esc(mem.get('penitenziagite.nome') || cfg.names[0])}">${inv ? entra + apri : apri + entra}<h3>Senza essere collegati insieme</h3><button class="opt" data-a="posta">${use('msg')}<span><b>Partita per messaggio</b>A fine turno copi un messaggio e lo mandi a chi tocca, per esempio su WhatsApp. Le carte che rispondono al turno altrui non si possono usare.</span></button>${closeBtn}`);
    const r = await Rete.pronta(); if ($('apri')) { $('apri').disabled = !r; $('chi').textContent = r || !Rete.web ? CHI : 'Questo browser non permette il collegamento diretto. Prova con Chrome, Safari o Firefox aggiornati.'; }
  },
  quanti: (v, d, el) => { nOnline = +v; el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); },
  apri: () => { soloIo(); A.vivo(); }, posta: () => { soloIo(); A.messaggio(); },
  invita: async (v, d, el) => { try { await navigator.share({ text: invito() }); } catch (e) { if (e.name !== 'AbortError') A.copia(v, d, el); } },
  usa: () => usaCodice($('cod').value),
  copia: async (v, d, el) => { try { await navigator.clipboard.writeText(v === 'invito' ? invito() : daCopiare); el.textContent = 'Copiato'; } catch (e) { const m = $('testo'); if (m) { m.focus(); m.select(); } el.textContent = v === 'invito' ? 'Copia non riuscita: scrivi tu il codice' : 'Tieni premuto sul testo per copiarlo'; } },
 count: v => { cfg.n = +v; mem.set(CFG, cfg); setup(); }, 
  rules: () => open(rulesHtml() + closeBtn), close, home,
  again: () => { const P = g.S.players, cod = g.S.cod; if (cod) { ricorda(); cfg.tipo = cfg.tipo.map((t, i) => !P[i] ? t : P[i].rem ? 'via' : P[i].ai ? P[i].liv ? 'esp' : 'pc' : 'qui'); } cfg.n = P.length; if (cod) cfg.names = cfg.names.map((x, i) => P[i] ? P[i].name : x); if (cod) sala = { posti: Object.fromEntries(P.filter(p => p.rem).map(p => [p.id, p.cid])), nomi: Object.fromEntries(P.filter(p => p.rem).map(p => [p.id, p.name])) }; begin(); },
  menu: () => open(`<h2>Partita</h2><p>Turno ${Math.ceil(g.S.turnNo / g.S.players.length)}. ${ospite ? 'La partita è salvata da chi ha aperto il tavolo.' : 'La partita si salva da sola a ogni mossa, in questo browser.'}</p>${g.S.cod || ospite ? `<p>Tavolo <b>${esc(Rete.c() || g.S.cod)}</b></p>` : ''}<p class="sub">Regole opzionali: ${regoleDi(g.S.opt)}.</p><div class="how"><span id="lblP">Ritmo del computer</span></div><div class="seg" role="group" aria-labelledby="lblP">${['Lento', 'Normale', 'Veloce'].map((t, i) => `<button data-a="pace" data-v="${i}" aria-pressed="${cfg.pace === i}">${t}</button>`).join('')}</div>${scelta('Musica', 'music')}${scelta('Suoni', 'fx')}<label class="chk"><input type="checkbox" id="anim"${cfg.anim ? ' checked' : ''}><span>Animazioni</span></label><button class="b" data-a="log">Tutte le mosse</button>${ospite || g.S.cod ? '' : '<button class="b" data-a="tutorial">Tutorial</button>'}<button class="b" data-a="home">Lascia il tavolo</button>${closeBtn}`),
  pace: v => { cfg.pace = +v; mem.set(CFG, cfg); A.menu(); },
  mute: () => { cfg.mute = !cfg.mute; if (!cfg.mute && !cfg.music && !cfg.fx) cfg.music = cfg.fx = 1; mem.set(CFG, cfg); audio(); if (!cfg.mute) Suono.sveglia(); },
  vol: (v, d) => { if (cfg.mute) { cfg.music = cfg.fx = 0; cfg.mute = false; } cfg[d.w] = +v; mem.set(CFG, cfg); audio(); Suono.sveglia(); A.menu(); if (d.w === 'fx') snd('dado'); },
  log: () => open(`<h2>Tutte le mosse</h2><ul class="log">${logRows([...g.S.log].reverse())}</ul>${closeBtn}`),
  player: v => playerSheet(g.pl(+v)),
  peek: v => open(`<h2>La mano di ${esc(g.pl(+v).name)}</h2><p>Tocca una carta per leggerla o giocarla.</p>${handRow(g.pl(+v))}${closeBtn}`),
  abil: (v, d, el) => { abil = abil === +v ? null : +v; if (el.closest('dialog')) { const t = +v; abil = null; open(abilText(t) + closeBtn); } else render(); },
  card: v => { const a = acting(); if (a && a.req.phase === 'P') { sel.card = +v; render(); } else tableSheet(g.card(+v)); },
  go: () => sel.card && answer({ a: 'place', card: sel.card }),
  die: v => { const a = acting(); if (!a) return; const b = +v, i = sel.dice.indexOf(b), n = g.insieme(a.p); if (i >= 0) sel.dice.splice(i, 1); else { sel.dice.push(b); if (sel.dice.length > n) sel.dice.shift(); } render(); },
  reroll: () => answer({ a: 'reroll', dice: [...sel.dice] }), mod: v => answer({ a: 'mod', die: sel.dice[0], d: +v }), hold: () => answer({ a: 'hold', die: sel.dice[0] }),
  done: () => answer({ a: 'done' }),
  /* Fine turno: se resta qualcosa da fare, lo elenca prima di chiudere. */
  end: () => { const a = acting(); if (!a) return; const P = a.p, m = [...a.req.opts.map(x => `<button class="opt" data-a="solve" data-n="${x.n}" data-j="${x.joker || ''}" data-c="${x.c5 || ''}"><span class="ic">${x.n}</span><span><b>Risolvere la carta con ${x.n} dadi${x.c5 ? ' come fossero 5' : ''}</b>${x.joker ? 'usando una carta come jolly' : ''}</span></button>`), ...P.hand.filter(h => g.usable(P, h, 'S', {})).map(h => `<button class="opt" data-a="hand" data-v="${h.uid}" data-p="${P.id}">${seq(h.n)}<span><b>Giocare una carta</b>${rich(CARDS[h.n].short)}</span></button>`)];
    if (!m.length) return answer({ a: 'end' }); open(`<h2>Finisci il turno?</h2><p>Puoi ancora:</p><div class="opts">${m.join('')}</div><button class="b go" data-a="end2">Fine turno</button><button class="b" data-a="close">Torna al turno</button>`); },
  end2: () => { close(); answer({ a: 'end' }); }, solve: (v, d) => { close(); answer({ a: 'solve', n: +d.n, joker: d.j ? +d.j : null, c5: d.c ? 1 : null }); },
  dump: () => open(`<h2>Scarti tutta la mano?</h2><p>${rich('Perdi tutte le carte e prendi 1 D.')}</p><button class="b go" data-a="dump2">Scarta la mano</button>${closeBtn}`), dump2: () => { close(); answer({ a: 'dump' }); },
  hand: (v, d) => { const p = g.pl(+d.p), h = p.hand.find(x => x.uid === +v); if (h) cardSheet(p, h); },
  play: (v, d) => { close(); const p = +d.p, a = acting(); if (a && !ospite || a && a.p.id === p) answer(a.p.id === p ? { a: 'play', uid: +v } : { a: 'intrude', p, uid: +v }); else if (ospite) Rete.interviene(+v); else g.queue.push({ p, uid: +v }); },
  skip: () => { skip = true; render(); }, ready: () => { close(); const w = wake; wake = null; if (w) w(); },
  ans: v => answer(v === '' ? null : +v), opt: (v, d) => answer(pend.req.options[+d.i].id),
  tog: (v, d) => { const id = pend.req.options[+d.i].id, i = pickd.indexOf(id); i < 0 ? pickd.push(id) : pickd.splice(i, 1); showReq(); }, multi: () => answer([...pickd])
};
document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && !t.disabled && TOC.includes(t.dataset.a)) snd('tocco'); if (t && !t.disabled && A[t.dataset.a]) A[t.dataset.a](t.dataset.v, t.dataset, t); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-a]')) { e.preventDefault(); A.abil(e.target.dataset.v, e.target.dataset, e.target); } });
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; render(); } });

/* Dopo un aggiornamento della pagina la partita riprende da dove era. */
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ s: g && !g.S.over && !guida.attiva() ? snap : null }));
let avviata = false;
const boot = d => { if (avviata) return; avviata = true; snap = d && d.s || mem.get(KEY); rimetti(); audio(); Suono.scena('soglia'); setup(); if (d && d.s && !d.s.cod && !d.s.corr) begin(d.s); else if (Rete.web && /^#[A-Za-z]{4}$/.test(location.hash)) A.codice(); };
if (Rete.web) addEventListener('hashchange', () => { if (!g && /^#[A-Za-z]{4}$/.test(location.hash)) A.codice(); });
if (hot && hot.ready) { hot.ready(boot); setTimeout(() => boot(null), 1500); } else boot(hot && hot.data);
if (location.hostname === '127.0.0.1') window.__peni = { get g() { return g; }, get pend() { return pend; }, get passi() { return passi; }, get ospite() { return ospite; }, get att() { return att; }, guida, answer, cfg };
}
