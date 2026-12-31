import { Capacitor, SystemBarType, SystemBars, SystemBarsStyle, type PluginListenerHandle } from '@capacitor/core'
import { TEMA_CAMBIATO } from './tema'

/** true nella versione compilata per l'app Android (`vite build --mode app`), false nel sito. */
export const APP = import.meta.env.MODE === 'app'
/** true se si è davvero dentro l'app (la versione per l'app si può aprire anche in Chrome, per prove e schermate). */
const dentro = Capacitor.isNativePlatform()

/** Chi chiude il pannello di condivisione senza scegliere non ha fatto un errore. */
const annullata = (e: unknown) => /cancel/i.test((e as Error)?.message ?? '')

/** Apre il pannello di condivisione di Android; false se non si può. */
export async function condividiTesto(testo: string, titolo: string): Promise<boolean> {
  try {
    const { Share } = await import('@capacitor/share')
    await Share.share({ text: testo, title: titolo, dialogTitle: titolo })
    return true
  } catch (e) { return annullata(e) }
}

/** Scrive un file nella memoria temporanea dell'app e lo passa a chi sceglie l'utente (Drive, mail, file…); false se non si può. */
export async function condividiFile(nome: string, contenuto: string): Promise<boolean> {
  try {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
    const { uri } = await Filesystem.writeFile({ path: nome, data: contenuto, directory: Directory.Cache, encoding: Encoding.UTF8 })
    // senza titolo né testo: alcune app li manderebbero come messaggio al posto del file
    await Share.share({ files: [uri], dialogTitle: nome })
    return true
  } catch (e) { return annullata(e) }
}

/**
 * Scritte delle barre di sistema (ora, batteria, tasti) chiare o scure secondo quello che hanno dietro. Con un componente web dalla
 * versione 140 dietro c'è la pagina, che segue il tema scelto nell'app; con uno precedente la pagina si ferma prima e si vede la
 * finestra, che segue il tema del telefono (`sfondo_finestra`).
 */
function coloraBarre() {
  const dietroLaPagina = Number(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0) >= 140
  const s = dietroLaPagina ? document.documentElement.dataset.tema === 'scuro' : matchMedia('(prefers-color-scheme: dark)').matches
  for (const bar of [SystemBarType.StatusBar, SystemBarType.NavigationBar]) SystemBars.setStyle({ style: s ? SystemBarsStyle.Dark : SystemBarsStyle.Light, bar }).catch(() => {})
}

/** Avvio dentro l'app: barre di sistema leggibili nei due temi e tasto «indietro». */
export async function avviaApp() {
  if (!dentro) return
  coloraBarre()
  addEventListener(TEMA_CAMBIATO, coloraBarre)
  const { App } = await import('@capacitor/app')
  const indietro = ({ canGoBack }: { canGoBack: boolean }) => {
    // quello che è aperto sopra la pagina si chiude prima di cambiarla: prima la ricetta, poi il pasto da cui si è aperta
    const aperta = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)
    if (aperta) aperta.close()
    else if (canGoBack) history.back()
    else void App.exitApp()
  }
  // Capacitor toglie tutti gli ascoltatori quando la pagina comincia a caricarsi, e su un telefono lento lo fa dopo che l'app è già
  // partita: ci si registra di nuovo dopo qualche secondo e al primo tocco. Uno alla volta, per non rispondere due volte.
  let ultimo: PluginListenerHandle | undefined
  let coda = Promise.resolve()
  const ascolta = () => {
    coda = coda.then(async () => {
      await ultimo?.remove()
      ultimo = await App.addListener('backButton', indietro)
    }).catch(() => {})
  }
  ascolta()
  setTimeout(ascolta, 4000)
  addEventListener('pointerdown', ascolta, { once: true, capture: true })
}

/**
 * Il file delle impostazioni della vecchia app (Qt, versione 1.3), dove dopo l'aggiornamento restano i menù salvati.
 * null se non c'è. Non modifica nulla.
 */
export async function impostazioniVecchiaApp(): Promise<string | null> {
  if (!dentro) return null
  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
  const leggi = async (path: string) => {
    try {
      const { data } = await Filesystem.readFile({ path, directory: Directory.Data, encoding: Encoding.UTF8 })
      return typeof data === 'string' ? data : null
    } catch { return null }
  }
  const noto = await leggi('.config/Unknown Organization/libMenuCreAttivi.so.conf')
  if (noto) return noto
  // altrimenti: un file .conf o .ini con dei menù ([cat_N]) nelle prime cartelle
  const cerca = async (cartella: string, livello: number): Promise<string | null> => {
    let files
    try { ({ files } = await Filesystem.readdir({ path: cartella, directory: Directory.Data })) } catch { return null }
    for (const f of files) {
      const path = cartella ? `${cartella}/${f.name}` : f.name
      if (f.type === 'directory') {
        const trovato = livello < 3 && await cerca(path, livello + 1)
        if (trovato) return trovato
      } else if (/\.(conf|ini)$/i.test(f.name)) {
        const testo = await leggi(path)
        if (testo && /^\[cat_\d\]/m.test(testo)) return testo
      }
    }
    return null
  }
  return cerca('', 0)
}
