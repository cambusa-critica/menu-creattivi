import { expect, it } from 'vitest'
import { FAMIGLIA_INIZIALE } from './famiglia'
import { RICETTE } from './dati'
import { chiMangia, consiglio, quandoCucini, trova } from './parole'
import { RITMO_INIZIALE } from './settimana'

it('dice chi mangia', () => {
  expect(chiMangia(FAMIGLIA_INIZIALE)).toBe('2 adulti e 1 bambino')
  expect(chiMangia({ persone: { adulto: 1, '60+': 1, '11-14': 1, '4-6': 1, '1-3': 1 }, vegetariana: false })).toBe('2 adulti, 1 ragazzo e 2 bambini')
  expect(chiMangia({ persone: {}, vegetariana: false })).toBe('Nessuno, per ora')
})

it('dice quando si cucina', () => {
  expect(quandoCucini(RITMO_INIZIALE)).toBe('Ogni sera e la domenica a pranzo')
  const tutti = RITMO_INIZIALE.map(() => ({ pranzo: 'veloce', cena: 'calma' }) as const)
  expect(quandoCucini([...tutti])).toBe('Ogni giorno, pranzo e cena')
  expect(quandoCucini(tutti.map((g, i) => ({ pranzo: i > 4 ? g.pranzo : 'no', cena: i < 5 ? g.cena : 'no' })))).toBe('5 cene, il sabato e la domenica a pranzo')
  expect(quandoCucini(tutti.map(() => ({ pranzo: 'no', cena: 'no' })))).toBe('Nessun pasto scelto')
})

it('dice che cosa migliorare', () => {
  expect(consiglio([{ nome: 'Pesce' }])).toBe('Ben equilibrata.')
  expect(consiglio([{ nome: 'Salumi', problema: 'troppo' }, { nome: 'Pesce', problema: 'poco' }, { nome: 'Legumi', problema: 'poco' }])).toBe('Meglio con più pesce, più legumi e meno salumi.')
})

it('cerca nel nome e negli ingredienti, senza badare agli accenti', () => {
  const trovate = (s: string) => RICETTE.filter((r) => trova(r, s)).map((r) => r.nome)
  expect(trovate('margherita')).toEqual(['Pizza Margherita'])
  expect(trovate('PIZZA carciofi')).toContain('Pizza ai carciofi')
  expect(trovate('')).toHaveLength(RICETTE.length)
})
