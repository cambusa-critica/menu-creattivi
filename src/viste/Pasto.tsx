import { useState, type ReactNode } from 'react'
import { CATEGORIE, GIORNI, durata, problemiGlutine, ricetta } from '../lib/dati'
import { disegno } from '../lib/disegno'
import { STRUTTURE, minutiPasto, strutturaDi, type Struttura } from '../lib/settimana'
import type { Pasto, Ricetta } from '../lib/tipi'
import { Foglio } from './Comuni'
import { Icona, Quadratino } from './Icona'

export const SegnoGlutine = ({ r }: { r: Ricetta }) => { const p = problemiGlutine(r); return p && <mark className="no">{p.contiene.length ? 'con glutine' : 'glutine da controllare'}</mark> }

/** I piatti di un pasto: si toccano per aprire la ricetta. */
export const Piatti = ({ pasto, apri, sopra, dopo, senzaGlutine }: { pasto: Pasto; apri: (id: string, p: Pasto) => void; sopra?: (r: Ricetta) => ReactNode; dopo?: (r: Ricetta) => ReactNode; senzaGlutine: boolean }) => (
  <ul className="piatti">
    {pasto.piatti.map((id) => {
      const r = ricetta(id)
      return r && <li key={id} className={r.mia ? 'mia' : undefined}><button onClick={() => apri(id, pasto)}><Quadratino nome={disegno(r)} /><span className="nome">{sopra?.(r)}{r.nome}{senzaGlutine && <SegnoGlutine r={r} />}</span>{dopo?.(r)}</button></li>
    })}
  </ul>
)

/** Tutto quello che si può fare con un pasto, senza riempirne la settimana. */
export function SchedaPasto({ pasto, senzaGlutine, apri, fissa, struttura, contorno, togli, chiudi }: {
  pasto: Pasto; senzaGlutine: boolean; apri: (id: string, p: Pasto) => void; fissa: () => void
  struttura: (s: Struttura) => void; contorno: () => void; /** toglie il pasto senza toccare gli altri */ togli: () => void; chiudi: () => void
}) {
  const [cambia, setCambia] = useState(false)
  const ora = strutturaDi(pasto)
  return (
    <Foglio titolo={`${pasto.momento === 'cena' ? 'Cena' : 'Pranzo'} di ${GIORNI[pasto.giorno].toLowerCase()}`} sotto={durata(minutiPasto(pasto))} chiudi={chiudi}>
      <Piatti pasto={pasto} apri={apri} senzaGlutine={senzaGlutine} sopra={(r) => <small>{CATEGORIE[r.categoria]}{r.mia && ', ricetta tua'}</small>} dopo={() => <Icona nome="avanti" lato={18} tratto={2} />} />
      <ul className="comandi">
        <li><button className="voce blocca" aria-pressed={!!pasto.fisso} onClick={fissa}><Icona nome="blocca" lato={22} /><span className="nome">{pasto.fisso ? 'Bloccato' : 'Blocca'}<small>{pasto.fisso ? 'Tocca per sbloccarlo' : 'Resta com’è quando ricrei il menù'}</small></span></button></li>
        <li><button className="voce cambia" aria-expanded={cambia} onClick={() => setCambia(!cambia)}><Icona nome="modifica" lato={22} /><span className="nome">Cambia struttura<small>{ora ? STRUTTURE[ora].nome : 'Primo, secondo o piatto unico'}</small></span></button>
          {cambia && (
            <div className="tipi">
              {(Object.keys(STRUTTURE) as Struttura[]).map((s) => <button key={s} aria-pressed={s === ora} onClick={() => { if (s !== ora) struttura(s); setCambia(false) }}>{STRUTTURE[s].nome}</button>)}
              {!pasto.piatti.some((id) => ricetta(id)?.categoria === 'contorno') && <button onClick={() => { contorno(); setCambia(false) }}>Aggiungi un contorno</button>}
              <p className="nota">L’app sceglie i piatti che mancano e blocca il pasto. Poi puoi cambiarli o toglierli aprendoli.</p>
            </div>
          )}</li>
        <li><button className="voce" onClick={togli}><Icona nome="togli" lato={22} /><span className="nome">Togli pasto</span></button></li>
      </ul>
    </Foglio>
  )
}
