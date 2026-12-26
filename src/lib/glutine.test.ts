import { describe, expect, it } from 'vitest'
import { INGREDIENTI, RICETTE, allergeni, impostaPersonali, ingrediente, ingredientiPer, problemiGlutine, ricetta, rischioGlutine } from './dati'
import { FAMIGLIA_INIZIALE } from './famiglia'
import { RITMO_INIZIALE, alternative, conGlutineIn, preparaSettimana } from './settimana'
import { listaSpesa, testoSpesa } from './spesa'
import type { Famiglia, Pasto, Ricetta, Ritmo } from './tipi'

const casuale = (seme: number) => () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647 }
const piena: Ritmo = RITMO_INIZIALE.map((_, g) => ({ pranzo: g > 4 ? 'calma' : 'veloce', cena: 'veloce' }))
const sg: Famiglia = { ...FAMIGLIA_INIZIALE, senzaGlutine: true }
const pasto = (...piatti: string[]): Pasto => ({ giorno: 0, momento: 'cena', tempo: 'calma', piatti })
/** Controllo indipendente dal campo allergeni: nomi che di solito vogliono dire glutine. */
const SOSPETTI = /\b(pasta|penne|spaghetti|fusilli|lasagne|gnocch|gnocchetti|anelletti|ravioli|tortellini|pane|panini|pan grattato|farina(?! di (ceci|mais|riso|castagne|mandorle|grano saraceno))|semolino|cous|bulgur|farro|orzo|avena|seitan|pizz|birra|tortillas|salsa di soia|corn flakes|lievito madre|cracker|grissini|biscotti|focaccia|piadine)/i

