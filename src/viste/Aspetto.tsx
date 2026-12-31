import { useState } from 'react'
import { leggiTema, scegliTema, type Tema } from '../lib/tema'

const SCELTE: [Tema, string][] = [['auto', 'Automatico'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']]

/** Scelta dell'aspetto chiaro o scuro. */
export function Aspetto() {
  const [tema, setTema] = useState(leggiTema)
  return (
    <section className="aspetto">
      <h2 id="aspetto">Aspetto dell’app</h2>
      <div className="tipi" role="group" aria-labelledby="aspetto">
        {SCELTE.map(([t, nome]) => <button key={t} aria-pressed={tema === t} onClick={() => { scegliTema(t); setTema(t) }}>{nome}</button>)}
      </div>
      <p className="nota">«Automatico» segue il telefono o il computer.</p>
    </section>
  )
}
