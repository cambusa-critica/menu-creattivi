import { useRef, useState, type ReactNode } from 'react'
import { GIORNI, MESI, ricetta } from '../lib/dati'
import { conFrutta } from '../lib/frutta'
import { comeSalvato, nomeProposto, richiama } from '../lib/menu'
import { leggiFile } from '../lib/personali'
import { APP } from '../lib/nativa'
import { scarica } from '../lib/scarica'
import { nonAdatti, type Regole } from '../lib/settimana'
import type { Frutta, MenuSalvato, Pasto, Personale } from '../lib/tipi'
import { NonPerCeliaci } from './Glutine'
import { Titolo } from './Comuni'
import { scriviFrutta } from './Frutta'
import { Icona } from './Icona'
import { aMese } from './Stagione'

const nPasti = (n: number) => `${n} ${n === 1 ? 'pasto' : 'pasti'}`
const data = (g: string) => { const [a, m, d] = g.split('-').map(Number); return `${d} ${MESI[m - 1]} ${a}` }

function Nome({ iniziale, conferma, annulla }: { iniziale: string; conferma: (nome: string) => void; annulla: () => void }) {
  const [nome, setNome] = useState(iniziale)
  return (
    <form className="nome-menu" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) conferma(nome.trim()) }}>
      <label>Nome del menù<input type="text" autoFocus maxLength={60} value={nome} onFocus={(e) => e.target.select()} onChange={(e) => setNome(e.target.value)} /></label>
      <button className="principale" disabled={!nome.trim()}>Salva</button>
      <button type="button" className="secondario" onClick={annulla}>Annulla</button>
    </form>
  )
}

export interface Salvataggio { menu: MenuSalvato[]; attuale?: MenuSalvato; salva: (nome: string) => void; aggiorna: () => void }

/** Sotto il titolo della settimana: se è tra i menù salvati e, se è cambiata, come aggiornare quello salvato. */
export function StatoMenu({ settimana, frutta, mese, menu, attuale, salva, aggiorna }: Salvataggio & { settimana: Pasto[]; frutta: Frutta | null; mese: number }) {
  const [scrive, setScrive] = useState(false)
  if (!attuale) return <p className="stato" role="status">Non ancora salvato in «I miei menù».</p>
  if (comeSalvato(attuale, settimana, frutta)) return <p className="stato salvato" role="status"><Icona nome="fatto" lato={16} tratto={2.6} />Salvato in «I miei menù»</p>
  return (
    <div className="avviso modificato">
      <p role="status"><strong>Modifiche non salvate.</strong> La settimana e la spesa sono già aggiornate, ma in «I miei menù» c’è ancora la versione di prima.</p>
      {scrive ? <Nome iniziale={nomeProposto(mese, menu)} annulla={() => setScrive(false)} conferma={(n) => { salva(n); setScrive(false) }} /> : (
        <div className="azioni due">
          <button className="principale" onClick={aggiorna}>Salva modifiche</button>
          <button className="secondario" onClick={() => setScrive(true)}>Salva come nuovo</button>
        </div>
      )}
    </div>
  )
}

/** Sotto la settimana: che cosa si può fare con l'intero menù. */
export function AzioniSettimana({ mese, vuoti, impedito, ricrea, menu, attuale, salva }: Salvataggio & {
  mese: number; vuoti: boolean; /** perché adesso non si può ricreare */ impedito?: ReactNode; ricrea: () => void
}) {
  const [scrive, setScrive] = useState(false)
  return (
    <div className="azioni-settimana">
      <div className="azioni due">
        <button className="secondario" disabled={!!impedito} onClick={ricrea}><Icona nome="ricrea" />Ricrea il menù</button>
        {!attuale && <button className="secondario" aria-expanded={scrive} onClick={() => setScrive(!scrive)}><Icona nome="menu" />Salva menù</button>}
      </div>
      {scrive && <Nome iniziale={nomeProposto(mese, menu)} annulla={() => setScrive(false)} conferma={(n) => { salva(n); setScrive(false) }} />}
      <p className="nota">{impedito ?? <>«Ricrea il menù» cambia tutti i pasti tranne quelli bloccati{vuoti && ', e riempie quelli vuoti'}.</>}{!attuale && ' «Salva menù» lo mette in «I miei menù», per rifarlo in futuro.'}</p>
    </div>
  )
}

/** Dopo aver richiamato un menù: che cosa oggi non va bene, e il modo di cambiare solo quello. */
export function DaSostituire({ settimana, mancanti, regole, sostituisci, lascia }: {
  settimana: Pasto[]; mancanti: string[]; regole: Regole; sostituisci: () => void; lascia: () => void
}) {
  const piatti = nonAdatti(settimana, regole)
  return (
    <div className="avviso da-sostituire" role="alert">
      {piatti.length > 0 && <><p><strong>{piatti.length === 1 ? 'Un piatto di questo menù oggi non va bene' : 'Alcuni piatti di questo menù oggi non vanno bene'}</strong> per il mese scelto ({MESI[regole.mese - 1]}) o per la tua famiglia:</p>
        <ul>{piatti.map(({ r, perche }) => <li key={r.id}>{r.nome}: {perche}</li>)}</ul></>}
      {mancanti.length > 0 && <p><strong>Non ci sono più, quindi mancano dal menù:</strong> {mancanti.join(', ')}.</p>}
      <div className="azioni">
        {piatti.length > 0 && <button className="principale" onClick={sostituisci}>{piatti.length === 1 ? 'Sostituisci solo questo' : 'Sostituisci solo questi'}</button>}
        <button className="secondario" onClick={lascia}>{piatti.length ? 'Lascia così' : 'Va bene'}</button>
      </div>
    </div>
  )
}

