import { VELOCE, problemiGlutine, ricetta, tutteLeRicette, vegetariana } from './dati'
import { ritmoDi } from './menu'
import { fuoriStagione } from './voto'
import type { Categoria, Famiglia, Momento, Pasto, Ricetta, Ritmo, Tempo } from './tipi'

export const RITMO_INIZIALE: Ritmo = [0, 1, 2, 3, 4, 5, 6].map((g) => ({
  pranzo: g === 6 ? 'calma' : 'no',
  cena: g === 5 ? 'calma' : 'veloce',
}))

/** Quante volte a settimana, al massimo, si propone ogni fonte di proteine (oltre, solo se non c'è altro). */
const MASSIMO: Record<string, number> = { PESCE: 3, LEGUMI: 4, CARNEBIANCA: 2, UOVA: 2, FORMAGGIO: 2, CARNEROSSA: 1, AFFETTATO: 1 }
const BASI = ['PASTA', 'RISO', 'PIZZA', 'PATATE', 'CEREALI', 'MINESTRA']

export const proteina = (r: Ricetta) => Object.keys(MASSIMO).find((p) => r.etichette.includes(p))
const base = (r: Ricetta) => (/^pasta|gnocch|lasagn|pizzocch|ravioli/i.test(r.nome) ? 'PASTA' : /cous cous|bulgur|farro|quinoa/i.test(r.nome) ? 'CEREALI' : BASI.find((b) => r.etichette.includes(b)))

export interface Regole {
  famiglia: Famiglia
  /** 1-12 */
  mese: number
  /** id dei piatti che la famiglia non vuole più vedere */
  esclusi: string[]
}

export function possibili(categoria: Categoria, tempo: Exclude<Tempo, 'no'> | null, x: Regole): Ricetta[] {
  return tutteLeRicette().filter((r) =>
    r.categoria === categoria && r.mesi.includes(x.mese) && !x.esclusi.includes(r.id) &&
    (!x.famiglia.vegetariana || vegetariana(r)) && (!x.famiglia.senzaGlutine || !problemiGlutine(r)) && !r.nonPer?.some((e) => x.famiglia.persone[e]) && (tempo !== 'veloce' || r.minuti <= VELOCE))
}

/** I piatti in settimana che non vanno bene a chi cucina senza glutine: scelti prima di attivare l'opzione, o messi a mano. */
export const conGlutineIn = (settimana: Pasto[]) =>
  [...new Set(settimana.flatMap((p) => p.piatti))].map((id) => ricetta(id)).filter((r) => !!r).filter(problemiGlutine)

export const minutiPasto = (p: Pasto) => Math.max(0, ...p.piatti.map((id) => ricetta(id)?.minuti ?? 0))

/** Che cosa c'è già in settimana, per non ripetersi. */
function conto(ids: string[]) {
  const usate = new Set<string>()
  const gruppi = new Set<string>()
  const conta: Record<string, number> = {}
  const segna = (id: string) => {
    usate.add(id)
    const r = ricetta(id)
    r?.gruppi?.forEach((g) => gruppi.add(g))
    const p = r && proteina(r)
    if (p) conta[p] = (conta[p] ?? 0) + 1
  }
  ids.forEach(segna)
  return { usate, gruppi, conta, segna }
}

const adatte = (c: Categoria, t: 'veloce' | 'calma' | null, x: Regole) => possibili(c, t, x).filter((r) => !r.nonProporre)

