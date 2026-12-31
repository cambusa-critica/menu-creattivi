import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MESI } from '../lib/dati'
import { chiMangia, maiuscola, quandoCucini } from '../lib/parole'
import type { Famiglia, Ritmo } from '../lib/tipi'
import { Icona, type Disegno } from './Icona'

let passi = 0
addEventListener('hashchange', () => { passi++ })

/** In cima a ogni pagina. `da` è la pagina a cui torna la freccia, se si è arrivati direttamente qui. */
export function Titolo({ da, titolo, azione, children }: { da?: string; titolo: ReactNode; azione?: ReactNode; children?: ReactNode }) {
  return (
    <div className="titolo">
      <div className="titolo-riga">
        {da && <a className="tondo" href={`#${da}`} aria-label="Indietro" onClick={(e) => { if (passi) { e.preventDefault(); history.back() } }}><Icona nome="indietro" tratto={2.2} /></a>}
        <h1>{titolo}</h1>
        {azione}
      </div>
      {children}
    </div>
  )
}

/** Riga di un elenco che porta a un'altra pagina. */
export const Voce = ({ a, icona, titolo, children }: { a: string; icona: Disegno; titolo: ReactNode; children?: ReactNode }) => (
  <li><a className="voce" href={`#${a}`}><Icona nome={icona} lato={22} /><span className="nome">{titolo}</span>{children}<Icona nome="avanti" lato={18} tratto={2} /></a></li>
)

export interface DatiScelte { famiglia: Famiglia; ritmo: Ritmo; mese: number; setMese: (m: number) => void }

/** Le tre cose da cui nasce il menù. */
export const Scelte = ({ famiglia, ritmo, mese, setMese }: DatiScelte) => (
  <ul className="carta scelte">
    <Voce a="famiglia" icona="famiglia" titolo={<><small>Chi mangia</small>{chiMangia(famiglia)}{(famiglia.vegetariana || famiglia.senzaGlutine) && <small>{[famiglia.vegetariana && 'cucina vegetariana', famiglia.senzaGlutine && 'filtro glutine'].filter(Boolean).join(', ')}</small>}</>} />
    <Voce a="ritmo" icona="tempo" titolo={<><small>Quando cucini</small>{quandoCucini(ritmo)}</>} />
    <li><label className="voce"><Icona nome="verdura" lato={22} /><span className="nome"><small>Di stagione</small>
      <select aria-label="Mese" value={mese} onChange={(e) => setMese(Number(e.target.value))}>{MESI.map((m, i) => <option key={m} value={i + 1}>{maiuscola(m)}</option>)}</select></span><Icona nome="avanti" lato={18} tratto={2} /></label></li>
  </ul>
)

/** Pannello che sul telefono sale dal basso. */
export function Foglio({ titolo, sotto, chiudi, children }: { titolo: string; sotto?: string; chiudi: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal() }, [])
  return (
    <dialog ref={ref} className="foglio" aria-labelledby="titolo-foglio" onClose={(e) => { if (e.target === ref.current) chiudi() }} onClick={(e) => { if (e.target === ref.current) chiudi() }}>
      <div className="dentro">
        <div className="titolo-riga"><div><h2 id="titolo-foglio">{titolo}</h2>{sotto && <p className="nota">{sotto}</p>}</div><button className="tondo" aria-label="Chiudi" onClick={chiudi}><Icona nome="togli" tratto={2.2} /></button></div>
        {children}
      </div>
    </dialog>
  )
}

/** «⋯» in alto a destra: impostazioni del menù e valori nutrizionali. */
export function Altro(scelte: DatiScelte) {
  const [aperto, setAperto] = useState(false)
  return (
    <>
      <button className="tondo" aria-label="Altro sul menù" onClick={() => setAperto(true)}><Icona nome="altro" lato={24} tratto={3.6} /></button>
      {aperto && (
        <Foglio titolo="Impostazioni del menù" chiudi={() => setAperto(false)}>
          <Scelte {...scelte} />
          <p className="nota">Dosi e spesa si aggiornano da sole. Per avere piatti nuovi, ricrea il menù.</p>
          <ul className="carta"><Voce a="valori" icona="piatto" titolo="Valori nutrizionali della settimana" /></ul>
        </Foglio>
      )}
    </>
  )
}
