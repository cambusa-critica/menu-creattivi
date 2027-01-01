import { describe, expect, it } from 'vitest'
import { FAMIGLIA_INIZIALE } from './famiglia'
import { FRUTTI, dosiFrutta, fruttaFuoriStagione, inStagione, leggiFrutta, proponiFrutta, stessaFrutta, valoriFrutta } from './frutta'
import { comeSalvato, leggiMenu } from './menu'
import { nutrienti, valoriSettimana } from './nutrienti'
import { leggiFile, scriviFile } from './personali'
import { listaSpesa } from './spesa'
import type { Frutta, MenuSalvato, Pasto } from './tipi'
import { valuta } from './voto'

const casuale = (seme: number) => () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647 }
const UN_ADULTO = { persone: { adulto: 1 }, vegetariana: false }
const sera = (giorno: number, piatti: string[]): Pasto => ({ giorno, momento: 'cena', tempo: 'veloce', piatti })
const settimana = [0, 1, 2, 3, 4, 5, 6].map((g) => sera(g, ['pasta-al-pomodoro', 'insalata-mista']))
const mele: Frutta = { porzioni: 2, scelte: ['Mela', 'Kiwi'] }

describe('frutta della settimana', () => {
  it('ogni frutto ha i valori nutrizionali; mais e castagne non sono frutta da tavola', () => {
    for (const f of FRUTTI) expect(nutrienti(f.nome), f.nome).toBeDefined()
    expect(FRUTTI.map((f) => f.nome)).not.toContain('Castagne')
    expect(FRUTTI.length).toBeGreaterThan(20)
  })
  it('in ogni mese si propongono almeno 3 frutti diversi, tutti di stagione', () => {
    for (let m = 1; m <= 12; m++) for (let s = 1; s < 20; s++) {
      const f = proponiFrutta(m, 2, null, casuale(s * 31))
      expect(f.scelte.length, `${m}`).toBeGreaterThanOrEqual(3)
      expect(new Set(f.scelte).size).toBe(f.scelte.length)
      expect(f.scelte.every((n) => inStagione(n, m))).toBe(true)
      expect(f.scelte).not.toContain('Pompelmo')
    }
  })
  it('ricreando il menù resta quella scelta a mano, se è di stagione', () => {
    expect(proponiFrutta(1, 1, { porzioni: 3, scelte: ['Mela', 'Fragole'], aMano: true })).toEqual({ porzioni: 1, scelte: ['Mela'], aMano: true })
    expect(proponiFrutta(1, 2, { porzioni: 2, scelte: ['Fragole'], aMano: true }).scelte).not.toContain('Fragole')
  })
  it('spesa: 150 g a porzione per un adulto, più gli scarti, solo per i giorni del menù', () => {
    const di = (n: string, f = UN_ADULTO, s = settimana, x: Frutta | null = mele) => listaSpesa(s, f, x).find((v) => v.nome === n)?.quanto
    // 2 porzioni per 7 giorni in due frutti: 1050 g netti l'uno; la mela si mangia per l'85%, il kiwi per l'87%
    expect([di('Mele'), di('Kiwi')]).toEqual(['1,3 kg', '1,3 kg'])
    expect(di('Mele', { ...UN_ADULTO, persone: { adulto: 2 } })).toBe('2,5 kg')
    expect(di('Mele', UN_ADULTO, settimana.slice(0, 2))).toBe('400 g')
    for (const x of [null, { ...mele, porzioni: 0 }, { porzioni: 2, scelte: [] }]) expect(listaSpesa(settimana, UN_ADULTO, x)).toEqual(listaSpesa(settimana, UN_ADULTO))
    expect(dosiFrutta(mele, 0)).toEqual([])
  })
  it('spesa: la frutta dei piatti e quella da tavola stanno in una riga sola', () => {
    const voci = listaSpesa([...settimana, { ...sera(0, ['finocchi-all-arancia']), momento: 'pranzo' }], FAMIGLIA_INIZIALE, { porzioni: 1, scelte: ['Arancia'] }).filter((v) => /aranc/i.test(v.nome))
    expect(voci.map((v) => v.nome)).toEqual(['Arance'])
    expect(voci[0].per).toEqual(['Frutta della settimana', 'Finocchi all\'arancia'])
  })
  it('voto: la frutta conta; finché non è stata aggiunta il voto resta quello di prima', () => {
    const v = (f: Frutta | null, mese = 1) => valuta(settimana, false, mese, f)!
    expect(v(null)).toEqual(valuta(settimana, false, 1))
    expect(v(null).criteri.some((c) => c.nome === 'Frutta')).toBe(false)
    const punti = [0, 1, 2, 3].map((porzioni) => v({ ...mele, porzioni }).criteri.find((c) => c.nome === 'Frutta')!)
    expect(punti.map((c) => c.punti)).toEqual([0, 5, 10, 10])
    expect(punti.map((c) => c.problema)).toEqual(['poco', 'poco', undefined, undefined])
    expect(v({ porzioni: 2, scelte: [] }).criteri.find((c) => c.nome === 'Frutta')!.punti).toBe(0)
    expect(v({ porzioni: 2, scelte: ['Fragole'] }).fuoriStagione).toContain('Fragole')
    expect(fruttaFuoriStagione({ porzioni: 2, scelte: ['Fragole'] }, 3)).toEqual([])
  })
  it('valori: ogni giorno la media della frutta scelta, per un adulto', () => {
    const v = valoriFrutta(mele)!
    expect(v.kcal).toBeCloseTo(150 * 0.44 + 150 * 0.48, 6)
    const senza = valoriSettimana(settimana, UN_ADULTO), con = valoriSettimana(settimana, UN_ADULTO, v)
    expect(con[3].totale.kcal - senza[3].totale.kcal).toBeCloseTo(v.kcal, 6)
    expect(valoriFrutta({ ...mele, porzioni: 0 })).toBeUndefined()
  })
  it('menù salvati: con la frutta, senza, e con dati rovinati', () => {
    const m: MenuSalvato = { id: 'menu-a1', nome: 'X', quando: '2027-01-10', pasti: settimana, frutta: mele }
    const { frutta: _, ...vecchio } = m
    expect(leggiFile(scriviFile([], [m, vecchio]))!.menu).toEqual([m, vecchio])
    expect(leggiMenu({ ...m, frutta: { porzioni: 9, scelte: 'x' } })).toEqual(vecchio)
    expect(leggiFrutta({ porzioni: 1, scelte: ['Mela', 'Mela', 'Durian', 3] })).toEqual({ porzioni: 1, scelte: ['Mela'] })
    for (const x of [null, undefined, 3, 'x', [], { porzioni: 1.5, scelte: [] }]) expect(leggiFrutta(x)).toBeNull()
    expect([comeSalvato(m, settimana, { ...mele, scelte: ['Kiwi', 'Mela'], aMano: true }), comeSalvato(m, settimana, { ...mele, porzioni: 1 }), comeSalvato(vecchio, settimana, null), comeSalvato(vecchio, settimana, mele)]).toEqual([true, false, true, false])
    expect(stessaFrutta(null, null)).toBe(true)
  })
})
