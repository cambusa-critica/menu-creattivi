import { GIORNI } from '../lib/dati'
import { maiuscola } from '../lib/parole'
import { Titolo } from './Comuni'
import { scriviGrammi, scriviKcal, somma, valoriRicetta, valoriSettimana, type Valori } from '../lib/nutrienti'
import { valoriFrutta } from '../lib/frutta'
import type { Famiglia, Frutta, Pasto, Ricetta } from '../lib/tipi'

const Tabella = ({ v }: { v: Valori }) => (
  <dl>
    <div><dt>Energia</dt><dd>{scriviKcal(v.kcal)}</dd></div>
    <div><dt>Carboidrati</dt><dd>{scriviGrammi(v.carboidrati)}</dd></div>
    <div><dt>Grassi</dt><dd>{scriviGrammi(v.grassi)}</dd></div>
    <div><dt>Proteine</dt><dd>{scriviGrammi(v.proteine)}</dd></div>
  </dl>
)
const NonContati = ({ v }: { v: Valori }) => v.mancano.length > 0 && <p className="avviso"><strong>Non contati:</strong> {v.mancano.join(', ')}. L’app non ne conosce i valori o il peso: il totale vero è più alto.</p>
const Fonti = ({ v }: { v: Valori }) => <p className="nota">Stima dagli ingredienti a crudo, con i valori medi delle tabelle CREA e USDA.{v.qb && ` Gli ingredienti «q.b.» non sono contati${v.qbGrassi ? ', nemmeno l’olio' : ''}.`} È un’informazione, non un consiglio dietetico.</p>

/** Stima di energia e nutrienti di una ricetta: chiusa finché non la si cerca, perché l'app è per tutta la famiglia. */
export function ValoriNutrizionali({ r, famiglia }: { r: Ricetta; famiglia: Famiglia }) {
  const v = valoriRicetta(r, famiglia)
  if (!v.kcal && !v.mancano.length) return null
  return (
    <details className="valori">
      <summary>Valori nutrizionali</summary>
      <p>{r.resa ? `In tutta la ricetta (${r.resa}), circa:` : 'In una porzione da adulto, circa:'}</p>
      <Tabella v={v} />
      <NonContati v={v} />
      <Fonti v={v} />
    </details>
  )
}

/** I totali di ogni giornata e della settimana. */
export function VistaValori({ settimana, frutta, famiglia, apri }: { settimana: Pasto[]; frutta: Frutta | null; famiglia: Famiglia; apri: (id: string, p: Pasto) => void }) {
  const perGiorno = valoriFrutta(frutta)
  const giorni = valoriSettimana(settimana, famiglia, perGiorno)
  const totale = somma(giorni.map((g) => g.totale))
  const pasti = giorni.reduce((n, g) => n + g.pasti.length, 0)
  return (
    <>
      <Titolo da="settimana" titolo="Valori nutrizionali">
        <p>{pasti ? <>I totali del <a href="#settimana">menù della settimana</a>, per le porzioni di un adulto.</> : <>Qui trovi i totali della giornata e della settimana. Prima <a href="#oggi">crea il menù</a>.</>}</p>
      </Titolo>
      {pasti > 0 && (
        <>
          <p className="avviso">Si contano solo i pranzi e le cene del menù{perGiorno && ', e la frutta'}. Colazione, spuntini, {!perGiorno && 'frutta, '}pane e bevande in più non ci sono: non è tutto quello che si mangia in un giorno.</p>
          <section className="valori totale">
            <h2>Tutta la settimana</h2>
            <p>{pasti === 1 ? 'Un pasto' : `${pasti} pasti`}{perGiorno && ' e la frutta'}, circa:</p>
            <Tabella v={totale} />
            {pasti > 1 && <p>In media, a pasto{perGiorno && ' senza la frutta'}: <strong>{scriviKcal((totale.kcal - (perGiorno?.kcal ?? 0) * giorni.length) / pasti)}</strong>.</p>}
            <NonContati v={totale} />
          </section>
          <div className="giorni">
            {giorni.map((g) => (
              <section className="valori" key={g.giorno}>
                <h2>{GIORNI[g.giorno]}</h2>
                <p>{perGiorno ? `${g.pasti.length > 1 ? 'Pranzo, cena' : maiuscola(g.pasti[0].pasto.momento)} e frutta` : g.pasti.length > 1 ? 'Pranzo e cena' : `Solo ${g.pasti[0].pasto.momento}`}, circa:</p>
                <Tabella v={g.totale} />
                {g.pasti.map(({ pasto, piatti }) => (
                  <div key={pasto.momento}>
                    <h3>{pasto.momento === 'pranzo' ? 'Pranzo' : 'Cena'}</h3>
                    <ul className="altre">{piatti.map(({ r, valori }) => <li key={r.id}><button onClick={() => apri(r.id, pasto)}><span>{r.nome}</span><small>{r.resa ? 'non contato' : scriviKcal(valori.kcal)}</small></button></li>)}</ul>
                  </div>
                ))}
                {g.frutta && <p className="frutta-giorno"><strong>Frutta</strong><small>in media {scriviKcal(g.frutta.kcal)}</small></p>}
              </section>
            ))}
          </div>
          <Fonti v={totale} />
        </>
      )}
    </>
  )
}
