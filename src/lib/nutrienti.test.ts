import { describe, expect, it } from 'vitest'
import { INGREDIENTI, RICETTE } from './dati'
import { FAMIGLIA_INIZIALE } from './famiglia'
import { nutrienti, scriviGrammi, scriviKcal, somma, valoriRicetta, valoriSettimana } from './nutrienti'
import { inRicetta } from './personali'
import type { Dose, Personale } from './tipi'
import json from '../../data/nutrienti.json'

const di = (nome: string, f = FAMIGLIA_INIZIALE) => valoriRicetta(RICETTE.find((r) => r.nome === nome)!, f)
const mia = (ingredienti: Dose[], per = 1): Personale => ({ id: 'mia-x', nome: 'X', categoria: 'secondo', minuti: 10, per, resa: '', ingredienti, testo: '', prima: '', forno: false, tuttoAnno: true, proponi: true })

describe('valori nutrizionali', () => {
  it('ogni ingrediente ha valori con la fonte, tranne quelli senza una voce affidabile', () => {
    expect(INGREDIENTI.filter((i) => !nutrienti(i.nome)).map((i) => i.nome)).toEqual(['Carciofini sott\'olio', 'Seitan'])
    const nomi = new Set(INGREDIENTI.map((i) => i.nome))
    for (const [nome, n] of Object.entries(json)) {
      expect(nomi.has(nome), nome).toBe(true)
      expect(n.fonte, nome).toMatch(/^(CREA \d{6}|USDA \d{6}|calcolo: .+|-)$/)
      // CREA dà i carboidrati come monosaccaridi: lo zucchero supera di poco i 100 g
      expect(n.carboidrati + n.grassi + n.proteine, nome).toBeLessThan(106)
    }
  })
  it('energia e nutrienti della stessa voce vanno d’accordo', () => {
    // a parte alcol, spezie e lieviti (nelle ricette pesano pochissimo), lo scarto viene dalla fibra
    const altri = /vino|marsala|birra|lievito|curry|masala|cannella|curcuma|origano|maggiorana|paprika|pepe|semi di|aceto|coriandolo|timo|zenzero|garofano|alloro|ginepro/i
    for (const [nome, n] of Object.entries(json)) {
      if (n.kcal < 50 || altri.test(nome)) continue
      const conto = 4 * n.proteine + 9 * n.grassi + 3.75 * n.carboidrati
      expect(Math.abs(conto - n.kcal) / n.kcal, nome).toBeLessThan(0.32)
    }
  })
  it('nessun ingrediente delle ricette dell’app resta fuori dal conto', () => {
    for (const r of RICETTE) expect(valoriRicetta(r, FAMIGLIA_INIZIALE).mancano, r.nome).toEqual([])
    for (const r of RICETTE) expect(valoriRicetta(r, { ...FAMIGLIA_INIZIALE, senzaGlutine: true }).mancano, r.nome).toEqual([])
  })
  it('pasta al pomodoro per un adulto, con il conto fatto a mano', () => {
    const v = di('Pasta al pomodoro')
    // pasta 91 g, pelati 91 g, cipolla 26 g (83% netto), olio 5 ml (4,6 g)
    expect(v.kcal).toBeCloseTo(91 * 3.41 + 91 * 0.22 + 26 * 0.83 * 0.28 + 4.6 * 8.99, 0)
    expect(v.carboidrati).toBeCloseTo(91 * 0.727 + 91 * 0.03 + 26 * 0.83 * 0.057, 0)
    expect(v.proteine).toBeCloseTo(91 * 0.135 + 91 * 0.012 + 26 * 0.83 * 0.01, 0)
  })
  it('non cambia con il numero di persone', () => {
    expect(di('Pasta al pomodoro', { persone: { adulto: 6, '1-3': 2 }, vegetariana: false })).toEqual(di('Pasta al pomodoro'))
  })
  it('una ricetta dell’utente: porzione da adulto, pezzi, e quello che non si sa si dice', () => {
    const v = valoriRicetta(inRicetta(mia([{ nome: 'uova', dose: 4, unita: 'unità' }, { nome: 'riso', dose: 160, unita: 'gr' }, { nome: 'olio EVO', dose: 0, unita: 'qb' }, { nome: 'Tofu affumicato', dose: 200, unita: 'gr', fuoriLista: { reparto: 'Frigo', carnePesce: false } }, { nome: 'verza', dose: 1, unita: 'unità' }], 2)), FAMIGLIA_INIZIALE)
    expect(v.kcal).toBeCloseTo(100 * 1.28 + 80 * 3.34, 0)
    expect(v.mancano).toEqual(['Tofu affumicato', 'verza'])
    expect([v.qb, v.qbGrassi]).toEqual([true, true])
  })
  it('totali: ogni giorno somma i suoi piatti, la settimana somma i giorni', () => {
    const g = valoriSettimana([
      { giorno: 5, momento: 'pranzo', tempo: 'calma', piatti: ['pasta-al-pomodoro', 'insalata-mista'] },
      { giorno: 5, momento: 'cena', tempo: 'veloce', piatti: ['frittata', 'mia-cancellata'] },
      { giorno: 0, momento: 'cena', tempo: 'veloce', piatti: ['pasta-al-pomodoro'] },
      { giorno: 2, momento: 'cena', tempo: 'veloce', piatti: ['mia-cancellata'] },
    ], FAMIGLIA_INIZIALE)
    const kcal = (...nomi: string[]) => nomi.reduce((t, n) => t + di(n).kcal, 0)
    // i giorni senza piatti conosciuti non compaiono
    expect(g.map((x) => [x.giorno, x.pasti.length])).toEqual([[0, 1], [5, 2]])
    expect(g[1].totale.kcal).toBeCloseTo(kcal('Pasta al pomodoro', 'Insalata mista', 'Frittata'), 6)
    expect(somma(g.map((x) => x.totale)).kcal).toBeCloseTo(kcal('Pasta al pomodoro', 'Pasta al pomodoro', 'Insalata mista', 'Frittata'), 6)
    expect(somma([])).toMatchObject({ kcal: 0, mancano: [] })
    // le dosi di un dolce sono di tutta la ricetta: non si sommano, e lo si dice
    const biscotti = RICETTE.find((r) => r.resa === '30 biscotti')!
    expect(valoriSettimana([{ giorno: 0, momento: 'cena', tempo: 'calma', piatti: [biscotti.id] }], FAMIGLIA_INIZIALE)[0].totale).toMatchObject({ kcal: 0, mancano: [biscotti.nome] })
  })
  it('si scrivono arrotondati', () => {
    expect([scriviKcal(396.4), scriviKcal(3), scriviKcal(17.6), scriviKcal(2345)]).toEqual(['400 kcal', 'meno di 5 kcal', '18 kcal', '2350 kcal'])
    expect([scriviGrammi(0), scriviGrammi(0.3), scriviGrammi(13.6)]).toEqual(['0 g', 'meno di 1 g', '14 g'])
  })
})
