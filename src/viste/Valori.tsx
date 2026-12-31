import { scriviGrammi, scriviKcal, valoriRicetta } from '../lib/nutrienti'
import type { Famiglia, Ricetta } from '../lib/tipi'

/** Stima di energia e nutrienti: chiusa finché non la si cerca, perché l'app è per tutta la famiglia. */
export function ValoriNutrizionali({ r, famiglia }: { r: Ricetta; famiglia: Famiglia }) {
  const v = valoriRicetta(r, famiglia)
  if (!v.kcal && !v.mancano.length) return null
  return (
    <details className="valori">
      <summary>Valori nutrizionali</summary>
      <p>{r.resa ? `In tutta la ricetta (${r.resa}), circa:` : 'In una porzione da adulto, circa:'}</p>
      <dl>
        <div><dt>Energia</dt><dd>{scriviKcal(v.kcal)}</dd></div>
        <div><dt>Carboidrati</dt><dd>{scriviGrammi(v.carboidrati)}</dd></div>
        <div><dt>Grassi</dt><dd>{scriviGrammi(v.grassi)}</dd></div>
        <div><dt>Proteine</dt><dd>{scriviGrammi(v.proteine)}</dd></div>
      </dl>
      {v.mancano.length > 0 && <p className="avviso"><strong>Non contati:</strong> {v.mancano.join(', ')}. L’app non ne conosce i valori o il peso: il totale vero è più alto.</p>}
      <p className="nota">Stima dagli ingredienti a crudo, con i valori medi delle tabelle CREA e USDA.{v.qb && ` Gli ingredienti «q.b.» non sono contati${v.qbGrassi ? ', nemmeno l’olio' : ''}.`} È un’informazione, non un consiglio dietetico.</p>
    </details>
  )
}
