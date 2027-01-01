import { MESI, ricetta } from './dati'
import { leggiFrutta, stessaFrutta } from './frutta'
import type { Frutta, MenuSalvato, Momento, Pasto, Ritmo } from './tipi'

const testo = (x: unknown, max: number): x is string => typeof x === 'string' && x.length <= max

/** Controlla un menù che arriva da un file o dalla memoria; null se non è leggibile. I piatti sconosciuti restano: si dice quando si usa. */
export function leggiMenu(x: unknown): MenuSalvato | null {
  const m = x as MenuSalvato
  if (!m || typeof m !== 'object' || !testo(m.id, 60) || !/^menu-[a-z0-9-]+$/.test(m.id) || !testo(m.nome, 120) || !m.nome.trim()) return null
  if (!Array.isArray(m.pasti) || !m.pasti.length || m.pasti.length > 14) return null
  const visti = new Set<string>()
  const pasti: Pasto[] = []
  for (const p of m.pasti) {
    if (!p || !Number.isInteger(p.giorno) || p.giorno < 0 || p.giorno > 6 || !['pranzo', 'cena'].includes(p.momento) || !['veloce', 'calma'].includes(p.tempo)) return null
    if (!Array.isArray(p.piatti) || !p.piatti.length || p.piatti.length > 10 || !p.piatti.every((id) => testo(id, 200)) || visti.has(`${p.giorno}${p.momento}`)) return null
    visti.add(`${p.giorno}${p.momento}`)
    pasti.push({ giorno: p.giorno, momento: p.momento, tempo: p.tempo, piatti: [...p.piatti], ...(p.fisso === true && { fisso: true }) })
  }
  const frutta = leggiFrutta(m.frutta)
  return { id: m.id, nome: m.nome.trim(), quando: testo(m.quando, 10) && /^\d{4}-\d\d-\d\d$/.test(m.quando) ? m.quando : '', pasti, ...(frutta && { frutta }) }
}

/** Il menù com'è oggi: i piatti che non esistono più (ricette cancellate) si tolgono e si elencano. */
export function richiama(m: MenuSalvato): { pasti: Pasto[]; mancanti: string[] } {
  const mancanti = [...new Set(m.pasti.flatMap((p) => p.piatti).filter((id) => !ricetta(id)))]
    .map((id) => (id.startsWith('mia-') ? 'una ricetta tua' : id.replaceAll('-', ' ')))
  return { pasti: m.pasti.map((p) => ({ ...p, piatti: p.piatti.filter((id) => ricetta(id)) })).filter((p) => p.piatti.length), mancanti }
}

const impronta = (pasti: Pasto[]) => JSON.stringify(pasti.map((p) => [p.giorno, p.momento, p.tempo, p.piatti]))
/** Stessi piatti negli stessi pasti; i lucchetti non contano. */
export const uguali = (a: Pasto[], b: Pasto[]) => impronta(a) === impronta(b)

/** La settimana è ancora come nel menù salvato, frutta compresa. */
export const comeSalvato = (m: MenuSalvato, pasti: Pasto[], frutta: Frutta | null) => uguali(richiama(m).pasti, pasti) && stessaFrutta(m.frutta ?? null, frutta)

export const ritmoDi = (pasti: Pasto[]): Ritmo =>
  [0, 1, 2, 3, 4, 5, 6].map((giorno) => {
    const t = (momento: Momento) => pasti.find((p) => p.giorno === giorno && p.momento === momento)?.tempo ?? 'no'
    return { pranzo: t('pranzo'), cena: t('cena') }
  })

/** «Settimana di gennaio», poi «Settimana di gennaio 2»… */
export function nomeProposto(mese: number, menu: MenuSalvato[]): string {
  const nome = `Settimana di ${MESI[mese - 1]}`
  let n = 1
  while (menu.some((m) => m.nome === (n > 1 ? `${nome} ${n}` : nome))) n++
  return n > 1 ? `${nome} ${n}` : nome
}