export function VistaMenu({ menu, attuale, settimana, frutta, regole, personali, usa, rinomina, cancella, carica }: {
  menu: MenuSalvato[]; attuale?: MenuSalvato; settimana: Pasto[]; frutta: Frutta | null; regole: Regole; personali: Personale[]
  usa: (m: MenuSalvato) => void; rinomina: (m: MenuSalvato, nome: string) => void; cancella: (m: MenuSalvato) => void; carica: (m: MenuSalvato[], r: Personale[]) => string
}) {
  const [scrive, setScrive] = useState('')
  const [esito, setEsito] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const leggi = async (f?: File) => {
    if (!f) return
    const letto = f.size < 5e6 ? leggiFile(await f.text()) : null
    if (!letto || (!letto.menu.length && !letto.menuScartati)) return setEsito(letto?.ricette.length ? 'In questo file ci sono solo ricette: caricalo dalla pagina Ricette.' : 'Questo file non contiene menù di Menù CreAttivi.')
    const scartati = [letto.menuScartati && `Menù non leggibili: ${letto.menuScartati}.`, letto.scartate && `Ricette non leggibili: ${letto.scartate}.`].filter(Boolean).join(' ')
    setEsito(`${letto.menu.length ? carica(letto.menu, letto.ricette) : ''} ${scartati}`.trim())
  }
  // nel file vanno anche le ricette dell'utente usate nei menù, altrimenti altrove mancherebbero
  const usate = new Set(menu.flatMap((m) => m.pasti.flatMap((p) => p.piatti)))
  return (
    <>
      <Titolo titolo="I miei menù"><p>{menu.length ? 'Le settimane che hai messo da parte. Quando ne usi una, dosi e spesa si adattano a chi mangia adesso.' : 'Qui trovi le settimane che metti da parte per rifarle in futuro.'}</p></Titolo>
      {regole.famiglia.senzaGlutine && <NonPerCeliaci />}
      {!menu.length && <p>Non ne hai ancora salvata nessuna. {settimana.length ? <>Vai alla <a href="#settimana">settimana</a> e premi «Salva menù».</> : <>Prima <a href="#oggi">crea il menù della settimana</a>.</>}</p>}
      {menu.length > 0 && (
        <ul className="salvati">
          {menu.map((m) => {
            const { pasti, mancanti } = richiama(m)
            const inUso = attuale?.id === m.id && comeSalvato(m, settimana, frutta)
            const no = nonAdatti(pasti, regole).length
            return (
              <li key={m.id}>
                {scrive === m.id
                  ? <Nome iniziale={m.nome} annulla={() => setScrive('')} conferma={(n) => { rinomina(m, n); setScrive('') }} />
                  : <h2>{m.nome}{inUso && <mark>in uso</mark>}</h2>}
                <p className="dati">{nPasti(pasti.length)}{m.quando && `, salvato il ${data(m.quando)}`}</p>
                {(no > 0 || mancanti.length > 0) && <p className="nota">{no > 0 && `${aMese(regole.mese).replace(/^a/, 'A')}, per la tua famiglia, ${no === 1 ? 'un piatto non va bene: dalla settimana puoi sostituire solo quello.' : `${no} piatti non vanno bene: dalla settimana puoi sostituire solo quelli.`}`}{mancanti.length > 0 && ` Non ci sono più: ${mancanti.join(', ')}.`}</p>}
                <details><summary>Vedi i piatti</summary>
                  <ul>{pasti.map((p) => <li key={`${p.giorno}${p.momento}`}><strong>{GIORNI[p.giorno]}, {p.momento}:</strong> {p.piatti.map((id) => ricetta(id)!.nome).join(', ')}</li>)}
                    {m.frutta && conFrutta(m.frutta) && <li><strong>Frutta:</strong> {scriviFrutta(m.frutta).toLowerCase()}</li>}</ul>
                </details>
                <div className="azioni">
                  {inUso ? <button className="secondario" onClick={() => usa(m)}>Vai alla settimana</button> : <button className="principale" disabled={!pasti.length} onClick={() => usa(m)}>Usa questo menù</button>}
                  <button className="secondario" onClick={() => setScrive(m.id)}><Icona nome="modifica" />Rinomina</button>
                  <button className="testo" onClick={() => { if (confirm(`Cancellare «${m.nome}»? Non si può annullare.`)) cancella(m) }}>Cancella</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <section className="ricettario mie">
        <h2>Conserva o sposta i tuoi menù</h2>
        <p>{menu.length ? `I menù sono salvati solo su questo dispositivo. Per averli anche su un altro, o per non perderli se ${APP ? 'cambi telefono o disinstalli l’app' : 'cancelli i dati del browser'}, salvali in un file e caricalo dove ti serve. Nel file ci sono anche le ricette tue che usano.` : 'Se hai salvato i tuoi menù in un file da un altro dispositivo, puoi caricarlo qui.'}</p>
        <div className="azioni">
          {menu.length > 0 && <button className="secondario" onClick={() => scarica(personali.filter((p) => usate.has(p.id)), 'menu-salvati-menu-creattivi', menu)}>Salva tutti in un file</button>}
          <button className="secondario" onClick={() => file.current?.click()}>Carica da un file</button>
          <input ref={file} type="file" accept=".json,application/json,application/octet-stream,text/plain" hidden onChange={(e) => { void leggi(e.target.files?.[0]); e.target.value = '' }} />
          <span role="status">{esito}</span>
        </div>
      </section>
    </>
  )
}
