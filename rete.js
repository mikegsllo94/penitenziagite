/* Penitenziagite! gioco a distanza.
   Dal vivo: chi apre il tavolo fa girare la partita e ne trasmette lo stato; gli ospiti rispondono con la propria presenza.
   Nella pagina di Claude ci si trova con la capacità «room»; nella versione web con tavolo.js, che offre le stesse chiamate.
   Per messaggio: tutta la partita sta in un codice da copiare e mandare a chi tocca. */
window.Rete = (() => {
'use strict';
const web = window.Tavolo || null, dentro = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
/* L'indirizzo da mandare agli altri. Dentro un riquadro (per esempio su itch.io) quello vero non si conosce. */
const PAGINA = !web ? 'https://claude.ai/artifact/6EPn3qqg5ipfRCwU24yceh' : dentro || !/^http/.test(location.protocol) ? '' : location.origin + location.pathname.replace(/index\.html$/, '');
let ns = null, R = null, ruolo = null, cod = null, cb = {}, via = [], timer = 0, coda = Promise.resolve();
let epoca = 0, seq = 0, ultimo = null, visto = { e: 0, n: 0 }, pezzi = null, nIntr = 0, ospiti = new Map(), chiPrima = '';
const caso = (n, a) => Array.from({ length: n }, () => a[Math.floor(Math.random() * a.length)]).join('');
const io = (() => { try { const k = 'penitenziagite.io'; let v = sessionStorage.getItem(k); if (!v) sessionStorage.setItem(k, v = caso(10, 'abcdefghjkmnpqrstuvwxyz23456789')); return v; } catch (e) { return caso(10, 'abcdefghjkmnpqrstuvwxyz23456789'); } })();

/* ---------- codici ---------- */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const passa = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
async function chiudiCodice(x) {
  const u = new TextEncoder().encode(JSON.stringify(x));
  if (window.CompressionStream) try { return '1.' + b64(await passa(u, new CompressionStream('deflate-raw'))); } catch (e) {}
  return '0.' + b64(u);
}
async function apriCodice(s) {
  let u = un64(s.slice(2)); if (s[0] === '1') u = await passa(u, new DecompressionStream('deflate-raw'));
  if (u.length > 400000) throw Error('troppo lungo');
  return pulisci(JSON.parse(new TextDecoder().decode(u)));
}
/* Ciò che arriva da fuori non è fidato: passano solo numeri, sì/no e testi in campi noti, che la pagina mostra sempre come testo. */
const TESTI = new Set(['name', 'nome', 't', 'tok', 'loc', 'phase', 'why', 'kind', 'tag', 'trigger', 'title', 'label', 'id', 'k', 'cid', 'cod', 'a']);
function pulisci(x, k, d) {
  d = d || 0; if (d > 10) throw Error('forma');
  if (x === null || typeof x === 'boolean') return x;
  if (typeof x === 'number') { if (!Number.isFinite(x)) throw Error('numero'); return x; }
  if (typeof x === 'string') { if (!TESTI.has(k) || x.length > 400) throw Error('testo ' + k); return x; }
  if (Array.isArray(x)) { if (x.length > 600) throw Error('lista'); return x.map(y => pulisci(y, k, d + 1)); }
  if (typeof x !== 'object') throw Error('tipo');
  const o = {}; for (const n of Object.keys(x)) { if (!/^[a-zA-Z0-9]{1,14}$/.test(n) || n === 'constructor' || n === 'prototype') throw Error('campo'); o[n] = pulisci(x[n], n, d + 1); } return o;
}
/* ---------- dal vivo ---------- */
const entro = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
function pronta() {
  if (web) return Promise.resolve(window.Peer && window.RTCPeerConnection ? web : null);
  return ns || (ns = (async () => {
    if (!window.claude || !window.claude.use) return null;
    const r = await entro(Promise.resolve(window.claude.use('room')).catch(() => null), 12000); if (!r) { ns = null; return null; }
    const ok = r.connected() || await entro(new Promise(s => { const z = r.onConnection(c => { if (c) { s(true); setTimeout(z, 0); } }, () => s(false)); }), 6000);
    if (!ok) { ns = null; return null; } return r;
  })());
}
async function siediti(c, oste) { const r = await pronta(); if (!r) throw Error('assente'); await chiudi(); cod = c; R = await (web ? r.join('pnt-' + c.toLowerCase(), { oste }) : r.join('pnt-' + c.toLowerCase())); if (R.onLinea) via.push(R.onLinea(ok => cb.linea && cb.linea(ok))); }
const spedisci = () => { if (R && ultimo) ultimo.forEach(m => R.emit('stato', m).catch(() => {})); };
function manda(corpo) {
  coda = coda.then(async () => { const s = await chiudiCodice(corpo), L = 2800, k = Math.ceil(s.length / L); seq++; ultimo = Array.from({ length: k }, (_, i) => ({ e: epoca, n: seq, i, k, d: s.slice(i * L, i * L + L) })); spedisci(); }).catch(() => {});
}
async function ospita(c, cbs) {
  await siediti(c, true); ruolo = 'oste'; cb = cbs; epoca = Date.now(); seq = 0; ultimo = null; ospiti = new Map(); chiPrima = '';
  R.presence({ oste: true });
  via.push(R.onPeers(ch => {
    ospiti = new Map(); for (const p of ch.peers) { const x = p.presence; if (!p.sameTab && x && typeof x.cid === 'string' && /^\w{4,14}$/.test(x.cid)) ospiti.set(x.cid, { nome: String(x.nome || '').slice(0, 18), got: x.got }); }
    if (ch.joined.length) spedisci();
    /* Avvisa solo se è cambiato chi c'è: ogni conferma di lettura passa di qui. */
    const chi = JSON.stringify([...ospiti].map(([c, o]) => [c, o.nome])); if (chi !== chiPrima) { chiPrima = chi; cb.ospiti && cb.ospiti(ospiti); }
    for (const p of ch.peers) { const x = p.presence; if (p.sameTab || !x || !ospiti.has(x.cid)) continue;
      if (x.intr && Number.isInteger(x.intr.n)) cb.intr(x.cid, x.intr.n, Number(x.intr.uid));
      if (x.ans && Number.isInteger(x.ans.id)) { let v; try { v = pulisci(x.ans.v, 'id'); } catch (e) { continue; } cb.risposta(x.cid, x.ans.id, v); } }
  }, e => cb.persa && cb.persa(e)));
  timer = setInterval(() => { if ([...ospiti.values()].some(o => o.got !== seq)) spedisci(); }, 2500);
}
async function entra(c, nome, cbs) {
  await siediti(c); ruolo = 'ospite'; cb = cbs; visto = { e: 0, n: 0 }; pezzi = null; nIntr = Date.now() % 1e9;
  via.push(R.on('stato', m => {
    const x = m.data; if (m.sameTab || !x || typeof x.d !== 'string' || !(x.k > 0 && x.k < 40)) return;
    if (x.e < visto.e || (x.e === visto.e && x.n <= visto.n)) return;
    if (!pezzi || pezzi.e !== x.e || pezzi.n !== x.n) { if (pezzi && pezzi.e === x.e && x.n < pezzi.n) return; pezzi = { e: x.e, n: x.n, d: [] }; }
    pezzi.d[x.i] = x.d; if (pezzi.d.filter(Boolean).length < x.k) return;
    const s = pezzi.d.join(''); visto = { e: x.e, n: x.n }; pezzi = null; R.presence({ got: x.n }).catch(() => {});
    coda = coda.then(() => apriCodice(s)).then(b => cb.stato(b)).catch(e => { if (window.__errRete) window.__errRete(e); });
  }, e => cb.persa && cb.persa(e)));
  await R.presence({ cid: io, nome, got: 0 });
}
async function chiudi() { clearInterval(timer); via.forEach(f => f()); via = []; ruolo = null; ultimo = null; const r = R; R = null; if (r) await r.leave().catch(() => {}); }
return {
  PAGINA, web: !!web, io, pronta, ospita, entra, chiudi, manda, chiudiCodice, apriCodice,
  nuovo: () => caso(4, 'ABCDEFGHJKLMNPQRSTUVWXYZ'),
  rispondi: (id, v) => R && R.presence({ ans: { id, v } }).catch(() => {}),
  interviene: uid => R && R.presence({ intr: { n: ++nIntr, uid } }).catch(() => {}),
  c: () => cod, ruolo: () => ruolo, presente: c => ospiti.has(c), ospiti: () => ospiti
};
})();
