import type { Disegno } from '../viste/Icona'
import type { Ricetta } from './tipi'

const PER_GRUPPO: [string, Disegno][] = [
  ['PESCE', 'pesce'], ['CARNEROSSA', 'carne'], ['CARNEBIANCA', 'carne'], ['AFFETTATO', 'carne'], ['UOVA', 'uova'],
  ['LEGUMI', 'legumi'], ['FORMAGGIO', 'formaggio'], ['PATATE', 'patate'], ['VERDURA', 'verdura'],
]
const CEREALI: [string, Disegno][] = [['PASTA', 'pasta'], ['RISO', 'riso'], ['CEREALI', 'riso']]

/** L'icona dice cosa c'è nel piatto: per primi e piatti unici il cereale, per i secondi la fonte di proteine. */
export function disegno(r: Ricetta): Disegno {
  const nome = r.nome.toLowerCase()
  if (/\bpizza\b|focaccia/.test(nome)) return 'pizza'
  if (r.categoria === 'pane') return 'pane'
  if (r.categoria === 'dolce') return 'dolce'
  if (r.categoria === 'base') return 'barattolo'
  if (r.categoria === 'contorno') return /carot/.test(nome) ? 'carota' : /patat/.test(nome) ? 'patate' : 'verdura'
  if (/^(zupp|minestr|vellutat|crema|passat)|brodo|\bdahl\b/.test(nome)) return 'zuppa'
  if (/^(pasta|lasagn|gnocc|ravioli)/.test(nome)) return 'pasta'
  if (/^cous cous/.test(nome)) return 'riso'
  if (/^tacos/.test(nome)) return 'piatto'
  const ordine = r.categoria === 'secondo' ? PER_GRUPPO : [...CEREALI, ...PER_GRUPPO]
  return ordine.find(([g]) => (r.etichette as string[]).includes(g))?.[1] ?? 'piatto'
}
