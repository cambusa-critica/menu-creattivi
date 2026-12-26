import { describe, expect, it } from 'vitest'
import { INGREDIENTI, ingrediente, ricetta } from './dati'
import { FAMIGLIA_INIZIALE } from './famiglia'
import { periodo } from './gruppi'
import { PRODOTTI, diStagione, ricetteCon } from './stagione'

const nomi = (t: 'frutta' | 'verdura', m: number) => diStagione(t, m).map((p) => p.nome)
const x = (mese: number, altro = {}) => ({ famiglia: { ...FAMIGLIA_INIZIALE, ...altro }, mese, esclusi: [] as string[] })

describe('frutta e verdura di stagione', () => {
  it('ci sono tutti gli ingredienti con una stagione, una volta sola e con i loro mesi', () => {
    const tutti = PRODOTTI.flatMap((p) => p.ingredienti)
    expect([...tutti].sort()).toEqual(INGREDIENTI.filter((i) => i.mesi).map((i) => i.nome.toLowerCase()).sort())
    expect(new Set(PRODOTTI.map((p) => p.nome)).size).toBe(PRODOTTI.length)
    for (const p of PRODOTTI) for (const i of p.ingredienti) expect([...ingrediente(i)!.mesi!].sort((a, b) => a - b), i).toEqual(p.mesi)
  })
  it('ognuno al suo posto', () => {
    expect(nomi('frutta', 12)).toEqual(['Arance', 'Cachi', 'Castagne', 'Clementine', 'Kiwi', 'Limoni', 'Mandarini', 'Mele', 'Melagrane', 'Noci', 'Pere', 'Pompelmo'].sort((a, b) => a.localeCompare(b, 'it')))
    expect(nomi('verdura', 7)).toEqual(expect.arrayContaining(['Fagioli freschi', 'Melanzane', 'Pannocchie di mais', 'Peperoni', 'Pomodori', 'Zucchine']))
    for (let m = 1; m <= 12; m++) for (const t of ['frutta', 'verdura'] as const) expect(nomi(t, m).length, `${t} ${m}`).toBeGreaterThan(3)
  })
  it('le ricette sono quelle con quel prodotto, adatte al mese e alla famiglia', () => {
    const mele = PRODOTTI.find((p) => p.nome === 'Mele')!, zucchine = PRODOTTI.find((p) => p.nome === 'Zucchine')!
    // «mela» non deve trovare le melanzane
    for (const r of ricetteCon(mele, x(10))) expect(r.ingredienti.some((i) => i.nome === 'mela')).toBe(true)
    expect(ricetteCon(zucchine, x(7)).length).toBeGreaterThan(5)
    expect(ricetteCon(zucchine, x(1))).toEqual([])
    const veg = ricetteCon(zucchine, x(7, { vegetariana: true }))
    expect(veg.length).toBeLessThan(ricetteCon(zucchine, x(7)).length)
    expect(ricetteCon(zucchine, { ...x(7), esclusi: [veg[0].id] })).not.toContain(ricetta(veg[0].id))
  })
  it('i mesi in parole', () => {
    expect(periodo([1, 2, 3, 4, 9, 10, 11, 12])).toBe('da settembre ad aprile')
    expect(periodo([6, 7, 8])).toBe('da giugno ad agosto')
    expect(periodo([4, 5])).toBe('da aprile a maggio')
  })
})
