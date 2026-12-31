import { expect, it } from 'vitest'
import css from '../stile.css?raw'
import { leggiTema, scuro } from './tema'

it('finché non si sceglie, l’app è chiara', () => { expect(leggiTema()).toBe('chiaro') })

it('automatico segue il telefono, le altre scelte no', () => {
  expect([scuro('auto', true), scuro('auto', false)]).toEqual([true, false])
  expect([scuro('chiaro', true), scuro('scuro', false)]).toEqual([false, true])
})

it('i due temi hanno le stesse tinte, e fuori da lì non ci sono colori scritti a mano', () => {
  const tinte = (blocco: string) => [...blocco.matchAll(/(--[a-z-]+):/g)].map((m) => m[1]).sort()
  const inizio = css.indexOf(':root[data-tema="scuro"]')
  const fine = css.indexOf('}', inizio)
  expect(inizio).toBeGreaterThan(0)
  expect(tinte(css.slice(inizio, fine))).toEqual(tinte(css.slice(0, css.indexOf('}'))))
  // resta solo il bianco sui riempimenti viola e rossi, uguale nei due temi
  expect([...css.slice(fine).matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0])).toEqual(['#fff', '#fff'])
})
