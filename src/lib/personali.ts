import { CATEGORIE, INGREDIENTI, MESI, ingrediente } from './dati'
import { doseRiferimento } from './famiglia'
import { gruppiDa, mesiDa } from './gruppi'
import { leggiMenu } from './menu'
import { REPARTI } from './spesa'
import type { Categoria, Dose, MenuSalvato, Personale, Ricetta } from './tipi'

export const EMAIL = 'cambusecritiche.ricette@gmail.com'
export const UNITA: [string, string][] = [['gr', 'g'], ['ml', 'ml'], ['unità', 'pezzi'], ['spicchio', 'spicchi'], ['bustina', 'bustine'], ['qb', 'q.b.']]
export const CATEGORIE_MIE: Personale['categoria'][] = ['primo', 'secondo', 'piatto_unico', 'contorno', 'base', 'dolce']
/** Salse, impasti e dolci: dosi totali, fuori dalla settimana. */
export const aResa = (c: Categoria) => c === 'base' || c === 'dolce'

/** Il modulo: come Personale, ma con i numeri ancora come testo. */
export interface Bozza extends Omit<Personale, 'id' | 'minuti' | 'per' | 'ingredienti'> {
  id: string | null
  minuti: string
  per: string
  ingredienti: { nome: string; dose: string; unita: string; reparto: string; carnePesce: boolean | null
    /** scritto tra le aggiunte alla spesa, perché manca dall'elenco */
    aggiunta?: boolean }[]
}
export const RIGA_VUOTA: Bozza['ingredienti'][number] = { nome: '', dose: '', unita: 'gr', reparto: 'Secco', carnePesce: null }
export const BOZZA_VUOTA: Bozza = { id: null, nome: '', categoria: 'secondo', minuti: '', per: '4', resa: '', ingredienti: [RIGA_VUOTA], testo: '', prima: '', forno: false, tuttoAnno: false, proponi: true }

const chiaro = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").replace(/\s+/g, ' ')
const elenco = new Map(INGREDIENTI.map((i) => [chiaro(i.nome), i]))
/** L'ingrediente dell'elenco con questo nome, senza badare a maiuscole, accenti e spazi. */
export const inElenco = (nome: string) => elenco.get(chiaro(nome))
/** Fino a 3 ingredienti dell'elenco che cominciano in modo simile («zucchina» → Zucchine). */
export function simili(nome: string): string[] {
  const parole = chiaro(nome).split(' ').filter((p) => p.length >= 4).map((p) => p.slice(0, Math.max(4, p.length - 2)))
  const posto = (nome: string) => parole.findIndex((p) => chiaro(nome).split(' ').some((x) => x.startsWith(p)))
  return INGREDIENTI.filter((i) => !i.nonComprare && posto(i.nome) >= 0).sort((a, b) => posto(a.nome) - posto(b.nome)).slice(0, 3).map((i) => i.nome)
}
const numero = (s: string) => Number(s.trim().replace(',', '.') || NaN)

export function errori(b: Bozza): string[] {
  const e: string[] = []
  const righe = b.ingredienti.filter((i) => i.nome.trim())
  if (!b.nome.trim()) e.push('Scrivi il nome della ricetta.')
  if (!(numero(b.minuti) > 0)) e.push('Indica quanti minuti servono.')
  if (aResa(b.categoria) ? !b.resa.trim() : !(numero(b.per) >= 1)) e.push('Indica per quanto sono le dosi.')
  if (!righe.some((i) => inElenco(i.nome))) e.push('Aggiungi almeno un ingrediente dell’elenco.')
  for (const i of righe) if (!i.aggiunta && !inElenco(i.nome)) e.push(`«${i.nome.trim()}» non è nell’elenco: scegline uno simile o mettilo tra le aggiunte alla spesa.`)
  for (const i of righe) if (i.unita !== 'qb' && !(numero(i.dose) > 0)) e.push(`Manca la quantità di «${i.nome.trim()}» (oppure scegli q.b.).`)
  const visti = new Set<string>()
  for (const i of righe) { const k = chiaro(i.nome); if (visti.has(k)) e.push(`«${i.nome.trim()}» compare due volte.`); visti.add(k) }
  return e
}

