// Il contatore: quante partite iniziate e finite, giorno per giorno. Solo numeri: niente nomi, codici o indirizzi.
import { DurableObject } from "cloudflare:workers";

export const VOCI = ["giocatori_iniziate", "giocatori_finite", "computer_iniziate", "computer_finite"];
const oggi = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());      // 2027-01-01

export class Conta extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS giorni (giorno TEXT PRIMARY KEY, ${VOCI.map(v => v + " INTEGER NOT NULL DEFAULT 0").join(", ")})`);
  }
  async segna(voce) { if (VOCI.includes(voce)) this.ctx.storage.sql.exec(`INSERT INTO giorni (giorno, ${voce}) VALUES (?, 1) ON CONFLICT (giorno) DO UPDATE SET ${voce} = ${voce} + 1`, oggi()); }
  async leggi() { return { oggi: oggi(), giorni: this.ctx.storage.sql.exec("SELECT * FROM giorni ORDER BY giorno DESC").toArray() }; }
}
