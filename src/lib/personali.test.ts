import { afterEach, describe, expect, it } from 'vitest'
import { INGREDIENTI, RICETTE, impostaPersonali, nonControllati, ricetta, vegetariana } from './dati'
import { FAMIGLIA_INIZIALE, doseFamiglia } from './famiglia'
import { conStagione, gruppiDa, periodo } from './gruppi'
import { BOZZA_VUOTA, RIGA_VUOTA, daBozza, errori, inBozza, inElenco, inRicetta, leggi, leggiFile, linkTelegram, linkWhatsApp, mailProposta, scriviFile, simili, testoCondiviso, testoProposta, type Bozza } from './personali'
import { RITMO_INIZIALE, mettiPiatto, possibili, preparaSettimana } from './settimana'
import { REPARTI, listaSpesa } from './spesa'
import type { Pasto } from './tipi'
import { valuta } from './voto'

const riga = (nome: string, dose: string, unita = 'gr', altro = {}) => ({ ...RIGA_VUOTA, nome, dose, unita, ...altro })
const bozza: Bozza = {
  ...BOZZA_VUOTA, nome: ' Ceci e tofu ', categoria: 'secondo', minuti: '25', per: '4', testo: 'Cuocere.',
  ingredienti: [riga('CECI in scatola ', '480'), riga('zucchine', '600'), riga('Olio evo', '40', 'ml'), riga('Tofu affumicato', '200', 'gr', { reparto: 'Frigo', carnePesce: false, aggiunta: true }), riga('', '')],
}
const mia = daBozza(bozza, () => 'mia-1')
const pasto = (giorno: number, piatti: string[]): Pasto => ({ giorno, momento: 'cena', tempo: 'calma', piatti })
afterEach(() => impostaPersonali([]))

describe('gruppi alimentari ricavati dagli ingredienti', () => {
  it('coincidono con le etichette delle ricette dell’app, salvo poche eccezioni', () => {
    const piatti = RICETTE.filter((r) => !r.resa && r.categoria !== 'pane')
    for (const [g, errori] of [['LEGUMI', 0], ['PESCE', 2], ['CARNEROSSA', 0], ['CARNEBIANCA', 0], ['AFFETTATO', 0], ['UOVA', 0], ['FORMAGGIO', 8], ['PATATE', 8], ['VERDURA', 30], ['RISO', 0]] as const) {
      const diverse = piatti.filter((r) => r.etichette.includes(g) !== gruppiDa(r.ingredienti).includes(g)).map((r) => r.nome)
      expect(diverse.length, `${g}: ${diverse}`).toBeLessThanOrEqual(errori)
    }
  })
  it('ogni carne o pesce in elenco ha un gruppo', () => {
    expect(INGREDIENTI.filter((i) => i.carnePesce && !i.gruppo).map((i) => i.nome)).toEqual(['Brodo di carne', 'Brodo di pesce', 'Colla di pesce', 'Salsa Worcester', 'Strutto'])
  })
  it('elenco: nomi tutti diversi, reparti e allergeni conosciuti, allergeni ovvi presenti', () => {
    const allergeni = ['glutine', 'crostacei', 'uova', 'pesce', 'arachidi', 'soia', 'latte', 'frutta_guscio', 'sedano', 'senape', 'sesamo', 'solfiti', 'lupini', 'molluschi']
    expect(new Set(INGREDIENTI.map((i) => inElenco(i.nome))).size).toBe(INGREDIENTI.length)
    for (const i of INGREDIENTI) {
      expect(Object.keys(REPARTI), i.nome).toContain(i.reparto)
      for (const a of i.allergeni) expect(allergeni, i.nome).toContain(a)
      if (i.gruppo === 'FORMAGGIO') expect(i.allergeni, i.nome).toContain('latte')
      if (i.gruppo === 'UOVA') expect(i.allergeni, i.nome).toContain('uova')
      if (i.gruppo === 'PESCE') expect(i.allergeni.some((a) => ['pesce', 'crostacei', 'molluschi'].includes(a)), i.nome).toBe(true)
      if (i.gruppo === 'PASTA' && !/senza glutine/.test(i.nome)) expect(i.allergeni, i.nome).toContain('glutine')
    }
  })
})

