import { GIORNI } from '../lib/dati'
import type { Momento, Ritmo, Tempo } from '../lib/tipi'
import { Titolo } from './Comuni'

const TEMPI: [Tempo, string][] = [['no', 'Niente'], ['veloce', 'Veloce'], ['calma', 'Con calma']]
const MOMENTI: Momento[] = ['pranzo', 'cena']

export function VistaRitmo({ ritmo, setRitmo, fatta }: { ritmo: Ritmo; setRitmo: (r: Ritmo) => void; /** il menù c'è già */ fatta: boolean }) {
  const imposta = (g: number, m: Momento, t: Tempo) => setRitmo(ritmo.map((x, i) => (i === g ? { ...x, [m]: t } : x)))
  return (
    <>
      <Titolo da="oggi" titolo="Quando cucini"><p>Scegli i pasti da preparare e quanto tempo hai.</p></Titolo>
      <div className="carta ritmo">
        <div className="riga" aria-hidden="true"><span /><small>Pranzo</small><small>Cena</small></div>
        {GIORNI.map((g, i) => (
          <div className="riga" key={g}>
            <strong>{g}</strong>
            {MOMENTI.map((m) => (
              <select key={m} className={`t-${ritmo[i][m]}`} aria-label={`${g}, ${m}`} value={ritmo[i][m]} onChange={(e) => imposta(i, m, e.target.value as Tempo)}>
                {TEMPI.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
              </select>
            ))}
          </div>
        ))}
      </div>
      <p className="nota"><strong>Veloce:</strong> ogni piatto pronto in 30 minuti al massimo. <strong>Con calma:</strong> anche arrosti, lasagne e pizze fatte in casa. Ammolli e lievitazioni non si contano: l’app te li ricorda prima.</p>
      {fatta && <p className="nota">Il menù di adesso non cambia da solo: per seguire questi tempi <a href="#settimana">ricrealo dalla settimana</a>.</p>}
    </>
  )
}