export function daBozza(b: Bozza, nuovoId: () => string): Personale {
  return {
    id: b.id ?? nuovoId(), nome: b.nome.trim(), categoria: b.categoria, minuti: Math.round(numero(b.minuti)), per: aResa(b.categoria) ? 1 : numero(b.per), resa: aResa(b.categoria) ? b.resa.trim() : '',
    ingredienti: b.ingredienti.filter((i) => i.nome.trim()).map((i): Dose => {
      const noto = inElenco(i.nome)
      return { nome: noto?.nome.toLowerCase().replace(/ evo$/, ' EVO') ?? i.nome.trim(), dose: i.unita === 'qb' ? 0 : numero(i.dose), unita: i.unita, ...(!noto && { fuoriLista: { reparto: i.reparto, carnePesce: i.carnePesce } }) }
    }),
    testo: b.testo.trim(), prima: b.prima.trim(), forno: b.forno, tuttoAnno: b.tuttoAnno, proponi: b.proponi,
  }
}

export const inBozza = (p: Personale): Bozza => ({
  ...p, minuti: String(p.minuti), per: String(p.per).replace('.', ','),
  ingredienti: p.ingredienti.map((i) => ({ ...RIGA_VUOTA, nome: i.nome, dose: i.unita === 'qb' ? '' : String(i.dose).replace('.', ','), unita: i.unita, ...i.fuoriLista, ...(i.fuoriLista && { aggiunta: true }) })),
})

/** La ricetta come la usa il resto dell'app: dosi di riferimento, gruppi alimentari e stagione ricavati dagli ingredienti. */
export function inRicetta(p: Personale): Ricetta {
  const resa = aResa(p.categoria)
  const ingredienti = p.ingredienti.map((i) => ({ ...i, dose: resa ? i.dose : doseRiferimento(i.dose, i.unita, i.nome, p.per) }))
  return {
    id: p.id, nome: p.nome, categoria: p.categoria, minuti: p.minuti, forno: p.forno, testo: p.testo, ingredienti, mia: true,
    etichette: resa ? [] : gruppiDa(ingredienti),
    // ingredienti di stagioni che non si incontrano: nessun mese, quindi non si propone e nel voto è fuori stagione
    mesi: p.tuttoAnno || resa ? MESI.map((_, i) => i + 1) : mesiDa(ingredienti),
    ...(resa && { resa: p.resa }), ...(p.prima && { prima: p.prima }), ...(!p.proponi && { nonProporre: true }),
  }
}

// --- file

const testo = (x: unknown, max: number): x is string => typeof x === 'string' && x.length <= max
const positivo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x < 1e6

/** Controlla una ricetta che arriva da un file o dalla memoria; null se non è leggibile. */
export function leggi(x: unknown): Personale | null {
  const r = x as Personale
  if (!r || typeof r !== 'object' || !testo(r.id, 60) || !/^mia-[a-z0-9-]+$/.test(r.id) || !testo(r.nome, 120) || !r.nome.trim() || !CATEGORIE_MIE.includes(r.categoria)) return null
  if (!positivo(r.minuti) || !positivo(r.per) || r.per < 1 || !testo(r.testo, 20000) || !Array.isArray(r.ingredienti) || !r.ingredienti.length || r.ingredienti.length > 100) return null
  const ingredienti: Dose[] = []
  for (const i of r.ingredienti) {
    if (!i || !testo(i.nome, 120) || !i.nome.trim() || !positivo(i.dose) || !UNITA.some(([u]) => u === i.unita)) return null
    const f = i.fuoriLista
    ingredienti.push({
      nome: i.nome, dose: i.dose, unita: i.unita,
      ...(!ingrediente(i.nome) && { fuoriLista: { reparto: f && f.reparto in REPARTI ? f.reparto : 'Altro', carnePesce: typeof f?.carnePesce === 'boolean' ? f.carnePesce : null } }),
    })
  }
  return {
    id: r.id, nome: r.nome.trim(), categoria: r.categoria, minuti: r.minuti, per: r.per, resa: testo(r.resa, 120) ? r.resa : '', ingredienti, testo: r.testo,
    prima: testo(r.prima, 300) ? r.prima : '', forno: r.forno === true, tuttoAnno: r.tuttoAnno === true, proponi: r.proponi !== false,
  }
}