describe('ricette dell’utente', () => {
  it('riconosce gli ingredienti in elenco e ricava gruppi, stagione e dosi', () => {
    expect(errori(bozza)).toEqual([])
    const r = inRicetta(mia)
    expect(mia.nome).toBe('Ceci e tofu')
    expect(mia.ingredienti.map((i) => i.nome)).toEqual(['ceci in scatola', 'zucchine', 'olio EVO', 'Tofu affumicato'])
    expect(r.etichette).toEqual(['VERDURA', 'LEGUMI'])
    expect(r.mesi).toEqual([5, 6, 7, 8, 9, 10, 11])
    // riportate a 4 adulti tornano le dosi scritte
    const quattro = { persone: { adulto: 4 }, vegetariana: false }
    mia.ingredienti.forEach((i, n) => expect(doseFamiglia(r.ingredienti[n].dose, i.unita, i.nome, quattro)).toBeCloseTo(i.dose))
    expect(errori({ ...bozza, nome: '', per: '0', ingredienti: [riga('Riso', '')] })).toHaveLength(3)
    expect(errori({ ...bozza, ingredienti: [riga('Riso', '100'), riga('riso', '50')] })).toHaveLength(1)
  })
  it('ingrediente fuori elenco: va nella spesa, allergeni non controllati, mai «vegetariano» se non si sa', () => {
    const r = inRicetta(mia)
    impostaPersonali([r])
    expect(nonControllati(r.ingredienti)).toEqual(['Tofu affumicato'])
    expect(vegetariana(r)).toBe(true)
    const nonSa = inRicetta({ ...mia, ingredienti: mia.ingredienti.map((i) => (i.fuoriLista ? { ...i, fuoriLista: { reparto: 'Frigo', carnePesce: null } } : i)) })
    expect(vegetariana(nonSa)).toBe(false)
    const voce = listaSpesa([pasto(0, ['mia-1'])], { persone: { adulto: 4 }, vegetariana: false }).find((v) => v.nome === 'Tofu affumicato')
    expect(voce).toMatchObject({ reparto: 'Banco frigo', quanto: '200 g' })
  })
  it('tra gli ingredienti solo quelli dell’elenco; gli altri vanno tra le aggiunte alla spesa', () => {
    const e = errori({ ...bozza, ingredienti: [riga('ceci in scatola', '400'), riga('Tofu affumicato', '200')] })
    expect(e).toHaveLength(1)
    expect(e[0]).toContain('non è nell’elenco')
    expect(errori({ ...bozza, ingredienti: [riga('Tofu affumicato', '200', 'gr', { aggiunta: true })] })).toEqual(['Aggiungi almeno un ingrediente dell’elenco.'])
    expect(simili('zucchina')).toContain('Zucchine')
    expect(simili('xyz')).toEqual([])
    // la prima parola conta di più: il tofu affumicato è tofu, non pancetta
    expect(simili('tofu affumicato')[0]).toBe('Tofu')
  })
  it('stagioni che non si incontrano: mai proposta e fuori stagione nel voto, salvo surgelati', () => {
    const p = daBozza({ ...bozza, ingredienti: [riga('asparagi', '400'), riga('zucca', '400')] }, () => 'mia-2')
    const r = inRicetta(p)
    expect(r.mesi).toEqual([])
    expect(conStagione(r.ingredienti)).toEqual(['asparagi (da marzo a maggio)', 'zucca (da luglio a febbraio)'])
    impostaPersonali([r])
    for (let mese = 1; mese <= 12; mese++) expect(possibili('secondo', null, { famiglia: FAMIGLIA_INIZIALE, mese, esclusi: [] }).some((x) => x.id === 'mia-2')).toBe(false)
    expect(valuta([0, 1, 2, 3].map((g) => pasto(g, ['mia-2'])), false, 4)!.fuoriStagione).toEqual([p.nome])
    expect(inRicetta({ ...p, tuttoAnno: true }).mesi).toHaveLength(12)
    expect(periodo([4])).toBe('aprile')
    expect(periodo([1, 2, 4, 12])).toBe('aprile e da dicembre a febbraio')
  })
  it('entra nella settimana solo se si vuole, ma si può sempre mettere a mano', () => {
    const x = { famiglia: FAMIGLIA_INIZIALE, mese: 6, esclusi: [] }
    const volte = () => { let n = 0; for (let i = 0; i < 300; i++) if (preparaSettimana(RITMO_INIZIALE, x).some((p) => p.piatti.includes('mia-1'))) n++; return n }
    impostaPersonali([inRicetta(mia)])
    expect(volte()).toBeGreaterThan(0)
    impostaPersonali([inRicetta({ ...mia, proponi: false })])
    expect(volte()).toBe(0)
    expect(possibili('secondo', 'veloce', x).some((r) => r.id === 'mia-1')).toBe(true)
    const p = mettiPiatto({ ...pasto(0, ['pasta-al-ragu', 'carote-julienne']) }, 'mia-1')
    expect(p).toMatchObject({ piatti: ['mia-1', 'carote-julienne'], fisso: true })
    const q = mettiPiatto({ ...pasto(0, ['pasta-al-pomodoro', 'frittata', 'carote-julienne', 'pane-integrale']) }, 'pasta-al-ragu')
    expect(q.piatti).toEqual(['pasta-al-ragu', 'carote-julienne'])
  })
  it('file: andata e ritorno, e contenuti rovinati scartati', () => {
    expect(leggiFile(scriviFile([mia]))).toEqual({ ricette: [mia], scartate: 0, menu: [], menuScartati: 0 })
    expect(daBozza(inBozza(mia), () => '')).toEqual(mia)
    expect(leggiFile('{"app":"altro","ricette":[]}')).toBeNull()
    expect(leggiFile('non json')).toBeNull()
    for (const guasto of [null, {}, { ...mia, id: 'pasta-al-ragu' }, { ...mia, minuti: 'x' }, { ...mia, per: 0 }, { ...mia, ingredienti: [{ nome: 'riso', dose: -1, unita: 'gr' }] }, { ...mia, categoria: 'pane' }]) expect(leggi(guasto)).toBeNull()
  })
  it('un ingrediente fuori elenco senza dettagli resta segnalato', () => {
    const r = leggi({ ...mia, ingredienti: [{ nome: 'Alga inventata', dose: 100, unita: 'gr' }] })!
    expect(r.ingredienti[0].fuoriLista).toEqual({ reparto: 'Altro', carnePesce: null })
  })
  it('la mail per il team contiene la ricetta com’è stata scritta e i dati per importarla', () => {
    const t = testoProposta(mia)
    expect(t).toContain('- Tofu affumicato: 200 g (aggiunta alla spesa, non in elenco)')
    expect(leggi(JSON.parse(t.split('\n').at(-1)!))).toEqual(mia)
    expect(mailProposta(mia)).toMatch(/^mailto:[^?]+\?subject=Ricetta/)
  })
  it('agli amici arriva solo la ricetta, senza dati tecnici', () => {
    const t = testoCondiviso(mia)
    expect(t).toMatch(/^Ceci e tofu\nTempo: 25 minuti/)
    expect(t).toContain('- Tofu affumicato: 200 g\n')
    expect(t).toContain('Come si fa:\nCuocere.')
    expect(t).not.toMatch(/[{}]|mia-|dati per/)
    expect(new URL(linkWhatsApp(mia)).searchParams.get('text')).toContain(t)
    const tg = new URL(linkTelegram(mia)).searchParams
    expect(tg.get('text')).toBe(t)
    expect(tg.get('url')).toMatch(/^https:.*menu-creattivi/)
  })
  it('le ricette dell’app hanno tutte un nome diverso dagli id personali', () => {
    expect(RICETTE.some((r) => r.id.startsWith('mia-'))).toBe(false)
    expect(ricetta('mia-1')).toBeUndefined()
  })
})