/** Il piatto che sta meglio in un pasto, visti i piatti che ha già, quelli dei pasti vicini e il resto della settimana. */
function scegli(categoria: Categoria, tempo: Pasto['tempo'], piatti: Ricetta[], vicini: Ricetta[], { usate, gruppi, conta }: ReturnType<typeof conto>, x: Regole, caso: () => number): Ricetta | undefined {
  let lista = adatte(categoria, tempo, x)
  // se di veloci non ce ne sono (per esempio famiglia vegetariana in certi mesi), si prendono i più rapidi
  if (!lista.length) lista = adatte(categoria, null, x).sort((a, c) => a.minuti - c.minuti).slice(0, 5)
  let scelta: Ricetta | undefined
  let minimo = Infinity
  for (const r of lista) {
    const p = proteina(r)
    const b0 = base(r)
    let costo = caso()
    // chi ha scritto una sua ricetta si aspetta di vederla ogni tanto, in mezzo a centinaia
    if (r.mia) costo -= 0.1
    if (usate.has(r.id)) costo += 20
    // due lasagne, due passati di verdura, due risotti al radicchio: uno a settimana
    else if (r.gruppi?.some((g) => gruppi.has(g))) costo += 12
    if (p && (conta[p] ?? 0) >= MASSIMO[p]) costo += 6
    if (p && vicini.some((v) => proteina(v) === p)) costo += 2
    if (p && piatti.some((v) => proteina(v) === p)) costo += 4
    if (b0 && vicini.some((v) => base(v) === b0)) costo += 5
    if (b0 && piatti.some((v) => base(v) === b0)) costo += 4
    // nei pasti con calma si preferiscono i piatti che nelle sere feriali non si riescono a fare
    if (tempo === 'calma' && categoria !== 'contorno' && r.minuti <= VELOCE) costo += 1
    if (costo < minimo) { minimo = costo; scelta = r }
  }
  return scelta
}

const ricette = (p?: Pasto) => (p?.piatti ?? []).map((id) => ricetta(id)).filter((r) => !!r)
const pane = (x: Regole) => (x.famiglia.senzaGlutine ? 'pane-senza-glutine' : 'pane-integrale')

/** Com'è fatto un pasto, contorno e pane a parte. */
export const STRUTTURE = {
  unico: { nome: 'Piatto unico', piatti: ['piatto_unico'] },
  primo: { nome: 'Solo primo', piatti: ['primo'] },
  secondo: { nome: 'Solo secondo', piatti: ['secondo'] },
  completo: { nome: 'Primo e secondo', piatti: ['primo', 'secondo'] },
} satisfies Record<string, { nome: string; piatti: Categoria[] }>
export type Struttura = keyof typeof STRUTTURE

export function strutturaDi(p: Pasto): Struttura | null {
  const c = ricette(p).map((r) => r.categoria)
  if (c.includes('piatto_unico')) return 'unico'
  if (c.includes('primo')) return c.includes('secondo') ? 'completo' : 'primo'
  return c.includes('secondo') ? 'secondo' : null
}

/** Prepara la settimana. I pasti fissati restano com'erano, se quel pasto è ancora previsto. */
export function preparaSettimana(ritmo: Ritmo, x: Regole, prima: Pasto[] = [], caso: () => number = Math.random): Pasto[] {
  const buchi = ritmo.flatMap((g, giorno) =>
    (['pranzo', 'cena'] as Momento[]).filter((m) => g[m] !== 'no').map((momento) => ({ giorno, momento, tempo: g[momento] as 'veloce' | 'calma' })))
  const tenuti = new Map(prima.filter((p) => p.fisso).map((p) => [`${p.giorno}-${p.momento}`, p]))
  const c = conto(buchi.flatMap((b) => tenuti.get(`${b.giorno}-${b.momento}`)?.piatti ?? []))
  // un primo da solo ha poche proteine: al massimo in un pasto su quattro
  let primiSoli = Math.floor(buchi.length / 4) - buchi.filter((b) => { const p = tenuti.get(`${b.giorno}-${b.momento}`); return p && strutturaDi(p) === 'primo' }).length

  const risultato: Pasto[] = []
  for (const b of buchi) {
    const tenuto = tenuti.get(`${b.giorno}-${b.momento}`)
    if (tenuto) { risultato.push(tenuto); continue }
    const vicini = ricette(risultato.at(-1))
    const piatti: Ricetta[] = []
    const metti = (categoria: Categoria) => {
      const r = scegli(categoria, b.tempo, piatti, vicini, c, x, caso)
      if (r) { piatti.push(r); c.segna(r.id) }
    }
    const liberi = (cat: Categoria) => adatte(cat, b.tempo, x).some((r) => !c.usate.has(r.id) && !(base(r) && vicini.some((v) => base(v) === base(r))))
    if (primiSoli > 0 && caso() < (b.tempo === 'veloce' ? 0.25 : 0.1) && liberi('primo')) { metti('primo'); primiSoli-- }
    else if (liberi('piatto_unico') && (caso() < 0.5 || !liberi('secondo'))) metti('piatto_unico')
    if (!piatti.length) {
      if (b.tempo === 'calma') metti('primo')
      metti('secondo')
    }
    metti('contorno')
    const ids = piatti.map((r) => r.id)
    if (b.tempo === 'veloce' && piatti.some((r) => r.categoria === 'secondo')) ids.push(pane(x))
    risultato.push({ ...b, piatti: ids })
  }
  return risultato
}

