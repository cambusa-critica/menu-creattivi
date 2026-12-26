import { describe, expect, it } from 'vitest'
import pubblicati from '../../data/id-pubblicati.json'
import { RICETTE, ricetta } from './dati'
import { FAMIGLIA_INIZIALE } from './famiglia'
import { leggiMenu, nomeProposto, richiama, ritmoDi, uguali } from './menu'
import { leggiFile, scriviFile } from './personali'
import { RITMO_INIZIALE, nonAdatti, preparaSettimana, sostituisciNonAdatti } from './settimana'
import type { MenuSalvato } from './tipi'

const casuale = (seme: number) => () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647 }
const regole = (mese: number, altro = {}) => ({ famiglia: { ...FAMIGLIA_INIZIALE, ...altro }, mese, esclusi: [] as string[] })
const menu: MenuSalvato = { id: 'menu-a1', nome: 'Settimana di gennaio', quando: '2027-01-10', pasti: preparaSettimana(RITMO_INIZIALE, regole(1), [], casuale(11)) }
const primo = menu.pasti[0]

describe('ricette nei menù salvati', () => {
  it('nessun piatto già pubblicato sparisce: chi rinomina una ricetta mette il vecchio id in vecchiId', () => {
    for (const id of pubblicati) expect(ricetta(id), id).toBeDefined()
  })
  it('le ricette nuove si aggiungono a data/id-pubblicati.json', () => {
    for (const r of RICETTE) expect(pubblicati, r.nome).toContain(r.id)
  })
})

describe('menù salvati', () => {
  it('file e memoria: andata e ritorno; un file di sole ricette si legge ancora', () => {
    expect(leggiMenu(JSON.parse(JSON.stringify(menu)))).toEqual(menu)
    expect(leggiFile(scriviFile([], [menu]))).toEqual({ ricette: [], scartate: 0, menu: [menu], menuScartati: 0 })
    expect(leggiFile('{"app":"menu-creattivi","versione":1,"ricette":[]}')).toEqual({ ricette: [], scartate: 0, menu: [], menuScartati: 0 })
  })
  it('i menù rovinati si scartano', () => {
    const con = (p: object) => ({ ...menu, pasti: [{ ...primo, ...p }] })
    for (const guasto of [null, 3, {}, { ...menu, id: 'x' }, { ...menu, nome: ' ' }, { ...menu, pasti: [] }, { ...menu, pasti: 'x' }, { ...menu, pasti: [primo, primo] }, con({ giorno: 7 }), con({ momento: 'merenda' }), con({ tempo: 'no' }), con({ piatti: [] }), con({ piatti: [3] })])
      expect(leggiMenu(guasto), JSON.stringify(guasto)).toBeNull()
  })
  it('un piatto che non c’è più si toglie e si dice', () => {
    const m = { ...menu, pasti: [{ ...primo, piatti: ['mia-tolta', ...primo.piatti] }, { ...primo, giorno: 1, piatti: ['piatto-mai-esistito'] }] }
    expect(richiama(m)).toEqual({ pasti: [primo], mancanti: ['una ricetta tua', 'piatto mai esistito'] })
    expect(richiama(menu)).toEqual({ pasti: menu.pasti, mancanti: [] })
  })
  it('i lucchetti non contano come modifica; piatti e pasti sì', () => {
    expect(uguali(menu.pasti, menu.pasti.map((p) => ({ ...p, fisso: true })))).toBe(true)
    expect(uguali(menu.pasti, menu.pasti.slice(1))).toBe(false)
    expect(uguali(menu.pasti, menu.pasti.with(0, { ...primo, piatti: ['pasta-al-pomodoro'] }))).toBe(false)
  })
  it('ritmo e nome proposto', () => {
    expect(ritmoDi(menu.pasti)).toEqual(RITMO_INIZIALE)
    expect(nomeProposto(1, [])).toBe('Settimana di gennaio')
    expect(nomeProposto(1, [menu])).toBe('Settimana di gennaio 2')
  })
  it('richiamato in un altro mese o con altre scelte: si cambiano solo i piatti che non vanno', () => {
    let cambiati = 0
    for (const x of [regole(7), regole(1, { vegetariana: true }), regole(7, { senzaGlutine: true }), regole(1, { persone: { adulto: 2, '1-3': 1 } }), { ...regole(1), esclusi: [primo.piatti[0]] }]) for (let s = 1; s <= 20; s++) {
      const prima = preparaSettimana(RITMO_INIZIALE, regole(1), [], casuale(s * 17))
      const no = new Set(nonAdatti(prima, x).map(({ r }) => r.id))
      const dopo = sostituisciNonAdatti(prima, x, casuale(s))
      expect(nonAdatti(dopo, x)).toEqual([])
      prima.forEach((p, i) => {
        const tipi = (ids: string[]) => ids.map((id) => ricetta(id)!.categoria).sort()
        expect(tipi(dopo[i].piatti)).toEqual(tipi(p.piatti))
        expect(dopo[i].fisso).toBe(p.fisso)
        for (const id of p.piatti) { if (no.has(id)) { cambiati++; expect(dopo[i].piatti).not.toContain(id) } else expect(dopo[i].piatti).toContain(id) }
      })
    }
    expect(cambiati).toBeGreaterThan(50)
    expect(nonAdatti(menu.pasti, regole(1))).toEqual([])
  })
})
