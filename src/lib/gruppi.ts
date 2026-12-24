import { ingrediente } from './dati'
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
