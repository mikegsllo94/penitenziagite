/* Penitenziagite! collegamento diretto tra i browser, per la versione web.
   Chi apre il tavolo è il centro: tutti gli altri si collegano a lui. Un servizio esterno (PeerJS) serve solo a trovarsi.
   Offre a rete.js le stesse chiamate della stanza di Claude. Per usare un proprio servizio: window.CONFIG_TAVOLO, prima di questo file. */
window.Tavolo = (() => {
'use strict';
const CONF = window.CONFIG_TAVOLO || {}, PRE = 'penitenziagite-', MAX = 12, TESTO = 6000;
const forse = (f, ...a) => { try { return f(...a); } catch (e) {} };
/* Lo schermo resta acceso finché si è al tavolo: un telefono che dorme ferma la partita a tutti. */
let veglia = null, sveglio = false;
const tieni = async () => { if (sveglio && !document.hidden && navigator.wakeLock) veglia = await navigator.wakeLock.request('screen').catch(() => null); };
document.addEventListener('visibilitychange', tieni);
const accendi = () => { sveglio = true; tieni(); }, spegni = () => { sveglio = false; if (veglia) veglia.release().catch(() => {}); veglia = null; };
const manda = (c, m) => { if (c && c.open) forse(() => c.send(m)); };
const vaBene = m => { if (!m || typeof m !== 'object') return false; try { return JSON.stringify(m).length <= TESTO; } catch (e) { return false; } };

function base(name) {
  const A = { peers: new Set(), errori: new Set(), topic: new Map(), linea: new Set(), chiuso: false };
  A.finita = e => { if (A.chiuso) return; A.chiuso = true; spegni(); [...A.errori].forEach(f => forse(f, e || { code: 'upstream_error' })); };
  A.segna = ok => [...A.linea].forEach(f => forse(f, ok));
  A.room = {
    name,
    on(t, f, err) { if (!A.topic.has(t)) A.topic.set(t, new Set()); A.topic.get(t).add(f); if (err) A.errori.add(err); return () => { A.topic.get(t).delete(f); A.errori.delete(err); }; },
    onPeers(f, err) { A.peers.add(f); if (err) A.errori.add(err); return () => { A.peers.delete(f); A.errori.delete(err); }; },
    onLinea(f) { A.linea.add(f); return () => A.linea.delete(f); }
  };
  return A;
}

/* ---------- chi apre il tavolo ---------- */
function oste(name) {
  return new Promise((ok, ko) => {
    const A = base(name), cs = new Map(), nato = Date.now(); let peer = null, vivo = false, giro = 0;
    const qui = c => c.pres && Date.now() - c.t < 20000;
    const lista = () => [...cs.values()].filter(qui).map(c => ({ peer: c.id, sameTab: false, isMe: false, presence: c.pres }));
    let prima = '';
    const avvisa = nuovi => { prima = [...cs.values()].map(c => c.id + qui(c)).join(); const ch = { peers: lista(), joined: nuovi || [], left: [], updated: [] }; [...A.peers].forEach(f => forse(f, ch)); };
    const parti = () => {
      peer = new Peer(PRE + name, CONF);
      peer.on('open', () => { if (A.chiuso) return peer.destroy(); A.segna(true); if (!vivo) { vivo = true; accendi(); giro = setInterval(() => { if ([...cs.values()].map(c => c.id + qui(c)).join() !== prima) avvisa(); }, 4000); ok(A.room); } });
      peer.on('connection', c => {
        if (cs.size >= MAX) { const v = [...cs.values()].find(x => !qui(x)); if (!v) return c.close(); cs.delete(v.id); v.c.close(); }
        const io = { id: c.connectionId, c, pres: null, t: Date.now() }; cs.set(io.id, io);
        c.on('data', m => { if (!vaBene(m)) return; const tornato = !qui(io); io.t = Date.now(); if (m.t === 'b') { manda(c, { t: 'b' }); if (io.pres && tornato) avvisa([io]); return; }
          if (m.t === 'p' && m.p && typeof m.p === 'object') { io.pres = m.p; avvisa(tornato ? [io] : []); } });
        const via = () => { if (cs.delete(io.id)) avvisa(); }; c.on('close', via); c.on('error', via);
      });
      /* Il servizio serve solo per far entrare altri: se cade, chi è già seduto continua a giocare. */
      peer.on('disconnected', () => { if (!A.chiuso) setTimeout(() => { if (!A.chiuso && !peer.destroyed && peer.disconnected) forse(() => peer.reconnect()); }, 2500); });
      peer.on('error', e => {
        if (A.chiuso || e.type === 'peer-unavailable') return;
        if (e.type === 'unavailable-id' && Date.now() - nato < 80000) { peer.destroy(); return setTimeout(() => { if (!A.chiuso) parti(); }, 4000); }
        if (!vivo) { A.chiuso = true; peer.destroy(); ko(Object.assign(Error('tavolo'), { tipo: e.type })); }
        else if (peer.destroyed) setTimeout(() => { if (!A.chiuso && peer.destroyed) parti(); }, 3000);
      });
    };
    Object.assign(A.room, {
      emit(topic, data) { cs.forEach(x => manda(x.c, { t: 'e', topic, data })); return Promise.resolve(); },
      presence() { return Promise.resolve(); },
      async leave() { A.chiuso = true; clearInterval(giro); spegni(); cs.forEach(x => manda(x.c, { t: 'fine' })); await new Promise(r => setTimeout(r, cs.size ? 250 : 0)); if (peer) peer.destroy(); }
    });
    parti();
  });
}

/* ---------- chi si siede ---------- */
function ospite(name) {
  return new Promise((ok, ko) => {
    const A = base(name), nato = Date.now(); let peer = null, c = null, mio = {}, t = 0, vivo = false, giro = 0, caduta = 0, tenta = 0;
    const chiama = () => {
      if (A.chiuso) return; clearTimeout(tenta); if (c) { const v = c; c = null; forse(() => v.close()); }
      if (peer.destroyed) return nuovo(); if (peer.disconnected) { if (peer.id) forse(() => peer.reconnect()); }
      const k = c = peer.connect(PRE + name, { reliable: true, serialization: 'json' }); if (!k) return riprova();
      tenta = setTimeout(() => { if (c === k && !k.open) chiama(); }, 12000);
      k.on('open', () => { if (c !== k) return; clearTimeout(tenta); t = Date.now(); caduta = 0; A.segna(true); if (Object.keys(mio).length) manda(k, { t: 'p', p: mio }); if (!vivo) { vivo = true; accendi(); giro = setInterval(battito, 4000); ok(A.room); } });
      k.on('data', m => { if (c !== k || !m || typeof m !== 'object') return; t = Date.now(); if (m.t === 'fine') return chiudi({ code: 'chiuso' });
        if (m.t === 'e' && A.topic.has(m.topic)) [...A.topic.get(m.topic)].forEach(f => forse(f, { data: m.data, sameTab: false, isMe: false })); });
      const giu = () => { if (c === k) persa(); }; k.on('close', giu); k.on('error', giu);
    };
    const battito = () => { if (c && c.open) { manda(c, { t: 'b' }); if (Date.now() - t > 13000) persa(); } };
    const persa = () => { if (A.chiuso || !vivo) return; if (!caduta) { caduta = Date.now(); A.segna(false); } if (Date.now() - caduta > 240000) return chiudi({ code: 'upstream_error' }); riprova(); };
    const riprova = () => { clearTimeout(tenta); tenta = setTimeout(chiama, 2500); };
    const nuovo = () => {
      peer = new Peer(CONF);
      peer.on('open', () => { if (!c || !c.open) chiama(); });
      peer.on('disconnected', () => { if (!A.chiuso) setTimeout(() => { if (!A.chiuso && !peer.destroyed && peer.disconnected) forse(() => peer.reconnect()); }, 2500); });
      peer.on('error', e => { if (A.chiuso) return; if (!vivo) { if (e.type === 'peer-unavailable' || Date.now() - nato > 25000 || !/network|server|socket|webrtc/.test(e.type)) return chiudi(null, e.type); return riprova(); } if (!c || !c.open) persa(); });
    };
    const chiudi = (e, tipo) => { if (!vivo) ko(Object.assign(Error('tavolo'), { tipo })); clearInterval(giro); clearTimeout(tenta); if (e) A.finita(e); A.chiuso = true; spegni(); const p = peer; setTimeout(() => p && p.destroy(), 150); };
    setTimeout(() => { if (!vivo && !A.chiuso) chiudi(null, 'tempo'); }, 40000);
    addEventListener('online', () => { if (caduta) chiama(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && vivo && !A.chiuso) { battito(); if (caduta) chiama(); } });
    Object.assign(A.room, {
      emit() { return Promise.resolve(); },
      presence(x) { mio = Object.assign({}, mio, x); for (const k in mio) if (mio[k] === null) delete mio[k]; manda(c, { t: 'p', p: mio }); return Promise.resolve(); },
      leave() { chiudi(); return Promise.resolve(); }
    });
    nuovo();
  });
}
return {
  web: true, connected: () => true, onConnection: f => { setTimeout(f, 0, true); return () => {}; },
  join: (name, o) => (o && o.oste ? oste : ospite)(name)
};
})();
