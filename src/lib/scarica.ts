import { APP, condividiFile } from './nativa'
import { scriviFile } from './personali'
import type { MenuSalvato, Personale } from './tipi'

/** Salva ricette e menù in un file: nel browser si scarica, nell'app si sceglie dove metterlo dal pannello di Android. */
export function scarica(ricette: Personale[], nome: string, menu: MenuSalvato[] = []) {
  const contenuto = scriviFile(ricette, menu)
  if (APP) return void condividiFile(`${nome}.json`, contenuto).then((ok) => { if (!ok) alert('Il file non è stato salvato: riprova.') })
  const url = URL.createObjectURL(new Blob([contenuto], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${nome}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
