import { Conta, VOCI } from "./conta.js";
export { Conta };

const impronta = async s => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), b => b.toString(16).padStart(2, "0")).join("");
const json = (x, status = 200) => Response.json(x, { status, headers: { "cache-control": "no-store" } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origine = req.headers.get("origin"), gioco = new URL(env.GIOCO).origin;
    if (url.pathname === "/") return Response.redirect(env.GIOCO, 302);
    // una partita è cominciata o finita: il gioco manda solo questo, e solo dalla sua pagina
    if (url.pathname === "/api/partita" && req.method === "POST") {
      if (origine !== gioco) return json({ errore: "Origine non valida" }, 403);
      const no = s => new Response(null, { status: s, headers: { "access-control-allow-origin": gioco, "cache-control": "no-store", vary: "origin" } });
      if (+req.headers.get("content-length") > 200) return no(413);
      let x; try { x = JSON.parse((await req.text()).slice(0, 200)); } catch { return no(400); }
      const voce = x && `${x.tipo}_${x.cosa}`; if (!VOCI.includes(voce)) return no(400);
      if (!x.prova) await env.CONTI.getByName("tutto").segna(voce);
      return no(204);
    }
    // la pagina dei conti: serve la chiave che sta nel link di Michele; qui c'è solo la sua impronta
    if (url.pathname === "/api/conti") {
      if (origine && origine !== url.origin) return json({ errore: "Origine non valida" }, 403);
      if (await impronta(req.headers.get("x-chiave") || "") !== env.CHIAVE_CONTI) return json({ errore: "Per vedere i conti serve il link giusto." }, 403);
      return json(await env.CONTI.getByName("tutto").leggi());
    }
    return json({ errore: "Non trovato" }, 404);
  }
};
