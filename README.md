# Menù CreAttivi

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
sconsigliato, `facoltativo` un ingrediente che si può togliere, `cresceMeno` uno (lievito, aromi) che con tante persone aumenta meno, `daRivedere` una ricetta non ancora provata (il sito lo dice, l'app Android no).
Le dosi sono per una bambina di 10 anni, tranne dove c'è `resa` (salse, impasti e dolci: dosi totali); i coefficienti per età vengono dai LARN 2024 (SINU), con il calcolo in
`src/lib/larn.test.ts`. I minuti sono preparazione e cottura; ammolli e lievitazioni sono indicati a parte (`prima`).

Ogni utente può scrivere ricette sue (`src/lib/personali.ts`): restano sul dispositivo, si salvano in un file e si possono
mandare al team per mail, con in fondo i dati pronti da importare. Gruppi alimentari e stagione si ricavano dagli ingredienti
(`src/lib/gruppi.ts`). Tra gli ingredienti si accettano solo quelli dell'elenco; quello che manca si scrive tra
le «aggiunte alla spesa»: va nella lista, non conta nel voto e i suoi allergeni sono indicati come non controllati: quello che non si sa non va mai mostrato come assente.

`data/ingredienti.json` contiene anche ingredienti che le ricette dell'app non usano, per chi scrive le proprie. Per ognuno:
reparto, allergeni, carne o pesce, gruppo alimentare e mesi di stagione (se manca, tutto l'anno).

Valori nutrizionali (`src/lib/nutrienti.ts`, `data/nutrienti.json`): kcal, carboidrati disponibili, grassi e proteine per 100 g di ogni
ingrediente, con la fonte: il codice delle [Tabelle di composizione degli alimenti del CREA](https://www.alimentinutrizione.it/tabelle-nutrizionali)
o, se lì mancano, il numero (FDC ID) di [FoodData Central, SR Legacy](https://fdc.nal.usda.gov/) dell'USDA; `circa` vuol dire che la voce è solo la più simile.
`netto` è la parte che si mangia quando la dose ha buccia, osso o guscio, `pezzo` i grammi di un pezzo. La scheda mostra la porzione di un adulto (o tutta la
ricetta, se c'è `resa`), arrotondata: è una stima a crudo, senza i «q.b.». La pagina `#valori` (dalla settimana, «⋯») somma pranzi e cene di ogni giorno e della settimana. Un ingrediente nuovo va aggiunto anche lì (`src/lib/nutrienti.test.ts`).

Tema chiaro e scuro (`src/lib/tema.ts`): si sceglie in fondo a «Chi mangia», di partenza è chiaro e «Automatico» segue il telefono. I colori stanno solo nelle variabili in testa a
`src/stile.css`, le stesse nei due blocchi; nell'app Android la finestra dietro la pagina ha i suoi in `values/colors.xml` e `values-night/colors.xml`.

Filtro glutine: le ricette **non sono pensate per celiaci** e l'app lo dice ovunque il filtro è attivo (`src/viste/Glutine.tsx`); di una
ricetta non si scrive mai che è «senza glutine». Il filtro (`problemiGlutine` e `ingredientiPer` in `src/lib/dati.ts`) segue l'[ABC della dieta del celiaco](https://www.celiachia.it/dieta-senza-glutine/labc-della-dieta-del-celiaco/)
dell'AIC, letto a dicembre 2026. Negli ingredienti l'allergene `glutine` vuol dire vietato, `senzaGlutine` è la versione che lo sostituisce,
`rischioGlutine` un prodotto che va bene solo con la scritta «senza glutine». Nelle ricette `soloConGlutine` esclude quelle che con la farina o il pane
senza glutine andrebbero rifatte. Un ingrediente nuovo o una ricetta nuova vanno controllati anche per questo (`src/lib/glutine.test.ts`).

Ogni pasto ha una struttura (`STRUTTURE` in `src/lib/settimana.ts`): piatto unico, solo primo, solo secondo, primo e secondo; l'app la
sceglie quando crea il menù e chi la usa la cambia dal pasto. Non si salva: si ricava dai piatti. Un primo da solo si propone al massimo in un pasto su quattro.

«I miei menù» (`src/lib/menu.ts`): settimane salvate con un nome sul dispositivo, da richiamare o portare altrove con un file. Quando se ne
usa una, l'app dice quali piatti oggi non vanno (stagione, vegetariani, glutine, età) e cambia solo quelli. Le ricette si riconoscono dal nome: chi ne
rinomina una mette il vecchio id in `vecchiId`, e ogni ricetta nuova va aggiunta a `data/id-pubblicati.json` (`src/lib/menu.test.ts` lo controlla).

Frutta e verdura di stagione (`src/lib/stagione.ts`, pagina `#stagione`): usa i `mesi` degli ingredienti, gli stessi con cui si scelgono le ricette.

Il voto della settimana (`src/lib/voto.ts`) usa frequenze e pesi di Cambusa Critica, su pranzi, cene e frutta.

Frutta (`src/lib/frutta.ts`): si sceglie per tutta la settimana, non giorno per giorno. Ogni menù nuovo ne propone quattro di stagione, 2 porzioni
al giorno a testa (150 g senza scarti per un adulto, come nei LARN). Entra nella spesa, nel voto e nei valori nutrizionali. Un menù salvato prima che
ci fosse non ha il campo `frutta`: si legge come sempre e il suo voto non cambia finché non la si aggiunge.

Chi prova l'app ha già dati salvati (`mc:…` nel browser) e file esportati: ogni versione deve continuare a leggerli.

App Android, Google Play e cose da fare: [`docs/stato-progetto.md`](docs/stato-progetto.md). Materiale per lo Store in `store/`.

## Licenze

- **Codice**: [GPL-3.0](LICENSE)
- **Contenuti** (ricette, testi, dati, immagini): [CC BY-NC-SA 4.0](LICENSE-CONTENT.md)
