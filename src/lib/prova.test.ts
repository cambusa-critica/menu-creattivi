import { describe, expect, it } from 'vitest'
import { RICETTE, VELOCE, ingrediente, ingredientiPer, ricetta, vegetariana } from './dati'
import { disegno } from './disegno'
import { FAMIGLIA_INIZIALE, doseFamiglia, scriviDose } from './famiglia'
import { RITMO_INIZIALE, STRUTTURE, aggiungiContorno, aggiungiPasto, alternative, cambiaStruttura, pastiMancanti, possibili, preparaSettimana, strutturaDi, togliPiatto, type Struttura } from './settimana'
import { listaSpesa, testoSpesa } from './spesa'
import type { Famiglia, Ritmo } from './tipi'

const casuale = (seme: number) => () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647 }
const piena: Ritmo = RITMO_INIZIALE.map((_, g) => ({ pranzo: g > 4 ? 'calma' : 'veloce', cena: 'veloce' }))
const veg: Famiglia = { ...FAMIGLIA_INIZIALE, vegetariana: true }

describe('dati', () => {
  it('ogni piatto ha l’icona di quello che contiene', () => {
    const di = (nome: string) => disegno(RICETTE.find((r) => r.nome === nome)!)
    expect(['Gnocchi al pomodoro', 'Pasta al ragù', 'Risotto ai funghi', 'Pollo alla brace', 'Merluzzo alla pizzaiola', 'Melanzane alla pizzaiola', 'Pizza Margherita', 'Frittata di zucchine', 'Falafel', 'Minestra di legumi', 'Spaghetti di carote', 'Pane integrale'].map(di))
      .toEqual(['pasta', 'pasta', 'riso', 'carne', 'pesce', 'formaggio', 'pizza', 'uova', 'legumi', 'zuppa', 'carota', 'pane'])
  })
  it('id unici e ingredienti tutti conosciuti', () => {
    expect(new Set(RICETTE.map((r) => r.id)).size).toBe(RICETTE.length)
    for (const r of RICETTE) for (const i of r.ingredienti) expect(ingrediente(i.nome), i.nome).toBeDefined()
    for (const r of RICETTE) expect(r.mesi.length, r.nome).toBeGreaterThan(0)
    expect(ricetta('pane-integrale')).toBeDefined()
    // dosi totali solo per salse, impasti e dolci, che nella settimana non entrano
    for (const r of RICETTE) expect(!!r.resa, r.nome).toBe(r.categoria === 'base' || r.categoria === 'dolce')
  })
})