const posto = (p: Pick<Pasto, 'giorno' | 'momento'>) => p.giorno * 2 + (p.momento === 'cena' ? 1 : 0)
/** I pasti previsti in «Quando cucini» che nella settimana non ci sono: tolti a mano, o aggiunti al ritmo dopo. */
export const pastiMancanti = (settimana: Pasto[], ritmo: Ritmo): Pasto[] =>
  ritmo.flatMap((g, giorno) => (['pranzo', 'cena'] as Momento[]).flatMap((momento): Pasto[] => {
    const tempo = g[momento]
    return tempo === 'no' || settimana.some((p) => p.giorno === giorno && p.momento === momento) ? [] : [{ giorno, momento, tempo, piatti: [] }]
  }))

/** Mette un pasto nella settimana senza toccare gli altri; se è senza piatti li sceglie l'app. */
export function aggiungiPasto(settimana: Pasto[], pasto: Pasto, x: Regole, caso: () => number = Math.random): Pasto[] {
  let nuovo: Pasto | undefined = pasto
  if (!pasto.piatti.length) {
    const ritmo = ritmoDi(settimana)
    ritmo[pasto.giorno] = { ...ritmo[pasto.giorno], [pasto.momento]: pasto.tempo }
    nuovo = preparaSettimana(ritmo, x, settimana.map((p) => ({ ...p, fisso: true })), caso).find((p) => posto(p) === posto(pasto))
  }
  return nuovo?.piatti.length ? [...settimana.filter((p) => posto(p) !== posto(pasto)), nuovo].sort((a, b) => posto(a) - posto(b)) : settimana
}

/** Aggiunge al pasto i tipi di piatto che mancano, scelti dall'app, e lo blocca. null = per uno di questi non c'è niente di adatto. */
function completa(settimana: Pasto[], pasto: Pasto, tieni: Ricetta[], tipi: Categoria[], x: Regole, caso: () => number): Pasto | null {
  const n = settimana.findIndex((p) => p.giorno === pasto.giorno && p.momento === pasto.momento)
  const vicini = [...ricette(settimana[n - 1]), ...ricette(settimana[n + 1])]
  const c = conto([...settimana.filter((_, i) => i !== n).flatMap((p) => p.piatti), ...tieni.map((r) => r.id)])
  const piatti = [...tieni]
  for (const t of tipi.filter((t) => !tieni.some((r) => r.categoria === t))) {
    const r = scegli(t, pasto.tempo, piatti, vicini, c, x, caso)
    if (!r) return null
    piatti.push(r); c.segna(r.id)
  }
  return { ...pasto, piatti: inOrdine(piatti.map((r) => r.id)), fisso: true }
}

/** Cambia la struttura di un pasto: restano i piatti che ci stanno ancora e il contorno, gli altri li sceglie l'app. */
export function cambiaStruttura(settimana: Pasto[], pasto: Pasto, nuova: Struttura, x: Regole, caso: () => number = Math.random): Pasto | null {
  const tipi: Categoria[] = STRUTTURE[nuova].piatti
  const conPane = nuova === 'secondo'
  const tieni = ricette(pasto).filter((r) => tipi.includes(r.categoria) || r.categoria === 'contorno' || (conPane && r.categoria === 'pane'))
  const fatto = completa(settimana, pasto, tieni, tipi, x, caso)
  if (!fatto || !conPane || tieni.some((r) => r.categoria === 'pane')) return fatto
  return { ...fatto, piatti: [...fatto.piatti, pane(x)] }
}

export const aggiungiContorno = (settimana: Pasto[], pasto: Pasto, x: Regole, caso: () => number = Math.random) =>
  completa(settimana, pasto, ricette(pasto), ['contorno'], x, caso)