describe('voto', () => {
  const buona = [pasto(0, ['ceci-al-curry', 'spinaci-saltati']), pasto(1, ['salmone-e-patate-al-forno', 'finocchi-al-forno']), pasto(2, ['lenticchie-al-pomodoro', 'coste-in-padella']), pasto(3, ['frittata', 'broccoli-e-cipolla-saltati'])]
  it('serve un minimo di pasti; una settimana varia prende un voto alto', () => {
    expect(valuta(buona.slice(0, 3), false, 1)).toBeNull()
    expect(valuta(buona, false, 1)!.voto).toBeGreaterThanOrEqual(90)
  })
  it('troppa carne rossa e niente legumi abbassano il voto e dicono dove', () => {
    const v = valuta([0, 1, 2, 3].map((g) => pasto(g, ['hamburger'])), false, 1)!
    expect(v.voto).toBeLessThan(60)
    expect(v.criteri.find((c) => c.nome === 'Carne rossa')).toMatchObject({ problema: 'troppo', volte: 4, piatti: ['Hamburger'] })
  })
  it('a una cucina vegetariana non si chiede il pesce', () => {
    expect(valuta(buona, true, 1)!.criteri.some((c) => c.nome === 'Pesce')).toBe(false)
  })
  it('conta anche le ricette dell’utente e segnala gli ingredienti fuori elenco e la stagione', () => {
    impostaPersonali([inRicetta(mia)])
    const v = valuta([...buona, pasto(4, ['mia-1'])], false, 1)!
    expect(v.criteri.find((c) => c.nome === 'Legumi')!.piatti).toContain('Ceci e tofu')
    expect(v.fuoriElenco).toEqual(['Tofu affumicato'])
    expect(v.fuoriStagione).toEqual(['Ceci e tofu'])
  })
  it('le settimane proposte dall’app prendono quasi sempre almeno 80', () => {
    const voti = Array.from({ length: 240 }, (_, i) => valuta(preparaSettimana(RITMO_INIZIALE, { famiglia: FAMIGLIA_INIZIALE, mese: (i % 12) + 1, esclusi: [] }), false, (i % 12) + 1)!.voto)
    expect(voti.filter((v) => v < 80).length).toBeLessThan(5)
  })
})
