# Scheda Google Play

Materiale per la scheda dello Store e per i moduli della Play Console. Le immagini sono in questa cartella:

| File | Dove va nella Play Console |
|---|---|
| `icon-512.png` | Icona dell'app (512×512) |
| `feature-graphic.png` | Grafica di primo piano (1024×500). Sorgente: `feature-graphic.html` |
| `screenshots/*.png` | Screenshot per cellulari (1080×1920), nell'ordine dei numeri |
| `screenshots-tablet-7/*.png` | Screenshot per tablet da 7 pollici (1920×1080) |
| `screenshots-tablet-10/*.png` | Screenshot per tablet da 10 pollici (2560×1440) |
| `descrizione-breve.txt`, `descrizione-completa.txt` | I testi qui sotto, pronti da copiare e incollare (sono la fonte: se cambi un testo, aggiorna anche questo file) |

Gli screenshot si rigenerano con `npm run build:app` e poi `node tools/schermate-store.mjs telefono` (o `tablet-7`, `tablet-10`);
icona e grafica con `python3 tools/icone.py`. Carica gli screenshot **uno alla volta, nell'ordine dei numeri**: tutti insieme, la Play
Console li mette in ordine sparso.

## Scheda principale dello Store

**Nome dell'app** (max 30 caratteri)

> Menù CreAttivi

**Descrizione breve** (max 80 caratteri)

> Il menù della settimana per la famiglia: sano, di stagione, con la spesa pronta.

**Descrizione completa** (max 4000 caratteri)

> Cosa si mangia questa settimana? Menù CreAttivi lo decide con te in pochi secondi, e scrive anche la lista della spesa.
>
> È un'app GRATUITA per chi cucina a casa: propone pranzi e cene sani, vari e di stagione, con le dosi giuste per chi si siede a tavola.
>
> UN MENÙ SU MISURA
> Dici quando cucini e quanto tempo hai: piatti pronti in 30 minuti per le sere di corsa, lasagne, arrosti e pizza fatta in casa per i giorni con calma. L'app prepara la settimana. Se un piatto non ti convince lo cambi, se un pasto ti piace lo blocchi, se un giorno sei fuori lo togli.
>
> DOSI PER OGNI ETÀ
> Due adulti e una bambina, o una casa con nonni e ragazzi: indichi quante persone mangiano e di che età, e ricette e spesa si adattano. I fabbisogni vengono dalle tabelle ufficiali (LARN, SINU). C'è anche la cucina vegetariana.
>
> LA SPESA È GIÀ SCRITTA
> Tutto quello che serve per la settimana, diviso per reparto, da spuntare mentre compri. Con un tocco mandi quello che manca a chi passa al supermercato.
>
> ANCHE LA FRUTTA
> Ogni menù propone la frutta di stagione per tutta la settimana. Scegli quale e quante porzioni al giorno, e le quantità finiscono nella spesa.
>
> IL VOTO DELLA SETTIMANA
> Un voto da 0 a 100 dice se il menù è equilibrato, secondo le frequenze delle Linee guida per una sana alimentazione del CREA: abbastanza verdura, frutta, legumi e pesce, non troppa carne rossa, salumi e formaggi.
>
> VALORI NUTRIZIONALI
> Energia, carboidrati, grassi e proteine di ogni piatto, di ogni giornata e di tutta la settimana. Sono stime dalle tabelle del CREA e dell'USDA: un'informazione, non un consiglio dietetico.
>
> OLTRE 200 RICETTE
> Dai classici di casa a piatti più fantasiosi: dahl di lenticchie, shakshuka, canederli, risotto alla barbabietola, tacos da comporre a tavola. Con ingredienti, preparazione, tempi e che cosa pensare prima, come ammolli e lievitazioni.
>
> LE TUE RICETTE E I TUOI MENÙ
> • Scrivi le ricette di famiglia e usale nel menù insieme alle altre
> • Metti da parte le settimane riuscite e richiamale quando vuoi: se qualche piatto è fuori stagione, l'app sostituisce solo quello
> • Salva tutto in un file per portarlo su un altro dispositivo
>
> FRUTTA E VERDURA DI STAGIONE
> Il calendario mese per mese, con le ricette da fare con quello che trovi.
>
> SEMPLICE E RISPETTOSA
> Senza pubblicità e senza registrazione. Funziona anche senza connessione. Ha anche il tema scuro. Non raccoglie dati: menù e ricette restano sul telefono.
>
> ALLERGIE E CELIACHIA
> L'app segnala gli allergeni degli ingredienti e ha un filtro per il glutine, ma ricette e menù NON sono pensati per celiaci né per chi ha allergie: controlla sempre le etichette e, nel dubbio, chiedi al medico. L'app non dà consigli medici.
>
> Hai già la vecchia versione? I menù che avevi salvato vengono recuperati al primo avvio.
>
> Menù CreAttivi è un progetto open source di volontari, senza fini commerciali, dal gruppo che ha creato Cambusa Critica. Il codice è su GitHub: github.com/cambusa-critica/menu-creattivi
>
> Si usa anche dal computer: cambusa-critica.github.io/menu-creattivi
>
> Suggerimenti o ricette da proporre? Scrivici a cambusecritiche.ricette@gmail.com

