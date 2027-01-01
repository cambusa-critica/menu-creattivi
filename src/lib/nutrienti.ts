import nutrientiJson from '../../data/nutrienti.json'
import { ingrediente, ingredientiPer, ricetta } from './dati'
import { doseFamiglia } from './famiglia'
import type { Dose, Famiglia, Pasto, Ricetta } from './tipi'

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

/** Somma di più piatti. */
export function somma(tutti: Valori[]): Valori {
  const t: Valori = { kcal: 0, carboidrati: 0, grassi: 0, proteine: 0, mancano: [], qb: false, qbGrassi: false }
  for (const v of tutti) {
    for (const k of ['kcal', 'carboidrati', 'grassi', 'proteine'] as const) t[k] += v[k]
    t.mancano = [...new Set([...t.mancano, ...v.mancano])]
    t.qb ||= v.qb
    t.qbGrassi ||= v.qbGrassi
  }
  return t
}

export interface GiornoValori { giorno: number; /** la frutta, in media */ frutta?: Valori; pasti: { pasto: Pasto; piatti: { r: Ricetta; valori: Valori }[] }[]; totale: Valori }

/** Una ricetta dell'utente già in menù può diventare un dolce o una base: le dosi sono di tutta la ricetta e di una porzione non si sa. */
const inMenu = (r: Ricetta, f: Famiglia): Valori => (r.resa ? { ...somma([]), mancano: [r.nome] } : valoriRicetta(r, f))

/** Per ogni giorno con almeno un pasto: i piatti con i loro valori e il totale (con la frutta, se c'è), per la porzione di un adulto. */
export function valoriSettimana(settimana: Pasto[], f: Famiglia, frutta?: Valori): GiornoValori[] {
  return [0, 1, 2, 3, 4, 5, 6].flatMap((giorno) => {
    const pasti = settimana.filter((p) => p.giorno === giorno)
      .map((pasto) => ({ pasto, piatti: pasto.piatti.flatMap((id) => { const r = ricetta(id); return r ? [{ r, valori: inMenu(r, f) }] : [] }) }))
      .filter((p) => p.piatti.length)
    return pasti.length ? [{ giorno, pasti, ...(frutta && { frutta }), totale: somma([...pasti.flatMap((p) => p.piatti.map((x) => x.valori)), ...(frutta ? [frutta] : [])]) }] : []
  })
}
