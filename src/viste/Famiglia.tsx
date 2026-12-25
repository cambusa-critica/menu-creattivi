import { FASCE, quanti } from '../lib/famiglia'
import { Icona } from './Icona'
import type { Famiglia, Fascia } from '../lib/tipi'

export function VistaFamiglia({ famiglia, setFamiglia }: { famiglia: Famiglia; setFamiglia: (f: Famiglia) => void }) {
  const cambia = (id: Fascia, d: number) =>
    setFamiglia({ ...famiglia, persone: { ...famiglia.persone, [id]: Math.min(12, Math.max(0, (famiglia.persone[id] ?? 0) + d)) } })
  return (
    <>
      <div className="titolo"><h1>Chi mangia?</h1><p>Le dosi si adattano all’età di ciascuno. In tutto: {quanti(famiglia)}.</p></div>
      <ul className="persone">
        {FASCE.map((x) => {
          const n = famiglia.persone[x.id] ?? 0
          return (
            <li key={x.id} className={n ? 'ci-sono' : ''}>
              <span>{x.nome}</span>
              <button aria-label={`Togli: ${x.nome}`} disabled={!n} onClick={() => cambia(x.id, -1)}>−</button>
              <output aria-label={x.nome}>{n}</output>
              <button aria-label={`Aggiungi: ${x.nome}`} onClick={() => cambia(x.id, 1)}>+</button>
            </li>
          )
        })}
      </ul>
      <label className="scelta">
        <input type="checkbox" checked={famiglia.vegetariana} onChange={(e) => setFamiglia({ ...famiglia, vegetariana: e.target.checked })} />
        <Icona nome="verdura" lato={22} />
        Cucina vegetariana (senza carne e pesce) per tutti
      </label>
      <p className="nota">Le modifiche alle persone aggiornano subito dosi e spesa. Per cambiare i piatti, ricrea il menù.</p>
      {!!famiglia.persone['1-3'] && <p className="nota">Per i più piccoli, sale, consistenza e cibi a rischio di soffocamento (come i pinoli interi) vanno valutati con il pediatra: le ricette non sono pensate per loro.</p>}
    </>
  )
}
