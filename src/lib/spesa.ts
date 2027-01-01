import { ingrediente, ingredientiPer, ricetta, rischioGlutine } from './dati'
import { doseFamiglia, scriviDose } from './famiglia'
import { dosiFrutta, giorniDelMenu } from './frutta'
import { PLURALI } from './stagione'
import type { Famiglia, Frutta, Pasto } from './tipi'

export interface Voce { chiave: string; nome: string; quanto: string; reparto: string; per: string[]
  /** per chi cucina senza glutine: va comprato solo con la scritta sulla confezione */
  scritta?: boolean
  /** la quantità è senza baccello: quanto comprarne se è con il baccello */
  baccello?: string }

export const REPARTI: Record<string, string> = {
  Fresco: 'Frutta e verdura', 'Carne-Pesce': 'Carne e pesce', Frigo: 'Banco frigo', Pane: 'Pane',
  Secco: 'Pasta, riso e dispensa', Conserve: 'Scatolame e conserve', Condimenti: 'Condimenti e aromi', Altro: 'Altro',
}
export const ORDINE = Object.values(REPARTI)

/** Somma tutta la settimana e arrotonda solo alla fine: con poche persone arrotondare a ogni pasto gonfierebbe la spesa. */
export function listaSpesa(settimana: Pasto[], f: Famiglia, frutta: Frutta | null = null): Voce[] {
  const somme = new Map<string, { nome: string; unita: string; dose: number; reparto: string; per: Set<string> }>()
  for (const id of settimana.flatMap((p) => p.piatti)) {
    const r = ricetta(id)
    for (const i of r ? ingredientiPer(r, f) : []) {
      const noto = ingrediente(i.nome)
      const info = noto ?? (i.fuoriLista && { nome: i.nome, reparto: i.fuoriLista.reparto, nonComprare: false })
      if (info?.nonComprare) continue
      const k = `${i.nome.toLowerCase()}|${i.unita}`
      const v = somme.get(k) ?? { nome: info?.nome ?? i.nome, unita: i.unita, dose: 0, reparto: REPARTI[info?.reparto ?? 'Altro'] ?? 'Altro', per: new Set() }
      v.dose += doseFamiglia(i.dose, i.unita, i.nome, f, i.cresceMeno)
      v.per.add(r!.nome)
      somme.set(k, v)
    }
  }
  // la frutta da tavola si somma a quella dei piatti, in una riga sola
  for (const i of dosiFrutta(frutta, giorniDelMenu(settimana))) {
    const v = { nome: PLURALI[i.nome] ?? i.nome, unita: i.unita, dose: doseFamiglia(i.dose, i.unita, i.nome, f), reparto: REPARTI.Fresco, per: new Set(['Frutta della settimana']) }
    for (const unita of ['gr', 'unità']) {
      const k = `${i.nome.toLowerCase()}|${unita}`
      const nei = somme.get(k)
      const peso = unita === 'gr' ? 1 : ingrediente(i.nome)?.pesoUnita
      if (!nei || !peso) continue
      v.dose += nei.dose * peso
      nei.per.forEach((n) => v.per.add(n))
      somme.delete(k)
    }
    somme.set(`${i.nome.toLowerCase()}|frutta`, { ...v, dose: Math.ceil(v.dose / 100 - 1e-9) * 100 })
  }
  // un «q.b.» non serve se lo stesso ingrediente è già in lista con la quantità
  for (const [k, v] of somme) {
    if (v.unita !== 'qb') continue
    const altra = [...somme].find(([k2]) => k2 !== k && k2.startsWith(`${k.split('|')[0]}|`))
    if (altra) { v.per.forEach((n) => altra[1].per.add(n)); somme.delete(k) }
  }
  return [...somme].map(([k, v]) => {
    // aromi, sale ed erbe fresche in quantità minime: in casa si comprano o si hanno già, non si pesano
    const poco = v.unita !== 'spicchio' && v.unita !== 'unità' && v.dose < (v.reparto === REPARTI.Condimenti ? 15 : v.reparto === REPARTI.Fresco ? 6 : 0)
    const quanto = poco ? 'q.b.' : scriviDose(v.dose, v.unita)
    // la quantità è nella chiave: se cambia il menù e ne serve di più, la voce torna da comprare
    // attivando «senza glutine» quello che era già spuntato va ricontrollato: cambia la chiave
    const scritta = !!f.senzaGlutine && rischioGlutine(v.nome)
    return { chiave: `${k}|${quanto}${scritta ? '|sg' : ''}`, nome: v.nome, quanto, reparto: v.reparto, per: [...v.per], ...(scritta && { scritta }), ...(ingrediente(v.nome)?.baccello && { baccello: ingrediente(v.nome)!.baccello }) }
  }).sort((a, b) => ORDINE.indexOf(a.reparto) - ORDINE.indexOf(b.reparto) || a.nome.localeCompare(b.nome, 'it'))
}

/** `filtro`: è attivo il filtro glutine, e chi riceve la lista deve sapere che non è pensata per un celiaco. */
export const testoSpesa = (voci: Voce[], filtro = false) =>
  ORDINE.filter((r) => voci.some((v) => v.reparto === r))
    .map((r) => `${r.toUpperCase()}\n${voci.filter((v) => v.reparto === r).map((v) => `- ${v.nome}${v.scritta ? ' (con la scritta «senza glutine»)' : ''}${v.baccello ? ` (peso senza baccello; con il baccello ${v.baccello})` : ''}: ${v.quanto}`).join('\n')}`)
    .join('\n\n') + (filtro ? '\n\nAttenzione: lista non pensata per celiaci. L’app fa solo un filtro sugli ingredienti: controlla ogni etichetta.' : '')
