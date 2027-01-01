import { INGREDIENTI } from './dati'
import { doseRiferimento } from './famiglia'
import { nutrienti, somma, type Valori } from './nutrienti'
import type { Dose, Frutta, Pasto } from './tipi'

/** Una porzione da adulto è di 150 g al netto degli scarti (porzioni standard dei LARN, SINU); per le altre età si adatta come le ricette. */
export const PORZIONE = 150
export const PORZIONI_INIZIALI = 2
/** Quanti frutti diversi si propongono per una settimana. */
const QUANTI = 4

/** Si trovano nell'elenco, ma non sono frutta da tavola: il mais, e le castagne, che contano come i cereali. */
const NON_DA_TAVOLA = new Set(['Pannocchie di mais', 'Castagne'])
/** Solo se li sceglie l'utente: a chili costano troppo, o (il pompelmo) non vanno d'accordo con molti farmaci. */
const SOLO_A_MANO = new Set(['Lamponi', 'Mirtilli', 'More', 'Melagrana', 'Pompelmo'])
export const FRUTTI = INGREDIENTI.filter((i) => i.mesi && !i.gruppo && !NON_DA_TAVOLA.has(i.nome))
const perNome = new Map(FRUTTI.map((i) => [i.nome, i]))

export const inStagione = (nome: string, mese: number) => perNome.get(nome)?.mesi?.includes(mese) ?? false
/** Come per i piatti, nel voto va bene anche il mese prima e quello dopo. */
export const fruttaFuoriStagione = (f: Frutta, mese: number) => f.scelte.filter((n) => ![mese, (mese % 12) + 1, ((mese + 10) % 12) + 1].some((m) => inStagione(n, m)))
/** C'è frutta da comprare e da contare. */
export const conFrutta = (f: Frutta | null): f is Frutta => !!f && f.porzioni > 0 && f.scelte.length > 0

/** Dalla memoria o da un file; null se non c'è o non si legge. I frutti sconosciuti si tolgono. */
export function leggiFrutta(x: unknown): Frutta | null {
  const f = x as Frutta
  if (!f || typeof f !== 'object' || !Number.isInteger(f.porzioni) || f.porzioni < 0 || f.porzioni > 3 || !Array.isArray(f.scelte)) return null
  return { porzioni: f.porzioni, scelte: [...new Set(f.scelte)].filter((n) => perNome.has(n)), ...(f.aMano === true && { aMano: true }) }
}
export const stessaFrutta = (a: Frutta | null, b: Frutta | null) => JSON.stringify(a && [a.porzioni, [...a.scelte].sort()]) === JSON.stringify(b && [b.porzioni, [...b.scelte].sort()])

/** La frutta per una settimana nuova. Quella scelta a mano resta, finché è di stagione. */
export function proponiFrutta(mese: number, porzioni: number, prima: Frutta | null = null, caso: () => number = Math.random): Frutta {
  const tenute = prima?.aMano ? prima.scelte.filter((n) => inStagione(n, mese)) : []
  if (tenute.length) return { porzioni, scelte: tenute, aMano: true }
  const buoni = FRUTTI.filter((i) => inStagione(i.nome, mese) && !SOLO_A_MANO.has(i.nome)).map((i) => i.nome)
  const scelte: string[] = []
  while (scelte.length < QUANTI && buoni.length) scelte.push(...buoni.splice(Math.floor(caso() * buoni.length), 1))
  return { porzioni, scelte: scelte.sort((a, b) => a.localeCompare(b, 'it')) }
}

export const giorniDelMenu = (settimana: Pasto[]) => new Set(settimana.filter((p) => p.piatti.length).map((p) => p.giorno)).size

/** La frutta da comprare per i giorni del menù, divisa in parti uguali: dosi per la persona di riferimento, con buccia e scarti. */
export function dosiFrutta(f: Frutta | null, giorni: number): Dose[] {
  if (!conFrutta(f) || !giorni) return []
  return f.scelte.map((nome) => ({ nome, unita: 'gr', dose: doseRiferimento((PORZIONE * f.porzioni * giorni) / f.scelte.length / (nutrienti(nome)?.netto ?? 1), 'gr', nome, 1) }))
}

/** In media, la frutta di un giorno per un adulto. */
export function valoriFrutta(f: Frutta | null): Valori | undefined {
  if (!conFrutta(f)) return undefined
  const v = somma([])
  const grammi = (PORZIONE * f.porzioni) / f.scelte.length
  for (const nome of f.scelte) {
    const n = nutrienti(nome)
    if (!n) { v.mancano.push(nome); continue }
    for (const k of ['kcal', 'carboidrati', 'grassi', 'proteine'] as const) v[k] += (n[k] * grammi) / 100
  }
  return v
}
