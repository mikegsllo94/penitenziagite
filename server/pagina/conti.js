// La pagina dei conti: la chiave arriva nel link dopo il #, così non finisce negli indirizzi che il server registra, e resta su questo telefono.
(() => {
  const q = s => document.querySelector(s), COSE = [["finite", "finite"], ["iniziate", "iniziate"]], TIPI = ["giocatori", "computer"];
  let chiave = location.hash.slice(1);
  try { if (chiave) localStorage["penitenziagite.conti"] = chiave; else chiave = localStorage["penitenziagite.conti"] || ""; } catch { /* memoria spenta: vale il link */ }
  const data = g => new Date(g + "T12:00:00Z"), nome = (g, oggi) => g === oggi ? "Oggi" : data(g).toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const cella = (tipo, testo) => Object.assign(document.createElement(tipo), { textContent: testo });
  const mostra = (s, si) => { q(s).hidden = !si; }, avvisa = t => { q("#avviso").textContent = t; mostra("#avviso", !!t); };
  const leggi = async () => {
    q("#aggiorna").disabled = true;
    try {
      const r = await fetch("/api/conti", { headers: { "x-chiave": chiave } }), x = await r.json();
      if (r.status === 403) { for (const s of ["#somme", "#giorni", "#note", "#aggiorna"]) mostra(s, false); return avvisa(x.errore); }
      if (!r.ok) throw new Error();
      const l = x.giorni || [], somma = v => l.reduce((n, g) => n + g[v], 0);
      for (const t of TIPI) q(`#${t} dl`).replaceChildren(...COSE.map(([c, testo]) => { const d = document.createElement("div"); d.append(cella("dt", testo), cella("dd", somma(`${t}_${c}`).toLocaleString("it-IT"))); return d; }));
      q("#giorni tbody").replaceChildren(...l.map(g => { const r = document.createElement("tr"); r.append(cella("td", nome(g.giorno, x.oggi)), ...TIPI.flatMap(t => COSE.map(([c]) => cella("td", g[`${t}_${c}`].toLocaleString("it-IT"))))); return r; }));
      mostra("#giorni table", l.length); mostra("#giorni .vuoto", !l.length);
      avvisa(""); for (const s of ["#somme", "#giorni", "#note", "#aggiorna"]) mostra(s, true);
    } catch { avvisa("Non riesco a leggere i conti. Riprova tra poco."); mostra("#aggiorna", true); }
    finally { q("#aggiorna").disabled = false; }
  };
  q("#aggiorna").addEventListener("click", leggi); addEventListener("hashchange", () => location.reload()); leggi();
})();