/** Toglie un piatto senza sostituirlo e blocca il pasto; l'ultimo rimasto non si toglie. */
export const togliPiatto = (pasto: Pasto, id: string): Pasto =>
  pasto.piatti.length > 1 ? { ...pasto, piatti: pasto.piatti.filter((p) => p !== id), fisso: true } : pasto

/** Perché un piatto oggi non va bene per questa famiglia, o null: serve per i menù salvati tempo fa. */
export function nonAdatto(r: Ricetta, x: Regole): string | null {
  const glutine = x.famiglia.senzaGlutine && problemiGlutine(r)
  if (glutine) return glutine.contiene.length ? 'con glutine' : 'glutine da controllare'
  if (x.famiglia.vegetariana && !vegetariana(r)) return r.ingredienti.some((i) => i.fuoriLista?.carnePesce === null) ? 'carne o pesce da controllare' : 'con carne o pesce'
  if (r.nonPer?.some((e) => x.famiglia.persone[e])) return 'sconsigliato per l’età di chi mangia'
  if (x.esclusi.includes(r.id)) return 'non lo volevi più'
  return fuoriStagione(r, x.mese) ? 'fuori stagione' : null
}
export const nonAdatti = (settimana: Pasto[], x: Regole) =>
  [...new Set(settimana.flatMap((p) => p.piatti))].map((id) => ricetta(id)).filter((r) => !!r).flatMap((r) => { const perche = nonAdatto(r, x); return perche ? [{ r, perche }] : [] })

/** Cambia solo i piatti che oggi non vanno bene, con altri dello stesso tipo; dove non c'è niente di adatto il pasto resta com'era. */
export function sostituisciNonAdatti(settimana: Pasto[], x: Regole, caso: () => number = Math.random): Pasto[] {
  let ora = settimana
  for (const p of settimana) {
    const via = ricette(p).filter((r) => nonAdatto(r, x))
    if (!via.length) continue
    const tieni = ricette(p).filter((r) => !via.includes(r))
    const nuovo = completa(ora, p, tieni, via.map((r) => r.categoria).filter((c) => c !== 'pane'), x, caso)
    if (!nuovo) continue
    const piatti = via.some((r) => r.categoria === 'pane') ? [...nuovo.piatti, pane(x)] : nuovo.piatti
    ora = ora.map((q) => (q === p ? { ...p, piatti } : q))
  }
  return ora
}

/** I piatti che possono prendere il posto di `id` in quel pasto: prima quelli non ancora in settimana. */
export function alternative(settimana: Pasto[], pasto: Pasto, id: string, x: Regole): Ricetta[] {
  const r = ricetta(id)
  if (!r) return []
  const usate = new Set(settimana.flatMap((p) => p.piatti))
  return possibili(r.categoria, r.categoria === 'pane' ? null : pasto.tempo, x)
    .filter((a) => a.id !== id)
    .sort((a, b) => Number(usate.has(a.id)) - Number(usate.has(b.id)) || a.nome.localeCompare(b.nome, 'it'))
}

const ORDINE_PIATTI: Categoria[] = ['piatto_unico', 'primo', 'secondo', 'contorno', 'pane']
const inOrdine = (ids: string[]) => {
  const ordine = (p: string) => ORDINE_PIATTI.indexOf(ricetta(p)!.categoria)
  return [...ids].sort((a, b) => ordine(a) - ordine(b))
}
/** Mette a mano un piatto in un pasto, al posto di quelli che sostituisce, e blocca il pasto. */
export function mettiPiatto(pasto: Pasto, id: string): Pasto {
  const cat = ricetta(id)?.categoria
  const via: Partial<Record<Categoria, Categoria[]>> = {
    piatto_unico: ['piatto_unico', 'primo', 'secondo', 'pane'], primo: ['primo', 'piatto_unico'], secondo: ['secondo', 'piatto_unico'], contorno: ['contorno'],
  }
  if (!cat || !via[cat]) return pasto
  const restano = pasto.piatti.filter((p) => { const c = ricetta(p)?.categoria; return c && !via[cat]!.includes(c) })
  return { ...pasto, piatti: inOrdine([...restano, id]), fisso: true }
}