export const scriviFile = (ricette: Personale[], menu: MenuSalvato[] = []) => JSON.stringify({ app: 'menu-creattivi', versione: 1, ricette, ...(menu.length && { menu }) }, null, 1)

export function leggiFile(contenuto: string): { ricette: Personale[]; scartate: number; menu: MenuSalvato[]; menuScartati: number } | null {
  try {
    const f = JSON.parse(contenuto) as { app?: string; ricette?: unknown[]; menu?: unknown[] }
    if (f?.app !== 'menu-creattivi' || !Array.isArray(f.ricette)) return null
    const ricette = f.ricette.map(leggi).filter((r) => !!r)
    const tutti = Array.isArray(f.menu) ? f.menu : []
    const menu = tutti.map(leggiMenu).filter((m) => !!m)
    return { ricette, scartate: f.ricette.length - ricette.length, menu, menuScartati: tutti.length - menu.length }
  } catch { return null }
}

// --- invio al team

const numeroIt = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 2 })
const dosiPer = (p: Personale) => `Dosi per ${inRicetta(p).resa ?? `${numeroIt(p.per)} ${p.per === 1 ? 'adulto' : 'adulti'}`}:`
const rigaDose = (i: Personale['ingredienti'][number]) => `- ${i.nome}: ${i.unita === 'qb' ? 'q.b.' : `${numeroIt(i.dose)} ${UNITA.find(([u]) => u === i.unita)![1]}`}`
const tempo = (p: Personale) => `Tempo: ${p.minuti} minuti${p.forno ? ', serve il forno' : ''}`
const primaDi = (p: Personale) => (p.prima ? [`Da pensare prima: ${p.prima}`] : [])

/** Per il team: in fondo ci sono i dati da cui si ricostruisce la ricetta. */
export function testoProposta(p: Personale): string {
  return [
    `Ricetta: ${p.nome}`, `Categoria: ${CATEGORIE[p.categoria]}`, tempo(p), ...primaDi(p), '',
    dosiPer(p), ...p.ingredienti.map((i) => `${rigaDose(i)}${i.fuoriLista ? ' (aggiunta alla spesa, non in elenco)' : ''}`), '',
    'Come si fa:', p.testo, '', '--- dati per Menù CreAttivi (non modificare) ---', JSON.stringify(p),
  ].join('\n')
}
export const SITO = 'https://cambusa-critica.github.io/menu-creattivi/'
/** Per gli amici: solo la ricetta, da leggere in una chat. */
export const testoCondiviso = (p: Personale) => [p.nome, tempo(p), ...primaDi(p), '', dosiPer(p), ...p.ingredienti.map(rigaDose), ...(p.testo ? ['', 'Come si fa:', p.testo] : [])].join('\n')
const FIRMA = 'Scritta con Menù CreAttivi'
export const linkWhatsApp = (p: Personale) => `https://wa.me/?text=${encodeURIComponent(`${testoCondiviso(p)}\n\n${FIRMA}: ${SITO}`)}`
export const linkTelegram = (p: Personale) => `https://t.me/share/url?url=${encodeURIComponent(SITO)}&text=${encodeURIComponent(testoCondiviso(p))}`
export const daCondividere = (p: Personale) => ({ title: p.nome, text: `${testoCondiviso(p)}\n\n${FIRMA}: ${SITO}` })
export const mailProposta = (p: Personale) => `mailto:${EMAIL}?subject=${encodeURIComponent(`Ricetta per Menù CreAttivi: ${p.nome}`)}&body=${encodeURIComponent(testoProposta(p))}`
