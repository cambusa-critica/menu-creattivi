import { INGREDIENTI, tutteLeRicette } from './dati'
import { nonAdatto, type Regole } from './settimana'
import type { Ingrediente, Ricetta } from './tipi'

export interface Prodotto { nome: string; tipo: 'frutta' | 'verdura'; mesi: number[]; /** nomi in elenco, minuscoli */ ingredienti: string[] }

/** Varietà che nella pagina stanno in una riga sola, con lo stesso calendario. */
const INSIEME: Record<string, string> = { Pomodorini: 'Pomodori', 'Radicchio veronese': 'Radicchio', Coste: 'Bietole e coste', Bietole: 'Bietole e coste', Broccoletti: 'Cime di rapa' }
/** In elenco alcuni nomi sono al singolare, come si scrivono nelle ricette. */
export const PLURALI: Record<string, string> = { Arancia: 'Arance', Caco: 'Cachi', Mela: 'Mele', Melagrana: 'Melagrane', Melanzana: 'Melanzane', Melone: 'Meloni', Peperone: 'Peperoni', Pera: 'Pere', Prugne: 'Prugne e susine' }
/** Nelle ricette si usano tutto l'anno, ma una stagione ce l'hanno: qui si dice (calendario di Cambusa Critica). */
const SOLO_CALENDARIO: Prodotto[] = [
  { nome: 'Limoni', tipo: 'frutta', mesi: [1, 2, 3, 4, 10, 11, 12], ingredienti: [] },
  { nome: 'Noci', tipo: 'frutta', mesi: [10, 11, 12], ingredienti: [] },
  { nome: 'Barbabietole', tipo: 'verdura', mesi: [1, 2, 5, 6, 7, 8, 9, 10, 11, 12], ingredienti: [] },
  { nome: 'Sedano', tipo: 'verdura', mesi: [1, 2, 3, 4, 10, 11, 12], ingredienti: [] },
]
export const SEMPRE = 'aglio, carote, cipolle, insalata, patate, prezzemolo e ravanelli'

const tipo = (i: Ingrediente): Prodotto['tipo'] => (i.gruppo || i.nome === 'Pannocchie di mais' ? 'verdura' : 'frutta')

/** Frutta e verdura con una stagione, dagli stessi mesi che decidono quando proporre le ricette. */
export const PRODOTTI: Prodotto[] = (() => {
  const per = new Map<string, Prodotto>()
  for (const i of INGREDIENTI) {
    if (!i.mesi) continue
    const nome = INSIEME[i.nome] ?? PLURALI[i.nome] ?? i.nome
    const gia = per.get(nome)
    if (gia) gia.ingredienti.push(i.nome.toLowerCase())
    else per.set(nome, { nome, tipo: tipo(i), mesi: [...i.mesi].sort((a, b) => a - b), ingredienti: [i.nome.toLowerCase()] })
  }
  return [...per.values(), ...SOLO_CALENDARIO].sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
})()

export const diStagione = (tipo: Prodotto['tipo'], mese: number) => PRODOTTI.filter((p) => p.tipo === tipo && p.mesi.includes(mese))

/** Le ricette con quel prodotto che vanno bene in quel mese e per quella famiglia. */
export const ricetteCon = (p: Prodotto, x: Regole): Ricetta[] =>
  tutteLeRicette().filter((r) => r.categoria !== 'pane' && r.mesi.includes(x.mese) && !nonAdatto(r, x) && r.ingredienti.some((i) => p.ingredienti.includes(i.nome.toLowerCase())))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