## Note di rilascio della 2.2.0 (max 500 caratteri)

Da incollare nel campo «Note di rilascio» quando si crea la release. Valgono per chi arriva dalla 1.3 e per chi ha già la 2.0.0 o la 2.1.0:

```
<it-IT>
Menù CreAttivi rinasce, con una grafica nuova e più semplice:
• «Oggi»: cosa si mangia stasera e nei prossimi giorni
• il menù della settimana in pochi secondi, sano e di stagione
• frutta: scegli quale e quante porzioni
• cambi un piatto o lo scegli fra oltre 200 ricette, anche tue
• dosi per ogni età, dai bambini ai nonni
• spesa per reparto, da condividere
• voto della settimana e valori nutrizionali
• tema chiaro o scuro
Pranzi e cene dei menù salvati con la vecchia versione restano.
</it-IT>
```

## Impostazioni dello Store

- **Categoria**: Cibo e bevande.
- **Tag**: ricette, pianificazione pasti, alimentazione.
- **E-mail di contatto**: cambusecritiche.ricette@gmail.com
- **Sito web**: https://cambusa-critica.github.io/menu-creattivi/
- **Informativa sulla privacy**: https://cambusa-critica.github.io/menu-creattivi/privacy.html

## Contenuti dell'app (Policy → Contenuti dell'app)

- **Informativa sulla privacy**: l'URL sopra.
- **Accesso all'app**: tutte le funzionalità sono disponibili senza limitazioni di accesso.
- **Annunci**: l'app non contiene annunci.
- **Classificazione dei contenuti**: categoria "Tutti gli altri tipi di app". Rispondi No a tutte le domande su violenza, sesso,
  linguaggio, droghe, gioco d'azzardo e interazione tra utenti: le ricette scritte dall'utente restano sul suo telefono e non si
  pubblicano dentro l'app. Le bevande alcoliche non compaiono. Ci si aspetta "3+" / "PEGI 3".
- **Pubblico di destinazione**: 18 anni e oltre. L'app è per gli adulti che cucinano; l'età dei bambini serve solo per le dosi. Alla
  domanda se l'app possa attrarre involontariamente i bambini: No. Non ci sono personaggi, giochi o grafica per bambini.
- **Sicurezza dei dati**: l'app raccoglie o condivide dati utente? **No**. Con questa risposta le altre domande non compaiono.
- **App per la salute**: se compare la dichiarazione, l'app dà informazioni su alimentazione e nutrizione, senza funzioni mediche e
  senza raccolta di dati sanitari.
  Dichiarata a dicembre 2026 la voce su peso e abitudini alimentari: copre anche i valori nutrizionali.
- **App di notizie, governative, finanziarie**: No.
- **ID pubblicità**: l'app non usa l'ID pubblicità.

## Video promozionale

`video/menu-creattivi-promo.mp4` (1920×1080, circa 63 s, senza audio). Google Play vuole un link a YouTube: video pubblico o "non in
elenco", senza pubblicità né monetizzazione; il link va in Scheda dello Store → Video. Per rifarlo dopo una modifica:

    npm run build:app
    node tools/video-riprese.mjs store/video/riprese
    python3 tools/video-monta.py store/video/riprese store/video/menu-creattivi-promo.mp4

Le didascalie sono in `tools/video-monta.py` (CAPTIONS), il percorso nell'app in `tools/video-riprese.mjs`.
