import { MESI, ingrediente } from './dati'
import type { Dose } from './tipi'

/**
 * Da quanti grammi, nella porzione di riferimento, un gruppo alimentare «conta» in una ricetta.
 * Soglie scelte confrontandole con le etichette delle ricette dell'app (vedi personali.test.ts).
 */
const SOGLIE: Record<string, number> = {
  PASTA: 40, RISO: 40, CEREALI: 40, VERDURA: 70, LEGUMI: 55, PESCE: 30, CARNEROSSA: 20, CARNEBIANCA: 20, AFFETTATO: 15, UOVA: 45, FORMAGGIO: 16, PATATE: 50,
}

/** I gruppi alimentari di una ricetta, ricavati dagli ingredienti in elenco (dosi di riferimento). */
export function gruppiDa(voci: Dose[]): string[] {
  const grammi: Record<string, number> = {}
  for (const v of voci) {
    const i = ingrediente(v.nome)
    if (!i?.gruppo) continue
    const g = v.dose * (v.unita === 'gr' || v.unita === 'ml' ? 1 : v.unita === 'unità' ? i.pesoUnita ?? 100 : 0) * (i.secco ? 2.5 : 1)
    grammi[i.gruppo] = (grammi[i.gruppo] ?? 0) + g
  }
  return Object.keys(SOGLIE).filter((g) => (grammi[g] ?? 0) >= SOGLIE[g] - 1e-9)
}

/** I mesi in cui sono di stagione tutti gli ingredienti freschi; se non ce n'è uno in comune, elenco vuoto. */
export const mesiDa = (voci: Dose[]) =>
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((m) => voci.every((v) => v.facoltativo || (ingrediente(v.nome)?.mesi?.includes(m) ?? true)))

/** I mesi in parole: «da maggio a novembre», «aprile», «da settembre a febbraio». */
export function periodo(mesi: number[]): string {
  if (mesi.length === 12) return 'tutto l’anno'
  const prec = (m: number) => ((m + 10) % 12) + 1
  return mesi.filter((m) => !mesi.includes(prec(m))).map((inizio) => {
    let fine = inizio
    while (mesi.includes((fine % 12) + 1)) fine = (fine % 12) + 1
    return inizio === fine ? MESI[inizio - 1] : `da ${MESI[inizio - 1]} ${/^a/.test(MESI[fine - 1]) ? 'ad' : 'a'} ${MESI[fine - 1]}`
  }).join(' e ')
}
/** Gli ingredienti che hanno una stagione, con i loro mesi: servono a spiegare perché non stanno insieme. */
export const conStagione = (voci: Dose[]) => voci.flatMap((v) => { const i = ingrediente(v.nome); return i?.mesi && !v.facoltativo ? [`${i.nome.toLowerCase()} (${periodo(i.mesi)})`] : [] })
