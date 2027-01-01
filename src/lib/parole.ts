import { GIORNI } from './dati'
import type { Categoria, Famiglia, Fascia, Ricetta, Ritmo } from './tipi'

/** in che ordine e con che nome si sfogliano le categorie */
export const SCHEDE: [Categoria, string][] = [['primo', 'Primi'], ['secondo', 'Secondi'], ['contorno', 'Contorni'], ['piatto_unico', 'Piatti unici'], ['base', 'Salse e impasti'], ['dolce', 'Dolci']]

const senzaAccenti = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** Tutte le parole cercate sono nel nome o tra gli ingredienti. */
export const trova = (r: Ricetta, cerca: string) => { const testo = senzaAccenti(`${r.nome} ${r.ingredienti.map((i) => i.nome).join(' ')}`); return senzaAccenti(cerca).split(/\s+/).every((p) => testo.includes(p)) }

export const elenco = (voci: string[]) => (voci.length < 2 ? voci.join('') : `${voci.slice(0, -1).join(', ')} e ${voci.at(-1)}`)
export const maiuscola = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** «2 adulti e 1 bambino» */
export function chiMangia(f: Famiglia): string {
  const n = (...fasce: Fascia[]) => fasce.reduce((t, x) => t + (f.persone[x] ?? 0), 0)
  const voce = (quanti: number, uno: string, tanti: string) => (quanti ? [`${quanti} ${quanti === 1 ? uno : tanti}`] : [])
  return elenco([
    ...voce(n('adulto', '60+'), 'adulto', 'adulti'),
    ...voce(n('15-17', '11-14'), 'ragazzo', 'ragazzi'),
    ...voce(n('7-10', '4-6', '1-3'), 'bambino', 'bambini'),
  ]) || 'Nessuno, per ora'
}

/** «Ogni sera e la domenica a pranzo» */
export function quandoCucini(ritmo: Ritmo): string {
  const giorni = (m: 'pranzo' | 'cena') => GIORNI.flatMap((g, i) => (ritmo[i]?.[m] && ritmo[i][m] !== 'no' ? [`${i === 6 ? 'la' : 'il'} ${g.toLowerCase()}`] : []))
  const [pranzi, cene] = [giorni('pranzo'), giorni('cena')]
  if (pranzi.length === 7 && cene.length === 7) return 'Ogni giorno, pranzo e cena'
  const dire = (quali: string[], tutti: string, uno: string, tanti: string) =>
    !quali.length ? [] : quali.length === 7 ? [tutti] : quali.length <= 2 ? [`${elenco(quali)} ${uno}`] : [`${quali.length} ${tanti}`]
  const parti = [...dire(cene, 'ogni sera', 'a cena', 'cene'), ...dire(pranzi, 'ogni giorno a pranzo', 'a pranzo', 'pranzi')]
  return maiuscola(parti.join(parti.some((p) => p.includes(' e ')) ? ', ' : ' e ')) || 'Nessun pasto scelto'
}

/** Che cosa migliorare, dai criteri del voto: «Meglio con più pesce e meno formaggio.» */
export function consiglio(criteri: { nome: string; problema?: 'poco' | 'troppo' }[]): string {
  const voci = (p: 'poco' | 'troppo') => criteri.filter((c) => c.problema === p).map((c) => `${p === 'poco' ? 'più' : 'meno'} ${c.nome.toLowerCase()}`)
  const tutte = [...voci('poco'), ...voci('troppo')]
  return tutte.length ? `Meglio con ${elenco(tutte)}.` : 'Ben equilibrata.'
}
