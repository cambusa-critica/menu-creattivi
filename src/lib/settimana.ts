import { VELOCE, problemiGlutine, ricetta, tutteLeRicette, vegetariana } from './dati'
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

/** Prepara la settimana. I pasti fissati restano com'erano, se quel pasto è ancora previsto. */
export function preparaSettimana(ritmo: Ritmo, x: Regole, prima: Pasto[] = [], caso: () => number = Math.random): Pasto[] {
  const buchi = ritmo.flatMap((g, giorno) =>
    (['pranzo', 'cena'] as Momento[]).filter((m) => g[m] !== 'no').map((momento) => ({ giorno, momento, tempo: g[momento] as 'veloce' | 'calma' })))
  const tenuti = new Map(prima.filter((p) => p.fisso).map((p) => [`${p.giorno}-${p.momento}`, p]))
  const usate = new Set<string>()
  const gruppi = new Set<string>()
  const conta: Record<string, number> = {}
  const segna = (id: string) => {
    usate.add(id)
    ricetta(id)?.gruppi?.forEach((g) => gruppi.add(g))
    const p = ricetta(id) && proteina(ricetta(id)!)
    if (p) conta[p] = (conta[p] ?? 0) + 1
  }
  for (const b of buchi) tenuti.get(`${b.giorno}-${b.momento}`)?.piatti.forEach(segna)

  const adatte = (c: Categoria, t: 'veloce' | 'calma' | null) => possibili(c, t, x).filter((r) => !r.nonProporre)
  const risultato: Pasto[] = []
  for (const b of buchi) {
    const tenuto = tenuti.get(`${b.giorno}-${b.momento}`)
    if (tenuto) { risultato.push(tenuto); continue }
    const vicini = (risultato.at(-1)?.piatti ?? []).map((id) => ricetta(id)!).filter(Boolean)
    const piatti: Ricetta[] = []

    const scegli = (categoria: Categoria) => {
      let lista = adatte(categoria, b.tempo)
      // se di veloci non ce ne sono (per esempio famiglia vegetariana in certi mesi), si prendono i più rapidi
      if (!lista.length) lista = adatte(categoria, null).sort((a, c) => a.minuti - c.minuti).slice(0, 5)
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
        if (b.tempo === 'calma' && categoria !== 'contorno' && r.minuti <= VELOCE) costo += 1
        if (costo < minimo) { minimo = costo; scelta = r }
      }
      if (scelta) { piatti.push(scelta); segna(scelta.id) }
    }

    const liberi = (c: Categoria) => adatte(c, b.tempo).some((r) => !usate.has(r.id) && !(base(r) && vicini.some((v) => base(v) === base(r))))
    const unico = liberi('piatto_unico') && (caso() < 0.5 || !liberi('secondo'))
    if (unico) scegli('piatto_unico')
    if (!piatti.length) {
      if (b.tempo === 'calma') scegli('primo')
      scegli('secondo')
    }
    scegli('contorno')
    const ids = piatti.map((r) => r.id)
    if (b.tempo === 'veloce' && piatti.some((r) => r.categoria === 'secondo')) ids.push(x.famiglia.senzaGlutine ? 'pane-senza-glutine' : 'pane-integrale')
    risultato.push({ ...b, piatti: ids })
  }
  return risultato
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
/** Mette a mano un piatto in un pasto, al posto di quelli che sostituisce, e blocca il pasto. */
export function mettiPiatto(pasto: Pasto, id: string): Pasto {
  const cat = ricetta(id)?.categoria
  const via: Partial<Record<Categoria, Categoria[]>> = {
    piatto_unico: ['piatto_unico', 'primo', 'secondo', 'pane'], primo: ['primo', 'piatto_unico'], secondo: ['secondo', 'piatto_unico'], contorno: ['contorno'],
  }
  if (!cat || !via[cat]) return pasto
  const restano = pasto.piatti.filter((p) => { const c = ricetta(p)?.categoria; return c && !via[cat]!.includes(c) })
  const posto = (p: string) => ORDINE_PIATTI.indexOf(ricetta(p)!.categoria)
  return { ...pasto, piatti: [...restano, id].sort((a, b) => posto(a) - posto(b)), fisso: true }
}
