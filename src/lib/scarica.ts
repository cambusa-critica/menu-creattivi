import { scriviFile } from './personali'
import type { Personale } from './tipi'

/** Salva le ricette in un file sul dispositivo. */
export function scarica(ricette: Personale[], nome: string) {
  const url = URL.createObjectURL(new Blob([scriviFile(ricette)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${nome}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
