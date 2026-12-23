// Fabbisogno energetico medio (kcal/die) con PAL 1,6. Fonte: SINU, LARN V revisione (2024), tabelle riassuntive:
// https://sinu.it/wp-content/uploads/2025/07/Tabelle-riassuntive_online.pdf (letto il 22/12/2026)
import { expect, it } from 'vitest'
import { FASCE } from './famiglia'

const M = [1000, 1230, 1380, 1450, 1530, 1610, 1700, 1790, 1900, 2000, 2110, 2250, 2420, 2600, 2740, 2870, 2950] // da 1 a 17 anni
const F = [910, 1150, 1280, 1350, 1410, 1480, 1560, 1650, 1770, 1850, 1960, 2060, 2150, 2230, 2280, 2310, 2340]
const RIFERIMENTO = F[9] // bambina di 10 anni
const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const eta = (da: number, a: number) => media([...M.slice(da - 1, a), ...F.slice(da - 1, a)])
const KCAL: Record<string, number> = {
  '1-3': eta(1, 3), '4-6': eta(4, 6), '7-10': eta(7, 10), '11-14': eta(11, 14), '15-17': eta(15, 17),
  // stature di 1,75 m (uomini) e 1,62 m (donne, interpolata tra 1,60 e 1,65), come per Cambusa Critica
  adulto: media([2660, 2100 + (2150 - 2100) * 0.4]), // 30-59 anni
  '60+': media([2230, 1890 + (1940 - 1890) * 0.4]), // 60-80 anni
}

it('i coefficienti corrispondono ai LARN 2024, arrotondati a 0,05', () => {
  for (const f of FASCE) {
    const esatto = KCAL[f.id] / RIFERIMENTO
    console.log(f.id, Math.round(KCAL[f.id]), esatto.toFixed(3), f.coeff)
    expect(f.coeff, f.id).toBeCloseTo(Math.round(esatto * 20) / 20)
  }
})
