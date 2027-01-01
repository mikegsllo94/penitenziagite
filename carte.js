/* Penitenziagite! nomi e miniature delle 54 carte. Le immagini stanno nella cartella carte/. */
{
'use strict';
const NOMI = ["L'indulgenza", "L'assoluzione", "L'usuraio", "La rissa", "Il capro espiatorio", "La bilancia truccata", "La torre di Babele", "Il canto della sirena", "Il monaco girovago", "Il fuco", "L'ultimo boccale", "Il manto della Misericordia", "La cacciata dal Paradiso", "Il diluvio", "Il mondo alla rovescia", "Le cavallette", "La decima", "La calunnia", "La scala del Paradiso", "Il bis", "Il frutto proibito", "Notte in taverna", "Il digiuno", "Il sussurro del diavolo", "Il malocchio", "Il pellegrinaggio", "Il libro proibito", "Il lume spento", "La scomunica", "Il copista", "Il volo di Simon Mago", "Il banchetto", "Lo sgambetto", "La scimmia", "Le catene spezzate", "Il dado truccato", "Il voto di povertà", "La gazza", "Il drago sul tesoro", "Il terzo incomodo", "Il mercante", "Gli avanzi", "Gli occhi cuciti", "Olio sul fuoco", "Il demone meridiano", "Il borseggiatore", "Il patto col diavolo", "La ruota della Fortuna", "La pestilenza", "Il miracolo", "Il lavoro nei campi", "Lo specchio", "La dormita in coro", "Il giardino chiuso"];
for (const n in window.Peni.CARDS) window.Peni.CARDS[n].nome = (NOMI[n - 1] || '').replace(/'/g, '’');
const pronte = new Map(), vive = new Map();
const src = n => `carte/${n}.webp`;
/* Tiene in memoria le immagini già aperte: il tavolo si ridisegna spesso e non devono sfarfallare. */
function prepara(n) { if (pronte.has(n)) return; const i = new Image(); i.decoding = 'async'; i.src = src(n); pronte.set(n, i); }
window.Carte = {
  nome: n => (NOMI[n - 1] || '').replace(/'/g, '’'),
  /* Segnaposto nel testo della pagina: «posa» ci mette l'immagine, sempre la stessa per la stessa carta. */
  arte: (n, k) => `<span class="art" data-n="${n}"${k ? ` data-u="${k}"` : ''}><img src="${src(n)}" alt="" draggable="false"></span>`,
  posa(box) {
    const visti = new Set();
    box.querySelectorAll('.art[data-u]').forEach(s => { const k = box.id + s.dataset.u + '/' + s.dataset.n; visti.add(k); const v = vive.get(k); if (v) s.replaceChildren(v); else vive.set(k, s.firstElementChild); });
    for (const k of vive.keys()) if (k.startsWith(box.id) && !visti.has(k)) vive.delete(k);
  },
  /* Con calma, le altre: quelle in cima al mazzo prima di tutte. */
  anticipa(l) { l.forEach((n, i) => setTimeout(prepara, 120 * i, n)); }
};
}
