import ingredientiJson from '../../data/ingredienti.json'
import ricetteJson from '../../data/ricette.json'
import type { Categoria, Dose, Famiglia, Ingrediente, Ricetta } from './tipi'

export const GIORNI = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica']
export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
export const CATEGORIE: Record<Categoria, string> = {
  primo: 'Primo', secondo: 'Secondo', contorno: 'Contorno', piatto_unico: 'Piatto unico', pane: 'Pane',
  base: 'Salse, basi e impasti', dolce: 'Dolci',
}
/** Fino a questi minuti un piatto è «veloce». */
export const VELOCE = 30

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const RICETTE: Ricetta[] = (ricetteJson as Omit<Ricetta, 'id'>[]).map((r) => ({ ...r, id: slug(r.nome) }))
const perId = new Map(RICETTE.map((r) => [r.id, r]))
let personali = new Map<string, Ricetta>()
/** Le ricette scritte dall'utente: le imposta App a ogni disegno, prima delle pagine. */
export const impostaPersonali = (lista: Ricetta[]) => { personali = new Map(lista.map((r) => [r.id, r])) }
export const tutteLeRicette = () => [...RICETTE, ...personali.values()]
export const ricetta = (id: string) => perId.get(id) ?? personali.get(id)

export const INGREDIENTI = ingredientiJson as Ingrediente[]
const perNome = new Map(INGREDIENTI.map((i) => [i.nome.toLowerCase(), i]))
export const ingrediente = (nome: string) => perNome.get(nome.toLowerCase())

// di un ingrediente fuori elenco si sa solo quello che ha detto l'utente: se non lo sa, può essere carne o pesce
const carnePesce = (i: Dose) => ingrediente(i.nome)?.carnePesce ?? i.fuoriLista?.carnePesce ?? true
export const vegetariana = (r: Ricetta) => !r.ingredienti.some((i) => carnePesce(i) && !i.facoltativo)
/** Gli ingredienti come li usa questa famiglia: se è vegetariana, senza la carne e il pesce facoltativi. */
export const ingredientiPer = (r: Ricetta, f: Famiglia) => (f.vegetariana ? r.ingredienti.filter((i) => !(i.facoltativo && carnePesce(i))) : r.ingredienti)
export const allergeni = (voci: Dose[]) => [...new Set(voci.flatMap((i) => ingrediente(i.nome)?.allergeni ?? []))].sort()
/** Ingredienti fuori elenco: dei loro allergeni non si sa niente, e va detto. */
export const nonControllati = (voci: Dose[]) => voci.filter((i) => !ingrediente(i.nome)).map((i) => i.nome)

/** Tempo di lavoro e cottura, con l'avviso se c'è anche un'attesa. */
export const tempoRicetta = (r: Ricetta) => durata(r.minuti) + (r.prima ? ' + attesa' : '')

export function durata(minuti: number): string {
  if (minuti < 60) return `${minuti} min`
  const m = minuti % 60
  return `${Math.floor(minuti / 60)} h${m ? ` ${m}` : ''}`
}