describe('senza glutine', () => {
  it('elenco: le versioni senza esistono e non hanno glutine; «a rischio» e «con glutine» non si sovrappongono', () => {
    for (const i of INGREDIENTI) {
      const con = i.allergeni.includes('glutine')
      if (i.senzaGlutine) { expect(con, i.nome).toBe(true); expect(ingrediente(i.senzaGlutine)?.allergeni, i.nome).toBeDefined(); expect(ingrediente(i.senzaGlutine)!.allergeni, i.nome).not.toContain('glutine') }
      if (i.rischioGlutine) expect(con, i.nome).toBe(false)
      if (SOSPETTI.test(i.nome) && !/senza glutine|spaghetti di riso|lievito (di birra|istantaneo)/i.test(i.nome)) expect(con, i.nome).toBe(true)
    }
  })
  it('ogni ricetta: o è segnalata, o con questa famiglia non ha più glutine', () => {
    for (const r of RICETTE) {
      if (problemiGlutine(r)) { expect(allergeni(ingredientiPer(r, sg)), r.nome).toContain('glutine'); continue }
      const voci = ingredientiPer(r, sg)
      expect(allergeni(voci), r.nome).not.toContain('glutine')
      for (const v of voci) expect(SOSPETTI.test(v.nome) && !/senza glutine/.test(v.nome), `${r.nome}: ${v.nome}`).toBe(false)
    }
    const no = RICETTE.filter(problemiGlutine).map((r) => r.nome)
    for (const n of ['Pizza Margherita', 'Insalata di farro', "Minestra d'orzo", 'Pizzoccheri classici', 'Gnocchi alla romana', 'Pane integrale', 'Canederli in brodo', 'Focaccia con lievito madre']) expect(no).toContain(n)
    expect(ingredientiPer(ricetta('pasta-al-pomodoro')!, sg)[0].nome).toBe('pasta senza glutine')
    expect(ingredientiPer(ricetta('pasta-al-pomodoro')!, FAMIGLIA_INIZIALE)[0].nome).toBe('pasta')
  })
  it('i piatti di quinoa vanno bene così come sono, senza prodotti da controllare', () => {
    const quinoa = RICETTE.filter((r) => /quinoa/i.test(r.nome))
    expect(quinoa).toHaveLength(4)
    for (const r of quinoa) { expect(problemiGlutine(r)).toBeNull(); expect(ingredientiPer(r, sg)).toEqual(r.ingredienti); expect(r.ingredienti.some((i) => rischioGlutine(i.nome)), r.nome).toBe(false) }
  })
  it('se il testo parla di brodo, il brodo è tra gli ingredienti', () => {
    for (const r of RICETTE) if (/\bbrodo (vegetale|di)/i.test(r.testo)) expect(r.ingredienti.some((i) => /brodo/.test(i.nome)), r.nome).toBe(true)
  })
  it('in ogni mese, anche vegetariani e con 14 pasti: settimana completa, niente glutine, pochi doppioni', () => {
    for (const famiglia of [sg, { ...sg, vegetariana: true }]) for (let mese = 1; mese <= 12; mese++) for (let s = 1; s <= 10; s++) {
      const x = { famiglia, mese, esclusi: [] }
      const sett = preparaSettimana(piena, x, [], casuale(s * 97 + mese))
      expect(sett).toHaveLength(14)
      expect(conGlutineIn(sett)).toEqual([])
      for (const v of listaSpesa(sett, famiglia)) expect(ingrediente(v.nome)!.allergeni, v.nome).not.toContain('glutine')
      for (const p of sett) { expect(p.piatti.length).toBeGreaterThan(1); for (const id of p.piatti) for (const a of alternative(sett, p, id, x)) expect(problemiGlutine(a), a.nome).toBeNull() }
      if (!famiglia.vegetariana) {
        const breve = preparaSettimana(RITMO_INIZIALE, x, [], casuale(s * 31 + mese)).flatMap((p) => p.piatti).filter((id) => id !== 'pane-senza-glutine')
        expect(new Set(breve).size, `mese ${mese}`).toBe(breve.length)
      }
    }
  })
  it('un menù fatto prima dell’opzione viene segnalato, anche se bloccato', () => {
    const vecchio = [{ ...pasto('cous-cous-con-verdure', 'pane-integrale'), giorno: 5, fisso: true }]
    expect(conGlutineIn(vecchio).map((r) => r.nome)).toEqual(['Cous cous con verdure', 'Pane integrale'])
    const nuovo = preparaSettimana(RITMO_INIZIALE, { famiglia: sg, mese: 12, esclusi: [] }, vecchio, casuale(3))
    expect(conGlutineIn(nuovo)).toHaveLength(2)
  })
  it('un ingrediente fuori elenco non passa mai per senza glutine', () => {
    const mia: Ricetta = { ...ricetta('ceci-al-curry')!, id: 'mia-x', mia: true, ingredienti: [{ nome: 'Preparato X', dose: 10, unita: 'gr', fuoriLista: { reparto: 'Secco', carnePesce: false } }] }
    expect(problemiGlutine(mia)).toEqual({ contiene: [], ignoti: ['Preparato X'] })
    impostaPersonali([mia]); expect(conGlutineIn([pasto('mia-x')])).toHaveLength(1); impostaPersonali([])
  })
  it('spesa: i prodotti a rischio dicono di cercare la scritta, e quelli già spuntati tornano da controllare', () => {
    const p = [pasto('risotto-giallo', 'ceci-al-curry')]
    const con = listaSpesa(p, sg), senza = listaSpesa(p, FAMIGLIA_INIZIALE)
    expect(con.filter((v) => v.scritta).map((v) => v.nome)).toEqual(['Brodo vegetale', 'Curry'])
    expect(senza.some((v) => v.scritta)).toBe(false)
    expect(con.find((v) => v.nome === 'Curry')!.chiave).not.toBe(senza.find((v) => v.nome === 'Curry')!.chiave)
    expect(testoSpesa(con)).toContain('Curry (con la scritta «senza glutine»)')
    expect(testoSpesa(con, true)).toContain('non pensata per celiaci')
    expect(rischioGlutine('riso')).toBe(false)
  })
})
