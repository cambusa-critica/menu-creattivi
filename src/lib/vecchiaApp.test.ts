import { describe, expect, it } from 'vitest'
import elenchi from '../../data/vecchia-app.json'
import { ricetta } from './dati'
import { leggiMenu, richiama } from './menu'
import { menuVecchiaApp, valoreQt } from './vecchiaApp'

const posto = (elenco: 'Primo' | 'Secondo' | 'FullMeal' | 'Contorni' | 'Pane', id: string) => elenchi[elenco].indexOf(id)
// come il file che scrive Qt: nomi con accenti e virgole, chiavi vuote, sezioni che non servono
const FILE = `[General]
check_visible=true
name_menu_0="Men\\xf9 di Anna, estate"
name_menu_1=
name_menu_2=Due settimane

[cat_0]
menu_name=Ultimo
n_days=1
p1=${posto('Primo', 'pasta-al-pomodoro')}
b1=2

[cat_1]
menu_name=altro
n_days=2
b1=1
p1=${posto('Primo', 'pasta-al-pomodoro')}
pp1=0
ppp1=${posto('Contorni', 'insalata-mista')}
pnp1=2
c1=${posto('FullMeal', 'polenta-e-brasato')}
fc1=3
c_p2=25
c_s2=${posto('Secondo', 'frittata')}
c_s3=1

[cat_2]
n_days=1
p1=1

[cat_3]
n_days=9
c_p1=1
c_p9=2
`

describe('menù della vecchia app', () => {
  it('ogni piatto dell’elenco esiste ancora', () => {
    for (const lista of [elenchi.Primo, elenchi.Secondo, elenchi.FullMeal, elenchi.Contorni, elenchi.Pane]) for (const id of lista) if (id) expect(ricetta(id), id).toBeDefined()
    expect([elenchi.Primo, elenchi.Secondo, elenchi.FullMeal, elenchi.Contorni, elenchi.Pane].map((l) => l.length)).toEqual([36, 39, 31, 38, 6])
  })
  it('legge nomi e piatti', () => {
    expect(valoreQt('"Men\\xf9 \\"mio\\""')).toBe('Menù "mio"')
    const { menu, persi } = menuVecchiaApp(FILE)
    expect(menu.map((m) => m.nome)).toEqual(['Menù di Anna, estate (vecchia app)', 'Due settimane, settimana 1 (vecchia app)', 'Due settimane, settimana 2 (vecchia app)', 'Ultimo (vecchia app)'])
    expect(persi).toBe(1) // «Pranzo al sacco»
    expect(menu[0].pasti).toEqual([
      { giorno: 0, momento: 'pranzo', tempo: ricetta('pasta-al-pomodoro')!.minuti > 30 ? 'calma' : 'veloce', piatti: ['pasta-al-pomodoro', 'insalata-mista', 'pane-integrale'] },
      { giorno: 0, momento: 'cena', tempo: 'calma', piatti: ['polenta-e-brasato'] },
      { giorno: 1, momento: 'cena', tempo: expect.any(String), piatti: ['frittata'] },
    ])
    expect(menu[2].pasti[0]).toMatchObject({ giorno: 1, piatti: ['fave-e-erbette'] })
  })
  it('i menù trovati sono validi e si possono richiamare', () => {
    for (const m of menuVecchiaApp(FILE).menu) { expect(leggiMenu(m)).toEqual(m); expect(richiama(m).mancanti).toEqual([]) }
  })
  it('un file vuoto, rovinato o senza menù non dà niente', () => {
    for (const t of ['', '[cat_1', 'x=\\xffffffff', '[cat_1]\nn_days=boh\np1=999\n[General]\nname_menu_0=A', '[__proto__]\na=1']) expect(menuVecchiaApp(t).menu).toEqual([])
  })
})
