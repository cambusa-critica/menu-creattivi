# Stato del progetto e decisioni (per riprendere il lavoro)

Ultimo aggiornamento: 1 gennaio 2027. Come funziona il codice è nel [README](../README.md); qui ci sono app Android, Google Play e cose da fare.

## In breve

- App web (Vite + React + TypeScript) su https://cambusa-critica.github.io/menu-creattivi/ e **app Android** con Capacitor 9 (`android/`),
  dallo stesso codice. Motore e ricette sono separati da quelli di Cambusa Critica: questa è l'app per la casa, più sperimentale.
- Nessun dato raccolto: tutto resta nel `localStorage` (prefisso `mc:`) o in file che l'utente salva.
- `npm run build` fa il sito (`dist/`); `npm run build:app` la versione per l'app (`dist-app/`). Le differenze passano da `APP` in
  `src/lib/nativa.ts`: nell'app la nota «da rivedere» delle ricette **non si mostra** (resta sul sito e nei dati, per chi le controlla), la spesa e i
  file si condividono con il pannello di Android, il tasto «indietro» chiude la ricetta aperta.

## I menù della vecchia app

La vecchia app (Qt, 1.3, versionCode 4) aveva lo stesso identificativo e la stessa chiave di firma, quindi la nuova la aggiorna e trova i suoi dati.
Al primo avvio `src/lib/vecchiaApp.ts` legge `files/.config/Unknown Organization/libMenuCreAttivi.so.conf` e mette i menù in «I miei menù», una settimana
ogni 7 giorni. La vecchia app salvava la **posizione** del piatto nei suoi elenchi: `data/vecchia-app.json` la traduce (elenchi confrontati con l'APK
pubblicato; non va riordinato). Colazioni, merende e frutta non si recuperano (la frutta qui si sceglie per la settimana, non per pasto); il «Pranzo al sacco», il «Minestrone estivo» e la
«Focaccia rustica» non hanno un corrispondente, e l'app dice quanti piatti mancano.

## App Android in locale e su GitHub

    npm run build:android  # versione per l'app + copia in android/
    npm run android:apk    # APK di prova (serve l'SDK Android con JDK 21)

Senza SDK: ogni push su `main` produce l'APK di prova (Actions → esecuzione → Artifacts → `menu-creattivi-debug-apk`). Ha una firma diversa da quella dello
Store: non si installa sopra la vecchia app, che va prima disinstallata.

**Prima di un rilascio**: Actions → «Prova Android su emulatore» (`tools/prova-android.py`): avvio, recupero dei vecchi menù, condivisione, tasto «indietro».

I telefoni con il componente «Android System WebView» fermo a prima della versione 95 (2021) vedono `public/aggiorna.html`, che dice cosa aggiornare: di
solito si aggiorna da solo dal Play Store.

## Google Play: piano

- **Identificativo** `menu.creattivi`. Il versionCode si ricava dal `package.json` (2.2.0 → 20201; c'è un «+ 1» perché il 20000 era già di un AAB precedente): a ogni rilascio la versione deve aumentare.
- **Firma**: da attivare la Firma dell'app di Play, caricando la chiave originale (la stessa di Cambusa Critica). Noi firmiamo solo con la **chiave di
  caricamento**, la stessa di Cambusa Critica. Nessuna chiave va **mai** nel repository. Impronte SHA-256:
  - firma dell'app: `A2:CD:B6:43:40:94:95:9A:CB:1E:C6:38:E6:7B:D8:88:57:0E:3B:54:AB:7F:9D:F6:9F:90:47:C4:C9:73:61:21`;
  - caricamento: `C3:6F:11:56:B8:A4:49:00:75:BF:E5:96:CB:0E:98:28:55:C6:0D:1A:ED:5A:66:AD:C5:F1:64:20:A5:ED:A5:FE`.
- **Rilascio**: Actions → «Rilascio Android» → Run workflow (o un tag `v2.0.0`) produce l'AAB firmato `menu-creattivi-release-aab`, da caricare a mano. I
  secret `CC_UPLOAD_KEYSTORE_B64` e `CC_UPLOAD_KEYSTORE_PASSWORD` sono dell'organizzazione. In locale: `android/keystore.properties` o le variabili `MC_KEY…`.
- **Scheda e moduli**: tutto in [`store/scheda.md`](../store/scheda.md).
- **Ordine consigliato**: firma → test interno, aggiornando un telefono che ha la vecchia app con un menù salvato → produzione.
- **Regole contro le app ripetitive**: Google può contestare due app dello stesso sviluppatore troppo simili. Testi, schermate e grafica sono tutti diversi
  da quelli di Cambusa Critica, e devono restarlo.

## Da fare / in sospeso

- **2.2.0 (20201) preparata il 1° gennaio 2027**, da caricare a mano: è la 2.1.0 con la frutta della settimana, e ne prende il posto. La 2.0.0 (20001) è stata inviata in produzione il 31 dicembre 2026.
  Già nella 2.1.0 (20101, non si sa se caricata): grafica nuova, tema chiaro di partenza, «Scegli un piatto», avviso sulle uova della carbonara, peso senza baccello di fave e piselli nella spesa.
- Nella scheda dello Store sono da sostituire le schermate e il video: quelli in `store/` sono già con la grafica nuova. Nella descrizione si aggiunge la frutta.
- **Frutta della settimana** (1/1/2027): nell'app Android dalla 2.2.0. Una riga sola per tutta la settimana, con le porzioni al giorno a testa (scelta del proprietario).
- **Valori nutrizionali e tema scuro** sono nella 2.0.0 (dal 31 dicembre 2026; gli AAB creati prima non li hanno e non vanno caricati).
  Valori non trovati: carciofini sott'olio e seitan, che l'app indica come non contati.
- **Tema chiaro di partenza** (31/12/2026, dopo la 2.0.0): nell'app Android dalla 2.1.0. La 2.0.0 segue il telefono finché non si sceglie.
- **Grafica nuova** (31/12/2026, dopo la 2.0.0; bozze approvate dal proprietario): nell'app Android dalla 2.1.0. Regole da
  mantenere: un solo comando pieno per pagina; quello che si fa con un pasto sta nel pasto (`viste/Pasto.tsx`), quello che si fa con il menù sotto la settimana o
  in «⋯»; quattro misure di testo in `stile.css`; cinque voci in basso, le altre pagine hanno la freccia per tornare (`DENTRO` in `App.tsx`). «Oggi» guarda il
  giorno della settimana: il menù non ha date.
- Provare in cucina le ricette con `daRivedere` in `data/ricette.json` (53). Dosi ancora da confermare: aglio in Fave e erbette, Riso
  basmati con lenticchie gialle.
- Il sito ha ancora `noindex` (non compare su Google): toglierlo è una decisione del proprietario.
- Uso del sito senza rete (l'app Android funziona già senza).
