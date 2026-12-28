import type { Famiglia, Fascia } from './tipi'

/**
 * Quanto mangia ogni fascia rispetto alla persona di riferimento delle ricette (bambina di 10 anni, 1850 kcal).
 * Fonte: SINU, LARN V revisione (2024), tabelle riassuntive, fabbisogno energetico medio con PAL 1,6;
 * media di maschi e femmine e delle età della fascia, arrotondata a 0,05. Il calcolo è in larn.test.ts.
 * Gli anziani dei LARN hanno 60-80 anni: oltre gli 80 non c'è un valore.
 */
export const FASCE: { id: Fascia; nome: string; coeff: number }[] = [
  { id: 'adulto', nome: '18-59 anni', coeff: 1.3 },
  { id: '60+', nome: 'Dai 60 anni', coeff: 1.1 },
  { id: '15-17', nome: '15-17 anni', coeff: 1.4 },
  { id: '11-14', nome: '11-14 anni', coeff: 1.2 },
  { id: '7-10', nome: '7-10 anni', coeff: 0.95 },
  { id: '4-6', nome: '4-6 anni', coeff: 0.8 },
  { id: '1-3', nome: '1-3 anni', coeff: 0.65 },
]

export const FAMIGLIA_INIZIALE: Famiglia = { persone: { adulto: 2, '7-10': 1 }, vegetariana: false }

export const quanti = (f: Famiglia) => FASCE.reduce((n, x) => n + (f.persone[x.id] ?? 0), 0)

/** Le cose che si contano (uova, limoni, spicchi): al massimo una porzione intera a testa. */
const A_PEZZI = new Set(['unità', 'bustina', 'spicchio'])
const nonCresce = (unita: string, nome: string) => A_PEZZI.has(unita) || nome.toLowerCase() === 'olio evo'

export function doseFamiglia(dose: number, unita: string, nome: string, f: Famiglia, cresceMeno = false): number {
  const intera = nonCresce(unita, nome)
  const porzioni = FASCE.reduce((t, x) => t + (f.persone[x.id] ?? 0) * (intera ? Math.min(1, x.coeff) : x.coeff), 0)
  // con la radice, per 4 volte le persone ne serve il doppio
  return dose * (cresceMeno && porzioni > 1 ? Math.sqrt(porzioni) : porzioni)
}

/** Il contrario: da una dose scritta per `adulti` persone a quella di riferimento. */
export const doseRiferimento = (dose: number, unita: string, nome: string, adulti: number) =>
  dose / adulti / (nonCresce(unita, nome) ? 1 : FASCE.find((x) => x.id === 'adulto')!.coeff)

const PLURALE: Record<string, string> = { bustina: 'bustine', spicchio: 'spicchi' }
const num = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 2 })
const multiplo = (n: number, passo: number) => Math.ceil(n / passo - 1e-9) * passo

/** Quantità leggibile e comoda da pesare in casa; si arrotonda sempre per eccesso. */
export function scriviDose(dose: number, unita: string): string {
  if (unita === 'qb' || dose === 0) return 'q.b.'
  if (A_PEZZI.has(unita)) {
    const n = Math.ceil(dose - 1e-9)
    return unita === 'unità' ? `${n}` : `${n} ${n === 1 ? unita : PLURALE[unita]}`
  }
  const u = unita === 'gr' ? 'g' : unita
  if (dose > 990) return `${num(multiplo(dose, 50) / 1000)} ${u === 'g' ? 'kg' : 'l'}`
  return `${num(multiplo(dose, dose < 10 ? 1 : dose < 100 ? 5 : 10))} ${u}`
}
