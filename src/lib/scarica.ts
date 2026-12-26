import { scriviFile } from './personali'
import type { MenuSalvato, Personale } from './tipi'

/** Salva ricette e menù in un file sul dispositivo. */
export function scarica(ricette: Personale[], nome: string, menu: MenuSalvato[] = []) {
  const url = URL.createObjectURL(new Blob([scriviFile(ricette, menu)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${nome}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
