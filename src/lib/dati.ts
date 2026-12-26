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
const perVecchioId = new Map(RICETTE.flatMap((r) => (r.vecchiId ?? []).map((id) => [id, r] as const)))
export const tutteLeRicette = () => [...RICETTE, ...personali.values()]
export const ricetta = (id: string) => perId.get(id) ?? personali.get(id) ?? perVecchioId.get(id)

export const INGREDIENTI = ingredientiJson as Ingrediente[]
const perNome = new Map(INGREDIENTI.map((i) => [i.nome.toLowerCase(), i]))
export const ingrediente = (nome: string) => perNome.get(nome.toLowerCase())

// di un ingrediente fuori elenco si sa solo quello che ha detto l'utente: se non lo sa, può essere carne o pesce
const carnePesce = (i: Dose) => ingrediente(i.nome)?.carnePesce ?? i.fuoriLista?.carnePesce ?? true
export const vegetariana = (r: Ricetta) => !r.ingredienti.some((i) => carnePesce(i) && !i.facoltativo)
/** Gli ingredienti come li usa questa famiglia: se è vegetariana, senza la carne e il pesce facoltativi; se cucina senza glutine, con le versioni senza. */
export function ingredientiPer(r: Ricetta, f: Famiglia): Dose[] {
  const voci = f.vegetariana ? r.ingredienti.filter((i) => !(i.facoltativo && carnePesce(i))) : r.ingredienti
  if (!f.senzaGlutine || r.soloConGlutine) return voci
  // due farine diverse diventano la stessa: si sommano
  const unite = new Map<string, Dose>()
  for (const i of voci) {
    const nome = ingrediente(i.nome)?.senzaGlutine?.toLowerCase() ?? i.nome
    const k = `${nome}|${i.unita}`
    unite.set(k, { ...i, nome, dose: i.dose + (unite.get(k)?.dose ?? 0) })
  }
  return [...unite.values()]
}
const conGlutine = (nome: string) => ingrediente(nome)?.allergeni.includes('glutine') ?? false
/**
 * Perché una ricetta non va bene a chi cucina senza glutine: gli ingredienti con glutine che non si possono cambiare
 * e quelli fuori elenco, di cui non si sa niente. null = va bene, con gli ingredienti di `ingredientiPer`.
 */
export function problemiGlutine(r: Ricetta): { contiene: string[]; ignoti: string[] } | null {
  const contiene = r.ingredienti.map((i) => i.nome).filter((n) => conGlutine(n) && (r.soloConGlutine || !ingrediente(n)!.senzaGlutine))
  const ignoti = nonControllati(r.ingredienti)
  return contiene.length || ignoti.length ? { contiene, ignoti } : null
}
export const rischioGlutine = (nome: string) => ingrediente(nome)?.rischioGlutine ?? false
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
