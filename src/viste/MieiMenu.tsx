import { useRef, useState } from 'react'
import { GIORNI, MESI, ricetta } from '../lib/dati'
import { nomeProposto, richiama, uguali } from '../lib/menu'
import { leggiFile } from '../lib/personali'
import { scarica } from '../lib/scarica'
import { nonAdatti, type Regole } from '../lib/settimana'
import type { MenuSalvato, Pasto, Personale } from '../lib/tipi'
import { NonPerCeliaci } from './Glutine'
import { Icona } from './Icona'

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

/** Nella pagina Settimana: mette da parte il menù, o dice sotto che nome è già salvato. */
export function SalvaMenu({ settimana, menu, attuale, mese, salva, aggiorna }: {
  settimana: Pasto[]; menu: MenuSalvato[]; attuale?: MenuSalvato; mese: number; salva: (nome: string) => void; aggiorna: () => void
}) {
  const [scrive, setScrive] = useState(false)
  if (scrive) return <Nome iniziale={nomeProposto(mese, menu)} annulla={() => setScrive(false)} conferma={(n) => { salva(n); setScrive(false) }} />
  if (!attuale) return <div className="azioni"><button className="secondario" onClick={() => setScrive(true)}><Icona nome="menu" />Salva questo menù</button></div>
  if (uguali(settimana, richiama(attuale).pasti)) return <p className="salvata" role="status">Salvato in <a href="#menu">I miei menù</a> come «{attuale.nome}».</p>
  return (
    <div className="azioni"><span>Hai cambiato «{attuale.nome}».</span>
      <button className="secondario" onClick={aggiorna}>Aggiorna quello salvato</button>
      <button className="secondario" onClick={() => setScrive(true)}>Salva come nuovo</button>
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

export function VistaMenu({ menu, attuale, settimana, regole, personali, usa, rinomina, cancella, carica }: {
  menu: MenuSalvato[]; attuale?: MenuSalvato; settimana: Pasto[]; regole: Regole; personali: Personale[]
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
      <div className="titolo"><h1>I miei menù</h1><p>{menu.length ? 'Le settimane che hai messo da parte. Quando ne usi una, dosi e spesa si adattano a chi mangia adesso.' : 'Qui trovi le settimane che metti da parte per rifarle in futuro.'}</p></div>
      {regole.famiglia.senzaGlutine && <NonPerCeliaci />}
      {!menu.length && <p>Non ne hai ancora salvata nessuna. {settimana.length ? <>Vai alla <a href="#settimana">settimana</a> e premi «Salva questo menù».</> : <>Prima <a href="#settimana">crea il menù della settimana</a>.</>}</p>}
      {menu.length > 0 && (
        <ul className="salvati">
          {menu.map((m) => {
            const { pasti, mancanti } = richiama(m)
            const inUso = attuale?.id === m.id && uguali(settimana, pasti)
            const no = nonAdatti(pasti, regole).length
            return (
              <li key={m.id}>
                {scrive === m.id
                  ? <Nome iniziale={m.nome} annulla={() => setScrive('')} conferma={(n) => { rinomina(m, n); setScrive('') }} />
                  : <h2>{m.nome}{inUso && <mark>in uso</mark>}</h2>}
                <p className="dati">{nPasti(pasti.length)}{m.quando && `, salvato il ${data(m.quando)}`}</p>
                {(no > 0 || mancanti.length > 0) && <p className="nota">{no > 0 && `A ${MESI[regole.mese - 1]}, per la tua famiglia, ${no === 1 ? 'un piatto non va bene: dalla settimana puoi sostituire solo quello.' : `${no} piatti non vanno bene: dalla settimana puoi sostituire solo quelli.`}`}{mancanti.length > 0 && ` Non ci sono più: ${mancanti.join(', ')}.`}</p>}
                <details><summary>Vedi i piatti</summary>
                  <ul>{pasti.map((p) => <li key={`${p.giorno}${p.momento}`}><strong>{GIORNI[p.giorno]}, {p.momento}:</strong> {p.piatti.map((id) => ricetta(id)!.nome).join(', ')}</li>)}</ul>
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
        <p>{menu.length ? 'I menù sono salvati solo su questo dispositivo. Per averli anche su un altro, o per non perderli se cancelli i dati del browser, salvali in un file e caricalo dove ti serve. Nel file ci sono anche le ricette tue che usano.' : 'Se hai salvato i tuoi menù in un file da un altro dispositivo, puoi caricarlo qui.'}</p>
        <div className="azioni">
          {menu.length > 0 && <button className="secondario" onClick={() => scarica(personali.filter((p) => usate.has(p.id)), 'menu-salvati-menu-creattivi', menu)}>Salva tutti in un file</button>}
          <button className="secondario" onClick={() => file.current?.click()}>Carica da un file</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void leggi(e.target.files?.[0]); e.target.value = '' }} />
          <span role="status">{esito}</span>
        </div>
      </section>
    </>
  )
}
