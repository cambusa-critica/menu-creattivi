import { useState, type ReactNode } from 'react'
import { CATEGORIE, GIORNI, durata, problemiGlutine, ricetta, tempoRicetta, tutteLeRicette } from '../lib/dati'
import { disegno } from '../lib/disegno'
import { SCHEDE, trova } from '../lib/parole'
import { STRUTTURE, minutiPasto, nonAdatto, strutturaDi, type Regole, type Struttura } from '../lib/settimana'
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

/** Un piatto scelto a mano per il pasto: qui il tempo non conta, perché decide chi cucina. Cercando si trovano anche quelli che l'app non proporrebbe, con il perché. */
function ScegliPiatto({ pasto, regole, metti }: { pasto: Pasto; regole: Regole; metti: (id: string) => void }) {
  const [cerca, setCerca] = useState('')
  const lista = tutteLeRicette().filter((r) => !r.resa && !pasto.piatti.includes(r.id)).map((r) => ({ r, perche: nonAdatto(r, regole) })).filter(({ r, perche }) => (cerca.trim() ? trova(r, cerca) : !perche))
  const gruppi = SCHEDE.flatMap(([c, nome]) => { const qui = lista.filter(({ r }) => r.categoria === c); return qui.length ? [{ c, nome, qui }] : [] })
  return (
    <div className="scegli">
      <label className="cerca"><Icona nome="cerca" /><input type="search" placeholder="Piatto o ingrediente" aria-label="Cerca un piatto da mettere nel pasto" value={cerca} onChange={(e) => setCerca(e.target.value)} /></label>
      {!gruppi.length && <p>Nessun piatto trovato.</p>}
      {gruppi.map(({ c, nome, qui }) => (
        <section key={c}><h3>{nome}</h3>
          <ul className="piatti">{qui.sort((a, b) => a.r.nome.localeCompare(b.r.nome, 'it')).map(({ r, perche }) => <li key={r.id} className={r.mia ? 'mia' : undefined}><button onClick={() => metti(r.id)}><Quadratino nome={disegno(r)} /><span className="nome">{r.nome}{perche && <small>{perche}</small>}</span><small>{tempoRicetta(r)}</small></button></li>)}</ul>
        </section>
      ))}
    </div>
  )
}

/** Tutto quello che si può fare con un pasto, senza riempirne la settimana. */
export function SchedaPasto({ pasto, cerca, regole, apri, metti, fissa, struttura, contorno, togli, chiudi }: {
  pasto: Pasto; /** si apre già sulla ricerca */ cerca?: boolean; regole: Regole; apri: (id: string, p: Pasto) => void; metti: (id: string) => void; fissa: () => void
  struttura: (s: Struttura) => void; contorno: () => void; /** toglie il pasto senza toccare gli altri */ togli: () => void; chiudi: () => void
}) {
  const [cambia, setCambia] = useState(false)
  const [sceglie, setSceglie] = useState(!!cerca)
  const [allInizio] = useState(pasto.piatti.join())
  const ora = strutturaDi(pasto)
  const titolo = `${pasto.momento === 'cena' ? 'Cena' : 'Pranzo'} di ${GIORNI[pasto.giorno].toLowerCase()}`
  if (sceglie) return (
    <Foglio key="scegli" titolo="Scegli un piatto" sotto={`${titolo}. Prende il posto del piatto uguale per tipo.`} chiudi={() => setSceglie(false)}>
      <ScegliPiatto pasto={pasto} regole={regole} metti={(id) => { metti(id); setSceglie(false) }} />
    </Foglio>
  )
  return (
    <Foglio key="pasto" titolo={titolo} sotto={durata(minutiPasto(pasto))} chiudi={chiudi}>
      <Piatti pasto={pasto} apri={apri} senzaGlutine={!!regole.famiglia.senzaGlutine} sopra={(r) => <small>{CATEGORIE[r.categoria]}{r.mia && ', ricetta tua'}</small>} dopo={() => <Icona nome="avanti" lato={18} tratto={2} />} />
      {pasto.piatti.join() !== allInizio && <p className="stato salvato" role="status"><Icona nome="fatto" lato={16} tratto={2.6} />Pasto cambiato. La spesa è aggiornata.</p>}
      <ul className="comandi">
        <li><button className="voce" onClick={() => setSceglie(true)}><Icona nome="cerca" lato={22} /><span className="nome">Scegli un piatto<small>Da tutte le ricette, anche le più lunghe</small></span></button></li>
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
