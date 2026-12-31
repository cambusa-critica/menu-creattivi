/** Aspetto dell'app: chiaro, scuro, o come il telefono o il computer (predefinito). I colori sono in stile.css. */
export type Tema = 'auto' | 'chiaro' | 'scuro'

const CHIAVE = 'mc:tema' // letta anche da index.html, che mette il tema prima di disegnare la pagina
/** Lanciato quando l'aspetto cambia, per scelta dell'utente o del telefono. */
export const TEMA_CAMBIATO = 'mc:tema-cambiato'
const sistema = () => matchMedia('(prefers-color-scheme: dark)')

export function leggiTema(): Tema {
  try {
    const t = localStorage.getItem(CHIAVE)
    return t === 'chiaro' || t === 'scuro' ? t : 'auto'
  } catch { return 'auto' }
}

/** true se con questa scelta l'app è scura. */
export const scuro = (tema: Tema, sistemaScuro: boolean) => tema === 'scuro' || (tema === 'auto' && sistemaScuro)

function applica(tema = leggiTema()) {
  const s = scuro(tema, sistema().matches)
  document.documentElement.dataset.tema = s ? 'scuro' : 'chiaro'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s ? '#241a10' : '#f5b800')
  dispatchEvent(new Event(TEMA_CAMBIATO))
}

export function scegliTema(tema: Tema) {
  try {
    if (tema === 'auto') localStorage.removeItem(CHIAVE)
    else localStorage.setItem(CHIAVE, tema)
  } catch { /* memoria non disponibile: vale fino alla chiusura */ }
  applica(tema)
}

export function avviaTema() {
  applica()
  sistema().addEventListener('change', () => applica())
  // la scelta fatta in un'altra scheda vale anche qui
  addEventListener('storage', (e) => { if (e.key === CHIAVE) applica() })
}
