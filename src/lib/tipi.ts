export type Categoria = 'primo' | 'secondo' | 'contorno' | 'piatto_unico' | 'pane' | 'base' | 'dolce'
export type Fascia = '1-3' | '4-6' | '7-10' | '11-14' | '15-17' | 'adulto' | '60+'
export type Tempo = 'no' | 'veloce' | 'calma'
export type Momento = 'pranzo' | 'cena'

export interface Dose {
  nome: string
  dose: number
  unita: string
  /** si può togliere senza rovinare il piatto: per una famiglia vegetariana, se è carne o pesce, si toglie */
  facoltativo?: boolean
  /** aromi e lieviti: con tante persone ne serve meno che in proporzione */
  cresceMeno?: boolean
  /** ingrediente scritto dall'utente e assente dall'elenco: si sa solo questo (carnePesce null = non lo sa) */
  fuoriLista?: { reparto: string; carnePesce: boolean | null }
}

export interface Ricetta {
  id: string
  nome: string
  categoria: Categoria
  etichette: string[]
  /** preparazione e cottura; ammolli e lievitazioni sono in `prima` e non si contano */
  minuti: number
  mesi: number[]
  forno: boolean
  /** dosi per la persona di riferimento (una bambina di 10 anni), oppure totali se c'è `resa` */
  ingredienti: Dose[]
  testo: string
  /** salse, impasti e dolci: le dosi sono totali per questa quantità e non entrano nella settimana */
  resa?: string
  notaStagione?: string
  /** avvertenza da mostrare nella ricetta */
  nota?: string
  /** piatti quasi uguali: in una settimana se ne propone uno solo per gruppo */
  gruppi?: string[]
  /** età per cui il piatto è sconsigliato: se ce n'è una in famiglia non si propone */
  nonPer?: Fascia[]
  /** ricetta scritta dall'utente, che resta sul suo dispositivo */
  mia?: boolean
  /** solo a mano: non si propone quando si prepara la settimana */
  nonProporre?: boolean
  /** con gli ingredienti senza glutine non viene (o va rifatta con altre dosi): a chi cucina senza glutine non si propone */
  soloConGlutine?: boolean
  /** i nomi (come id) che la ricetta aveva prima: servono a chi l'ha in un menù salvato */
  vecchiId?: string[]
  /** cosa va fatto molto prima (ammollo, lievitazione) */
  prima?: string
  /** ricetta della vecchia app o nuova, non ancora provata: che cosa controllare */
  daRivedere?: string
}

export interface Ingrediente {
  nome: string
  reparto: string
  carnePesce: boolean
  allergeni: string[]
  /** contiene glutine, ma c'è una versione senza che si usa allo stesso modo: il suo nome in elenco */
  senzaGlutine?: string
  /** «a rischio» nell'ABC della dieta del celiaco (AIC): va bene solo con la scritta «senza glutine» */
  rischioGlutine?: boolean
  nonComprare: boolean
  /** gruppo alimentare, per ricavare le etichette delle ricette scritte dagli utenti */
  gruppo?: string
  /** legumi secchi: in cottura pesano circa 2,5 volte */
  secco?: boolean
  /** grammi di un pezzo */
  pesoUnita?: number
  /** le dosi sono senza baccello: quanto comprarne se è con il baccello (fave: parte edibile 26%, CREA) */
  baccello?: string
  /** mesi di stagione (assente = tutto l'anno) */
  mesi?: number[]
}

/** Una ricetta scritta dall'utente, com'è salvata: le dosi sono quelle che ha scritto, per `per` adulti (o per `resa`). */
export interface Personale {
  id: string
  nome: string
  categoria: Exclude<Categoria, 'pane'>
  minuti: number
  per: number
  /** solo salse, impasti e dolci: per quanto sono le dosi, in parole */
  resa: string
  ingredienti: Dose[]
  testo: string
  prima: string
  forno: boolean
  tuttoAnno: boolean
  proponi: boolean
}

export interface Famiglia {
  persone: Partial<Record<Fascia, number>>
  vegetariana: boolean
  /** manca nei dati salvati prima di questa opzione */
  senzaGlutine?: boolean
}

export interface Pasto {
  giorno: number
  momento: Momento
  tempo: Exclude<Tempo, 'no'>
  /** id delle ricette, nell'ordine in cui si servono */
  piatti: string[]
  /** true = non cambia quando si rifà la settimana */
  fisso?: boolean
}

/** La frutta di tutta la settimana: non è divisa tra i giorni, si mangia quella che c'è. */
export interface Frutta {
  /** al giorno, a testa; 0 = niente frutta nel menù */
  porzioni: number
  /** nomi dell'elenco degli ingredienti */
  scelte: string[]
  /** scelta dall'utente: ricreando il menù resta, se è di stagione */
  aMano?: boolean
}

/** Una settimana messa da parte in «I miei menù». */
export interface MenuSalvato {
  id: string
  nome: string
  /** giorno in cui è stato salvato, AAAA-MM-GG */
  quando: string
  pasti: Pasto[]
  /** manca nei menù salvati prima che ci fosse */
  frutta?: Frutta
}

export type Ritmo = Record<Momento, Tempo>[]