describe('ricette', () => {
  it('sale in scala: al massimo 2 g a testa', () => {
    for (const r of RICETTE) if (!r.resa) for (const i of r.ingredienti) if (/^sale/i.test(i.nome)) expect(i.dose, r.nome).toBeLessThanOrEqual(2)
  })
  it('i fagioli e i ceci secchi hanno l’ammollo in «Da pensare prima»', () => {
    for (const r of RICETTE) for (const i of r.ingredienti) {
      const voce = ingrediente(i.nome)!
      if (voce.secco && /^(fagiol|ceci)/i.test(voce.nome)) expect(r.prima, `${r.nome}: ${i.nome}`).toMatch(/ammollo/)
    }
  })
  it('fave e piselli freschi: la spesa dice che il peso è senza baccello', () => {
    const fave = RICETTE.find((r) => r.nome === 'Fave in umido')!
    const voci = listaSpesa([{ giorno: 0, momento: 'cena', tempo: 'calma', piatti: [fave.id] }], FAMIGLIA_INIZIALE)
    expect(voci.filter((v) => v.baccello).map((v) => v.nome)).toEqual(['Fave fresche'])
    expect(testoSpesa(voci)).toContain('Fave fresche (peso senza baccello; con il baccello circa 4 volte tanto): ')
  })
  it('niente refusi già trovati: doppi spazi, «un pò», punto o virgola attaccati', () => {
    for (const r of RICETTE) expect([r.testo, r.prima, r.nota, r.notaStagione].filter(Boolean).join('\n'), r.nome).not.toMatch(/ {2}|un p[òó]|un po(?!['’a-zà])| [,.;]|[,;][a-z]|[a-zà]\.[A-Z]/)
  })
})

describe('settimana', () => {
  it('in ogni mese: di stagione, veloce quando serve, senza ripetizioni nella settimana iniziale', () => {
    for (let mese = 1; mese <= 12; mese++) for (let s = 1; s <= 30; s++) {
      const x = { famiglia: FAMIGLIA_INIZIALE, mese, esclusi: [] }
      const sett = preparaSettimana(RITMO_INIZIALE, x, [], casuale(s * 97 + mese))
      expect(sett).toHaveLength(8)
      const ids = sett.flatMap((p) => p.piatti).filter((id) => id !== 'pane-integrale')
      expect(new Set(ids).size).toBe(ids.length)
      for (const p of sett) {
        const piatti = p.piatti.map((id) => ricetta(id)!)
        expect(strutturaDi(p)).not.toBeNull()
        expect(piatti.some((r) => r.categoria === 'contorno')).toBe(true)
        for (const r of piatti) {
          expect(r.mesi).toContain(mese)
          if (p.tempo === 'veloce') expect(r.minuti).toBeLessThanOrEqual(VELOCE)
        }
      }
    }
  })
  it('ogni tanto un primo da solo, al massimo in un pasto su quattro', () => {
    let soli = 0
    for (const ritmo of [RITMO_INIZIALE, piena]) for (let s = 1; s <= 200; s++) {
      const sett = preparaSettimana(ritmo, { famiglia: FAMIGLIA_INIZIALE, mese: (s % 12) + 1, esclusi: [] }, [], casuale(s * 41))
      const n = sett.filter((p) => strutturaDi(p) === 'primo').length
      expect(n).toBeLessThanOrEqual(Math.floor(sett.length / 4))
      soli += n
    }
    expect(soli).toBeGreaterThan(100)
  })
  it('cambiare struttura: piatti giusti, contorno e altri pasti come prima, pasto bloccato', () => {
    const vuole: Record<Struttura, string[]> = { unico: ['piatto_unico'], primo: ['primo'], secondo: ['secondo', 'pane'], completo: ['primo', 'secondo'] }
    for (const famiglia of [FAMIGLIA_INIZIALE, veg, { ...FAMIGLIA_INIZIALE, senzaGlutine: true }]) for (let mese = 1; mese <= 12; mese++) {
      const x = { famiglia, mese, esclusi: [] }
      const sett = preparaSettimana(RITMO_INIZIALE, x, [], casuale(mese * 7))
      const copia = JSON.stringify(sett)
      for (const p of sett) for (const s of Object.keys(STRUTTURE) as Struttura[]) {
        const n = cambiaStruttura(sett, p, s, x, casuale(mese * 13))!
        const piatti = n.piatti.map((id) => ricetta(id)!)
        expect(strutturaDi(n)).toBe(s)
        expect(n.fisso).toBe(true)
        expect(piatti.map((r) => r.categoria).filter((c) => c !== 'contorno').sort()).toEqual([...vuole[s]].sort())
        const contorno = (q: { piatti: string[] }) => q.piatti.filter((id) => ricetta(id)!.categoria === 'contorno')
        expect(contorno(n)).toEqual(contorno(p))
        for (const r of piatti) if (r.categoria !== 'pane') {
          expect(r.mesi).toContain(mese)
          if (famiglia.vegetariana) expect(vegetariana(r), r.nome).toBe(true)
          expect(sett.filter((q) => q !== p).flatMap((q) => q.piatti)).not.toContain(r.id)
        }
      }
      expect(JSON.stringify(sett)).toBe(copia)
    }
  })
  it('passando da primo e secondo al solo primo, il primo resta quello', () => {
    const x = { famiglia: FAMIGLIA_INIZIALE, mese: 12, esclusi: [] as string[] }
    const sett = preparaSettimana(RITMO_INIZIALE, x, [], casuale(3))
    const completo = cambiaStruttura(sett, sett[7], 'completo', x, casuale(4))!
    expect(cambiaStruttura(sett.with(7, completo), completo, 'primo', x, casuale(9))!.piatti[0]).toBe(completo.piatti[0])
  })
  it('un piatto si toglie, il contorno si rimette, l’ultimo piatto resta', () => {
    const x = { famiglia: FAMIGLIA_INIZIALE, mese: 12, esclusi: [] as string[] }
    const sett = preparaSettimana(RITMO_INIZIALE, x, [], casuale(3))
    const contorno = sett[0].piatti.find((id) => ricetta(id)!.categoria === 'contorno')!
    const senza = togliPiatto(sett[0], contorno)
    expect(senza.piatti).toEqual(sett[0].piatti.filter((id) => id !== contorno))
    expect(senza.fisso).toBe(true)
    const con = aggiungiContorno(sett.with(0, senza), senza, x, casuale(8))!
    expect(con.piatti.filter((id) => ricetta(id)!.categoria === 'contorno')).toHaveLength(1)
    const solo = { ...sett[0], piatti: [contorno] }
    expect(togliPiatto(solo, contorno)).toBe(solo)
  })
  it('un pasto tolto risulta mancante; rimesso torna al suo posto e gli altri non cambiano', () => {
    const x = { famiglia: FAMIGLIA_INIZIALE, mese: 12, esclusi: [] as string[] }
    for (let s = 1; s <= 20; s++) {
      const sett = preparaSettimana(RITMO_INIZIALE, x, [], casuale(s * 19))
      expect(pastiMancanti(sett, RITMO_INIZIALE)).toEqual([])
      sett.forEach((tolto, i) => {
        const senza = sett.toSpliced(i, 1)
        const { giorno, momento, tempo } = tolto
        expect(pastiMancanti(senza, RITMO_INIZIALE)).toEqual([{ giorno, momento, tempo, piatti: [] }])
        expect(aggiungiPasto(senza, tolto, x)).toEqual(sett)
        // se com'era non si sa più, i piatti li sceglie l'app
        const nuova = aggiungiPasto(senza, { giorno, momento, tempo, piatti: [] }, x, casuale(s))
        expect(nuova.toSpliced(i, 1)).toEqual(senza)
        expect(strutturaDi(nuova[i])).not.toBeNull()
        for (const id of nuova[i].piatti) if (!id.startsWith('pane-')) expect(senza.flatMap((p) => p.piatti)).not.toContain(id)
      })
    }
  })
  it('se non c’è niente di adatto lo dice, invece di lasciare un pasto a metà', () => {
    const x = { famiglia: FAMIGLIA_INIZIALE, mese: 12, esclusi: RICETTE.filter((r) => r.categoria === 'primo').map((r) => r.id) }
    const sett = preparaSettimana(RITMO_INIZIALE, x, [], casuale(3))
    expect(cambiaStruttura(sett, sett[0], 'completo', x)).toBeNull()
  })
  it('mai cous cous, bulgur, farro o quinoa in due pasti di fila', () => {
    const cereali = (p: { piatti: string[] }) => p.piatti.some((id) => /cous-cous|bulgur|farro|quinoa/.test(id))
    let vicini = 0
    for (let s = 1; s <= 200; s++) {
      const sett = preparaSettimana(RITMO_INIZIALE, { famiglia: FAMIGLIA_INIZIALE, mese: 12, esclusi: [] }, [], casuale(s * 31))
      vicini += sett.filter((p, i) => i > 0 && cereali(p) && cereali(sett[i - 1])).length
    }
    expect(vicini).toBe(0)
  })
  it('famiglia vegetariana: mai carne o pesce, anche con 14 pasti', () => {
    for (let mese = 1; mese <= 12; mese++) {
      const sett = preparaSettimana(piena, { famiglia: veg, mese, esclusi: [] }, [], casuale(mese))
      expect(sett).toHaveLength(14)
      for (const id of sett.flatMap((p) => p.piatti)) expect(vegetariana(ricetta(id)!), id).toBe(true)
    }
  })
  it('due piatti quasi uguali non capitano nella stessa settimana', () => {
    for (let mese = 1; mese <= 12; mese++) for (let s = 1; s <= 100; s++) {
      const sett = preparaSettimana(RITMO_INIZIALE, { famiglia: FAMIGLIA_INIZIALE, mese, esclusi: [] }, [], casuale(s * 53 + mese))
      const gruppi = sett.flatMap((p) => p.piatti).flatMap((id) => ricetta(id)!.gruppi ?? [])
      expect(new Set(gruppi).size, `mese ${mese}: ${gruppi}`).toBe(gruppi.length)
    }
  })
  it('pesce spada e palombo mai proposti se ci sono bambini di 1-3 anni', () => {
    const piccoli: Famiglia = { persone: { adulto: 2, '1-3': 1 }, vegetariana: false }
    for (const tempo of ['veloce', 'calma'] as const) {
      const nomi = (famiglia: Famiglia) => possibili('secondo', tempo, { famiglia, mese: 7, esclusi: [] }).map((r) => r.nome).filter((n) => /spada|Palombo/.test(n))
      expect(nomi(piccoli)).toEqual([])
      expect(nomi(FAMIGLIA_INIZIALE).length).toBeGreaterThan(0)
    }
  })
  it('zucchine ripiene: per i vegetariani si propongono, senza acciughe', () => {
    const z = ricetta('zucchine-ripiene')!
    expect(vegetariana(z)).toBe(true)
    expect(ingredientiPer(z, veg).some((i) => i.nome === 'acciughe')).toBe(false)
    expect(ingredientiPer(z, FAMIGLIA_INIZIALE).some((i) => i.nome === 'acciughe')).toBe(true)
    const p = { giorno: 0, momento: 'cena' as const, tempo: 'calma' as const, piatti: [z.id] }
    expect(listaSpesa([p], veg).some((v) => v.nome === 'Acciughe')).toBe(false)
  })
  it('tiene i pasti fissati e non propone gli esclusi', () => {
    const x = { famiglia: FAMIGLIA_INIZIALE, mese: 12, esclusi: [] as string[] }
    const a = preparaSettimana(RITMO_INIZIALE, x, [], casuale(5))
    a[2].fisso = true
    const esclusi = a[0].piatti.filter((id) => id !== 'pane-integrale')
    const b = preparaSettimana(RITMO_INIZIALE, { ...x, esclusi }, a, casuale(6))
    expect(b[2]).toEqual(a[2])
    for (const id of esclusi) expect(b.flatMap((p) => p.piatti)).not.toContain(id)
    expect(alternative(b, b[0], b[0].piatti[0], x).every((r) => r.minuti <= VELOCE)).toBe(true)
  })
})

describe('dosi e spesa', () => {
  it('somma età diverse', () => {
    expect(doseFamiglia(100, 'gr', 'pasta', FAMIGLIA_INIZIALE)).toBeCloseTo(355)
    expect(doseFamiglia(1, 'unità', 'uova', FAMIGLIA_INIZIALE)).toBeCloseTo(2.95)
  })
  it('aromi e lievito crescono meno delle persone; zucca e hummus con le dosi di casa', () => {
    const adulti = (n: number): Famiglia => ({ persone: { adulto: n }, vegetariana: false })
    const dosi = (id: string, n: number) => Object.fromEntries(ricetta(id)!.ingredienti.map((i) => [i.nome, scriviDose(doseFamiglia(i.dose, i.unita, i.nome, adulti(n), i.cresceMeno), i.unita)]))
    expect([1, 2, 4, 8].map((n) => dosi('pizza-ai-carciofi', n)['lievito di birra'])).toEqual(['6 g', '9 g', '15 g', '20 g'])
    expect([1, 2, 4, 8].map((n) => dosi('pollo-alla-genovese', n)['semi di finocchio'])).toEqual(['6 g', '9 g', '15 g', '20 g'])
    expect(dosi('gnocchi-di-zucca', 4).zucca).toBe('1,5 kg')
    expect(dosi('hummus-con-verdure-crude', 2)).toMatchObject({ 'ceci in scatola': '230 g', 'crema di sesamo (tahina)': '15 g', limone: '1', 'olio EVO': '50 ml' })
    expect(scriviDose(1010, 'gr')).toBe('1,05 kg')
    expect(scriviDose(0.8, 'spicchio')).toBe('1 spicchio')
    expect(scriviDose(995, 'gr')).toBe('1 kg')
  })
  it('somma i pasti e arrotonda una volta sola', () => {
    const p = { giorno: 0, momento: 'cena' as const, tempo: 'calma' as const, piatti: ['pasta-al-pomodoro'] }
    const una = listaSpesa([p], FAMIGLIA_INIZIALE)
    const due = listaSpesa([p, { ...p, giorno: 1 }], FAMIGLIA_INIZIALE)
    expect(una.length).toBe(due.length)
    expect(una.some((v) => v.nome === 'Acqua')).toBe(false)
    expect(due.find((v) => v.nome === 'Aglio')?.quanto ?? '1 spicchio').toMatch(/spicch|q\.b/)
  })
})
