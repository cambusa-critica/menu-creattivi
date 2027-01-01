import { nonControllati, ricetta } from './dati'
import { conFrutta, fruttaFuoriStagione } from './frutta'
import { PLURALI } from './stagione'
import type { Frutta, Pasto, Ricetta } from './tipi'

/**
 * Voto della settimana, con le stesse frequenze e gli stessi pesi di Cambusa Critica
 * (Linee guida per una sana alimentazione, CREA 2018), ma solo su quello che qui si pianifica: pranzi, cene e frutta.
 * La frutta conta da quando la si sceglie (o si sceglie «Niente»): i menù salvati prima tengono il loro voto.
 * Dolci, colazioni e cereali integrali l'app non li conosce, quindi non entrano nel conto.
 */
const REGOLE: { gruppo: string; nome: string; max: number; almeno: boolean; punti: (n: number) => number; consiglio: string }[] = [
  { gruppo: 'VERDURA', nome: 'Verdura', max: 10, almeno: true, punti: (n) => (n >= 14 ? 10 : n > 9.5 ? 8 : 0), consiglio: 'almeno una volta a pasto' },
  { gruppo: 'LEGUMI', nome: 'Legumi', max: 10, almeno: true, punti: (n) => (n > 2 ? 10 : n > 1 ? 7 : n > 0 ? 5 : 0), consiglio: 'più di 2 volte a settimana' },
  { gruppo: 'PESCE', nome: 'Pesce', max: 5, almeno: true, punti: (n) => (n >= 2 ? 5 : n >= 1 ? 3 : 0), consiglio: 'almeno 2 volte a settimana' },
  { gruppo: 'CARNEROSSA', nome: 'Carne rossa', max: 10, almeno: false, punti: (n) => (n <= 1 ? 10 : n <= 2 ? 5 : 0), consiglio: 'al massimo 1 volta a settimana' },
  { gruppo: 'CARNEBIANCA', nome: 'Carne bianca', max: 5, almeno: false, punti: (n) => (n <= 3 ? 5 : 0), consiglio: 'al massimo 3 volte a settimana' },
  { gruppo: 'AFFETTATO', nome: 'Salumi', max: 10, almeno: false, punti: (n) => (n <= 1 ? 10 : n <= 2 ? 7 : n <= 3 ? 3 : 0), consiglio: 'al massimo 1 volta a settimana' },
  { gruppo: 'UOVA', nome: 'Uova', max: 10, almeno: false, punti: (n) => (n <= 3 ? 10 : n <= 4 ? 5 : 0), consiglio: 'al massimo 3 volte a settimana' },
  { gruppo: 'FORMAGGIO', nome: 'Formaggio', max: 5, almeno: false, punti: (n) => (n <= 3 ? 5 : n <= 5 ? 3 : 0), consiglio: 'al massimo 3 volte a settimana' },
  { gruppo: 'PATATE', nome: 'Patate', max: 5, almeno: false, punti: (n) => (n <= 2 ? 5 : 0), consiglio: 'al massimo 2 volte a settimana' },
]
/** Al giorno, a testa. Con 2 porzioni il massimo, come in Cambusa Critica; una sola vale la metà. */
const PUNTI_FRUTTA = [0, 5, 10, 10]
/** Con meno pasti il voto non direbbe niente. */
export const MINIMO_PASTI = 4

export interface Criterio { nome: string; volte: number; /** al posto di «volte», per la frutta */ quanto?: string; punti: number; max: number; consiglio: string; problema?: 'poco' | 'troppo'; piatti: string[] }
export interface Voto { voto: number; criteri: Criterio[]; fuoriStagione: string[]; fuoriElenco: string[] }

/** Di stagione si intende anche nel mese prima e in quello dopo. */
export const fuoriStagione = (r: Ricetta, mese: number) => ![mese, (mese % 12) + 1, ((mese + 10) % 12) + 1].some((m) => r.mesi.includes(m))

export function valuta(settimana: Pasto[], vegetariana: boolean, mese: number, frutta: Frutta | null = null): Voto | null {
  const pasti = settimana.map((p) => p.piatti.map((id) => ricetta(id)).filter((r) => !!r)).filter((p) => p.length)
  if (pasti.length < MINIMO_PASTI) return null
  const piatti = pasti.flat()
  const criteri = REGOLE.filter((x) => !(vegetariana && x.gruppo === 'PESCE')).map((x): Criterio => {
    const dove = piatti.filter((r) => r.etichette.includes(x.gruppo))
    // «almeno»: si riporta ai 14 pasti della settimana; «al massimo»: si contano le volte vere, degli altri pasti non si sa
    const punti = x.punti(x.almeno ? (dove.length * 14) / pasti.length : dove.length)
    return { nome: x.nome, volte: dove.length, punti, max: x.max, consiglio: x.consiglio, piatti: [...new Set(dove.map((r) => r.nome))], ...(punti < x.max && { problema: x.almeno ? 'poco' as const : 'troppo' as const }) }
  })
  if (frutta) {
    const n = conFrutta(frutta) ? frutta.porzioni : 0
    criteri.splice(1, 0, { nome: 'Frutta', volte: n, quanto: n ? `${n} al giorno a testa` : 'niente', punti: PUNTI_FRUTTA[n], max: 10, consiglio: 'almeno 2 porzioni al giorno', piatti: [], ...(PUNTI_FRUTTA[n] < 10 && { problema: 'poco' as const }) })
  }
  const fuori = [...new Set([...piatti.filter((r) => fuoriStagione(r, mese)).map((r) => r.nome), ...(conFrutta(frutta) ? fruttaFuoriStagione(frutta, mese).map((n) => PLURALI[n] ?? n) : [])])]
  const somma = (k: 'punti' | 'max') => criteri.reduce((t, c) => t + c[k], 0)
  return {
    voto: Math.max(0, Math.round((100 * somma('punti')) / somma('max')) - Math.min(5, fuori.length)),
    criteri, fuoriStagione: fuori, fuoriElenco: [...new Set(piatti.flatMap((r) => nonControllati(r.ingredienti)))],
  }
}
