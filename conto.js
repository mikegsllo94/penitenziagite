/* Penitenziagite! conto anonimo delle partite iniziate e finite sul sito: manda solo queste due parole e il tipo, niente nomi o mosse.
   I numeri stanno nel server della cartella server/. */
window.Conto = (() => {
'use strict';
const SERVER = '', KEY = 'penitenziagite.dacontare';
if (!SERVER || location.hostname !== 'mikegsllo94.github.io') return null;
const buona = x => x && ['giocatori', 'computer'].includes(x.tipo) && ['iniziate', 'finite'].includes(x.cosa);
const leggi = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l.filter(buona).slice(0, 40) : []; } catch (e) { return []; } };
const scrivi = l => { try { l.length ? localStorage.setItem(KEY, JSON.stringify(l)) : localStorage.removeItem(KEY); } catch (e) {} };
let coda = leggi(), invio = false;
/* Una alla volta; se manca la rete restano in coda e ripartono alla prossima apertura. */
async function manda() {
  if (invio) return; invio = true;
  try { while (coda.length) { const r = await fetch(SERVER + '/api/partita', { method: 'POST', body: JSON.stringify(coda[0]), headers: { 'content-type': 'text/plain' }, credentials: 'omit', keepalive: true }); if (!r.ok && r.status !== 400) break; coda.shift(); scrivi(coda); } } catch (e) {}
  invio = false;
}
addEventListener('online', manda); if (coda.length) setTimeout(manda, 3000);
return { segna(cosa, tipo) { const x = { cosa, tipo }; if (!buona(x)) return; coda.push(x); scrivi(coda); manda(); } };
})();
