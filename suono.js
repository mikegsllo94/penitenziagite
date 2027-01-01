/* Penitenziagite! regia di musica ed effetti. I brani sono originali, in audio/.
   Un letto continuo (organo, voci, vento) e, sopra, frasi scelte a turno con pause: non si ripete mai uguale. */
window.Suono = (() => {
'use strict';
const EFF = {"dadi":[0.15,0.959],"dado":[1.2591,0.399],"passo":[1.8083,0.739],"carta":[2.6975,0.519],"veniale":[3.3663,0.89],"capitale":[4.4066,1.947],"purga":[6.5032,1.974],"assolto":[8.6276,3.174],"catena":[11.9521,0.699],"abilita":[12.8015,3.432],"turno":[16.3838,2.657],"tocco":[19.191,0.019],"negato":[19.3602,0.996]};
const SCENE = {
  soglia: { letto: 0.9, tens: 0, voce: 1, pausa: [2, 5], frasi: ['canto1', 'salterio1', 'canto2', 'campane2', 'canto3', 'flauto1'] },
  gioco:  { letto: 0.7, tens: 0, voce: 0.75, pausa: [7, 16], frasi: ['canto1', 'salterio1', 'viella1', 'campane1', 'flauto1', 'canto2', 'salterio2', 'canto4', 'flauto2', 'canto3', 'viella2', 'campane2'] },
  giudizio: { letto: 0.35, tens: 0.95, voce: 0.7, pausa: [9, 17], frasi: ['canto4', 'campane1', 'viella2'] },
  fine: { letto: 0.4, tens: 0, voce: 0.9, pausa: [15, 18], frasi: ['canto2', 'salterio1', 'campane2'] }
};
const LIV = [0, 0.42, 1], file = {}, loop = {};
let ctx = null, gm, ge, eff = null, scarto = 0, scena = null, giro = [], timer = 0, frase = null, vol = { m: 1, e: 1 }, last = {};
const load = n => file[n] || (file[n] = fetch('audio/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => { delete file[n]; return null; }));
const decode = async n => { const b = await load(n); return b ? new Promise(r => ctx.decodeAudioData(b.slice(0), r, () => r(null))) : null; };
const ramp = (g, v, s) => { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + s); };

/* I due letti hanno già le dissolvenze: si concatenano sovrapponendo la coda alla testa. */
async function striscia(n, sovra) {
  const l = loop[n] = { g: ctx.createGain(), buf: null }; l.g.gain.value = 0; l.g.connect(gm);
  l.buf = await decode(n); if (!l.buf) { delete loop[n]; return; }
  let quando = ctx.currentTime + 0.05;
  const avanti = () => { while (quando < ctx.currentTime + 12) { const s = ctx.createBufferSource(); s.buffer = l.buf; s.connect(l.g); s.start(Math.max(quando, ctx.currentTime)); quando = Math.max(quando, ctx.currentTime) + l.buf.duration - sovra; } };
  avanti(); l.t = setInterval(avanti, 3000);
  ramp(l.g, scena ? (n === 'letto' ? SCENE[scena].letto : SCENE[scena].tens) : 0, 3);
}
async function suona(n, vol, via) {
  const b = await decode(n); if (!b || !ctx) return 0;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(gm); s.start();
  if (via) frase = { s, g }; return b.duration;
}
function prossima(attesa) {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if (!ctx || !scena) return;
    if (ctx.state !== 'running' || !vol.m) return prossima(2);
    const S = SCENE[scena]; giro = giro.filter(n => S.frasi.includes(n)); if (!giro.length) giro = [...S.frasi];
    const d = await suona(giro.shift(), S.voce, true); prossima((d || 4) - 3 + S.pausa[0] + Math.random() * (S.pausa[1] - S.pausa[0]));
  }, attesa * 1000);
}
function sveglia() {
  if (!vol.m && !vol.e) return;
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ctx = new C(); gm = ctx.createGain(); ge = ctx.createGain(); gm.gain.value = LIV[vol.m] * 0.9; ge.gain.value = LIV[vol.e] * 0.8;
    const c = ctx.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 5; gm.connect(c); ge.connect(c); c.connect(ctx.destination);
    /* Alcuni browser aggiungono qualche millesimo in testa agli MP3: lo misuro sul primo colpo di dadi. */
    decode('effetti').then(b => { if (!b) return; const x = b.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < 0.04) i++; scarto = Math.max(-0.04, Math.min(0.08, i / b.sampleRate - EFF.dadi[0])); eff = b; });
    striscia('letto', 4); if (scena) prossima(1.2);
  }
  if (ctx.state !== 'running' && document.visibilityState === 'visible') ctx.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); });
return {
  sveglia,
  scena(n) {
    if (n === scena) return; const prima = scena; scena = n; if (!ctx) return;
    const S = SCENE[n]; if (loop.letto) ramp(loop.letto.g, S.letto, 4);
    if (S.tens && !loop.tensione) striscia('tensione', 2.2); else if (loop.tensione) ramp(loop.tensione.g, S.tens, 4);
    if (!prima) prossima(1);
  },
  /* Un momento solenne: la frase in corso sfuma e lascia spazio. */
  annuncio(n) { if (!ctx) return; if (frase) { ramp(frase.g, 0, 0.8); frase = null; } if (loop.tensione) ramp(loop.tensione.g, 0, 1.5); suona(n, 1).then(d => prossima((d || 8) + 2)); },
  effetto(n, o) {
    if (!eff || !vol.e || !ctx || ctx.state !== 'running') return; o = o || {};
    const t = ctx.currentTime + (o.dopo || 0) / 1000; if (last[n] && Math.abs(t - last[n]) < 0.06) return; last[n] = t;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = eff; s.playbackRate.value = o.tono || 1; g.gain.value = o.forza || 1; s.connect(g); g.connect(ge); s.start(t, Math.max(0, EFF[n][0] + scarto), EFF[n][1] + 0.05);
  },
  volume(m, e) { vol = { m, e }; if (ctx) { ramp(gm, LIV[m] * 0.9, 0.5); ramp(ge, LIV[e] * 0.8, 0.1); } },
  stato: () => ({ ctx: ctx && ctx.state, scena, eff: !!eff, scarto, loop: Object.keys(loop), t: ctx && ctx.currentTime })
};
})();
