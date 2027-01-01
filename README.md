# Penitenziagite!

Gioco da tavolo a turni con dadi e carte, da 2 a 6 giocatori: online con gli amici, contro il computer o sullo stesso schermo.

Si gioca qui: https://mikegsllo94.github.io/penitenziagite/

Le partite online collegano direttamente i browser dei giocatori con [PeerJS](https://peerjs.com) (licenza in `peerjs-licenza.txt`).

## Il conto delle partite

Quando una partita comincia e quando finisce, il gioco manda a un piccolo server su Cloudflare solo due parole: `iniziate` o `finite`, e `giocatori` o `computer`. Il server somma i numeri giorno per giorno (ora italiana). Non salva nomi, mosse, indirizzi o altri dati. Il tutorial e le partite di soli computer non si contano.

- `server/` e `wrangler.jsonc`: il server (Workers con Durable Objects, piano gratuito). Cloudflare lo aggiorna da solo a ogni modifica del ramo `main`.
- `conto.js`: la parte nel gioco. L'indirizzo del server sta in `SERVER`; finché è vuoto non si conta niente.
- La pagina `/conti` del server si apre solo con il link con la chiave. In `wrangler.jsonc` c'è solo l'impronta SHA-256 della chiave (`CHIAVE_CONTI`). Per cambiarla si sceglie una chiave nuova, lunga e a caso, e si sostituisce l'impronta: `printf %s 'chiave nuova' | sha256sum`.
