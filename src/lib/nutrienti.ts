import nutrientiJson from '../../data/nutrienti.json'
import { ingrediente, ingredientiPer } from './dati'
import { doseFamiglia } from './famiglia'
import type { Dose, Famiglia, Ricetta } from './tipi'

/** Valori per 100 g di parte edibile, dalle tabelle CREA o, se lì mancano, USDA. */
export interface Nutrienti {
  kcal: number
  /** disponibili, cioè senza la fibra */
  carboidrati: number
  grassi: number
  proteine: number
  /** parte che si mangia, se la dose è con buccia, osso o guscio (assente = tutta) */
  netto?: number
  /** grammi di un pezzo, quando `pesoUnita` non c'è nell'elenco degli ingredienti */
  pezzo?: number
  fonte: string
  /** la tabella non ha proprio questo alimento: è il più simile, o un calcolo */
  circa?: boolean
}
const perNome = new Map(Object.entries(nutrientiJson as Record<string, Nutrienti>).map(([nome, n]) => [nome.toLowerCase(), n]))
export const nutrienti = (nome: string) => perNome.get(nome.toLowerCase())

/** Grammi che si mangiano di una dose; null se di un pezzo non si sa il peso. */
function grammi(i: Dose, n: Nutrienti): number | null {
  const netto = n.netto ?? 1
  if (i.unita === 'gr') return i.dose * netto
  // 1 ml pesa circa 1 g, l'olio un po' meno
  if (i.unita === 'ml') return i.dose * netto * (n.grassi > 90 ? 0.92 : 1)
  const peso = ingrediente(i.nome)?.pesoUnita ?? n.pezzo
  return peso === undefined ? null : i.dose * peso * netto
}

export interface Valori {
  kcal: number; carboidrati: number; grassi: number; proteine: number
  /** ingredienti con una dose, ma di cui non si sanno i valori o il peso */
  mancano: string[]
  /** ci sono ingredienti «q.b.», che non si contano */
  qb: boolean
  /** tra quelli «q.b.» c'è un olio o un grasso: il conto vero è più alto */
  qbGrassi: boolean
}

const UN_ADULTO = { adulto: 1 }

/** Valori della porzione di un adulto, o di tutta la ricetta se le dosi sono totali (`resa`), con gli ingredienti che usa questa famiglia. */
export function valoriRicetta(r: Ricetta, f: Famiglia): Valori {
  const v: Valori = { kcal: 0, carboidrati: 0, grassi: 0, proteine: 0, mancano: [], qb: false, qbGrassi: false }
  for (const i of ingredientiPer(r, f)) {
    const n = i.fuoriLista ? undefined : nutrienti(i.nome)
    if (i.unita === 'qb' || i.dose === 0) { v.qb = true; if (n && n.grassi > 80) v.qbGrassi = true; continue }
    const dose = r.resa ? i.dose : doseFamiglia(i.dose, i.unita, i.nome, { ...f, persone: UN_ADULTO }, i.cresceMeno)
    const g = n ? grammi({ ...i, dose }, n) : null
    if (!n || g === null) { v.mancano.push(i.nome); continue }
    for (const k of ['kcal', 'carboidrati', 'grassi', 'proteine'] as const) v[k] += (n[k] * g) / 100
  }
  return v
}

const it = (n: number) => n.toLocaleString('it-IT')
/** Arrotondati, perché sono stime: le kcal alla decina, i grammi all'unità. */
export const scriviKcal = (n: number) => (n > 0 && n < 5 ? 'meno di 5 kcal' : `${it(n < 20 ? Math.round(n) : Math.round(n / 10) * 10)} kcal`)
export const scriviGrammi = (n: number) => (n > 0.05 && n < 0.5 ? 'meno di 1 g' : `${it(Math.round(n))} g`)
