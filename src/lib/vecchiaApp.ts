/**
 * I menù salvati con la vecchia app Android (Qt, versione 1.3): dopo l'aggiornamento restano nel file delle impostazioni Qt.
 *
 * Formato (INI di QSettings):
 * - [cat_0] è il menù in lavorazione, [cat_1]…[cat_5] i 5 salvataggi; i nomi sono in [General] name_menu_0…name_menu_4
 *   (name_menu_i → cat_{i+1}), vuoto = posto libero;
 * - i piatti sono chiavi <prefisso><giorno> (giorno 1…15) con la POSIZIONE nell'elenco della vecchia app (0 = niente):
 *   data/vecchia-app.json traduce la posizione nella ricetta di oggi. Colazioni, merende e frutta qui non ci sono.
 */
import elenchi from '../../data/vecchia-app.json'
import { VELOCE, ricetta } from './dati'
import type { MenuSalvato, Momento, Pasto } from './tipi'

type Sezioni = Record<string, Record<string, string>>

/** Toglie le sequenze di Qt da un valore: virgolette, \xHH, @@. */
export function valoreQt(grezzo: string): string {
  let v = grezzo.trim()
  if (v.startsWith('@@')) v = v.slice(1)
  return v.replace(/\\x([0-9a-f]+)|\\(.)|"/gi, (_, hex?: string, c?: string) =>
    hex ? (parseInt(hex, 16) <= 0x10ffff ? String.fromCodePoint(parseInt(hex, 16)) : '') : c ? ({ n: '\n', t: '\t', r: '\r' }[c] ?? c) : '')
}

export function leggiIni(testo: string): Sezioni {
  // senza prototipo: una chiave chiamata «__proto__» resta un dato qualunque
  const sezioni: Sezioni = Object.create(null)
  let ora: Record<string, string> = sezioni.General = Object.create(null)
  for (const riga of testo.split(/\r?\n/).map((r) => r.trim())) {
    if (!riga || /^[;#]/.test(riga)) continue
    const nome = riga.match(/^\[(.+)\]$/)?.[1]
    if (nome) { ora = sezioni[nome] ??= Object.create(null); continue }
    const uguale = riga.indexOf('=')
    if (uguale > 0) ora[riga.slice(0, uguale).trim()] = valoreQt(riga.slice(uguale + 1))
  }
  return sezioni
}

/** Prefisso della vecchia app → pasto ed elenco, nell'ordine in cui si servono. */
const PREFISSI: [prefisso: string, momento: Momento, elenco: Exclude<keyof typeof elenchi, '_nota'>][] = [
  ['ppc', 'pranzo', 'FullMeal'], ['p', 'pranzo', 'Primo'], ['pp', 'pranzo', 'Secondo'], ['ppp', 'pranzo', 'Contorni'], ['pnp', 'pranzo', 'Pane'],
  ['c', 'cena', 'FullMeal'], ['c_p', 'cena', 'Primo'], ['c_s', 'cena', 'Secondo'], ['cc', 'cena', 'Contorni'], ['pnc', 'cena', 'Pane'],
]

/** I menù della vecchia app come settimane di oggi (una ogni 7 giorni, dal lunedì) e quanti piatti non esistono più. */
export function menuVecchiaApp(testo: string): { menu: MenuSalvato[]; persi: number } {
  const sezioni = leggiIni(testo)
  const trovati: { nome: string; settimane: Pasto[][]; persi: number }[] = []
  // prima i salvataggi, poi il menù in lavorazione, che spesso è uguale a uno di loro
  for (const n of [1, 2, 3, 4, 5, 0]) {
    const s = sezioni[`cat_${n}`]
    const nome = (n ? sezioni.General[`name_menu_${n - 1}`] : s?.menu_name || 'Ultimo menù')?.trim()
    if (!s || !nome) continue
    const giorni = Math.min(15, Math.max(1, parseInt(s.n_days) || 1))
    const settimane: Pasto[][] = []
    let persi = 0
    for (let d = 1; d <= giorni; d++) {
      for (const momento of ['pranzo', 'cena'] as const) {
        const piatti = new Set<string>()
        for (const [prefisso, m, elenco] of PREFISSI) {
          const posto = m === momento ? parseInt(s[`${prefisso}${d}`]) || 0 : 0
          if (posto <= 0) continue
          const r = ricetta(elenchi[elenco][posto] ?? '')
          if (r) piatti.add(r.id)
          else persi++
        }
        if (!piatti.size) continue
        const tempo = [...piatti].some((id) => ricetta(id)!.minuti > VELOCE) ? 'calma' : 'veloce'
        ;(settimane[Math.floor((d - 1) / 7)] ??= []).push({ giorno: (d - 1) % 7, momento, tempo, piatti: [...piatti] })
      }
    }
    if (settimane.length && !trovati.some((t) => JSON.stringify(t.settimane) === JSON.stringify(settimane))) trovati.push({ nome, settimane, persi })
  }
  return {
    menu: trovati.flatMap(({ nome, settimane }, i) => settimane.flatMap((pasti, k) => // flatMap salta le settimane vuote
      [{ id: `menu-vecchia-app-${i + 1}-${k + 1}`, nome: `${nome.slice(0, 60)}${settimane.length > 1 ? `, settimana ${k + 1}` : ''} (vecchia app)`, quando: '', pasti }])),
    persi: trovati.reduce((t, x) => t + x.persi, 0),
  }
}
