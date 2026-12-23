# Menù CreAttivi (versione di prova)

Il menù della settimana per la casa: persone di età diverse, piatti di stagione, sere veloci e giorni con calma,
lista della spesa per reparto. Gratis, senza pubblicità e senza registrazione.

**Provala qui: https://cambusa-critica.github.io/menu-creattivi/**

I dati (chi mangia, settimana, spesa) restano sul dispositivo. Osservazioni e ricette da correggere:
cambusecritiche.ricette@gmail.com

## Sviluppo

- `npm install`, poi `npm run dev` per provarla in locale
- `npm test` prova la logica; `npm run build && node tools/prova.mjs cartella` la prova in Chrome e salva le schermate
- ogni modifica su `main` viene provata e pubblicata da GitHub Actions

Le ricette vivono in `data/` e si modificano lì. Una parte è stata copiata una volta sola da
[Cambusa Critica](https://github.com/cambusa-critica/cambusa-critica) con `tools/importa.py`: i due progetti sono indipendenti.

Nei dati delle ricette: `gruppi` unisce i piatti quasi uguali (uno a settimana), `nonPer` le età per cui un piatto è
sconsigliato, `facoltativo` un ingrediente che si può togliere, `daRivedere` una ricetta non ancora provata.
Le dosi sono per una bambina di 10 anni, tranne dove c'è `resa` (salse, impasti e dolci: dosi totali); i coefficienti per età vengono dai LARN 2024 (SINU), con il calcolo in
`src/lib/larn.test.ts`. I minuti sono preparazione e cottura; ammolli e lievitazioni sono indicati a parte (`prima`).

Da fare: provare in cucina le ricette con `daRivedere` (51), uso senza rete.

## Licenze

- **Codice**: [GPL-3.0](LICENSE)
- **Contenuti** (ricette, testi, dati, immagini): [CC BY-NC-SA 4.0](LICENSE-CONTENT.md)
