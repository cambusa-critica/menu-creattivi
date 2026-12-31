import { FASCE, quanti } from '../lib/famiglia'
import { Aspetto } from './Aspetto'
import { NonPerCeliaci } from './Glutine'
import { Titolo } from './Comuni'
import { Icona } from './Icona'
import type { Famiglia, Fascia } from '../lib/tipi'

export function VistaFamiglia({ famiglia, setFamiglia }: { famiglia: Famiglia; setFamiglia: (f: Famiglia) => void }) {
  const cambia = (id: Fascia, d: number) =>
    setFamiglia({ ...famiglia, persone: { ...famiglia.persone, [id]: Math.min(12, Math.max(0, (famiglia.persone[id] ?? 0) + d)) } })
  return (
    <>
      <Titolo da="oggi" titolo="Chi mangia"><p>Le dosi si adattano all’età di ciascuno. In tutto: {quanti(famiglia)}.</p></Titolo>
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
      <div className="carta scelte-cucina">
      <label className="scelta">
        <input type="checkbox" checked={famiglia.vegetariana} onChange={(e) => setFamiglia({ ...famiglia, vegetariana: e.target.checked })} />
        <Icona nome="verdura" lato={22} />
        Cucina vegetariana (senza carne e pesce) per tutti
      </label>
      <label className="scelta">
        <input type="checkbox" checked={!!famiglia.senzaGlutine} onChange={(e) => setFamiglia({ ...famiglia, senzaGlutine: e.target.checked })} />
        <Icona nome="pane" lato={22} />
        Filtro glutine: solo piatti con ingredienti che non dovrebbero contenerne
      </label>
      </div>
      {famiglia.senzaGlutine && <NonPerCeliaci />}
      {famiglia.senzaGlutine && (
        <div className="avviso glutine">
          <p>Con il filtro l’app toglie i piatti con ingredienti che contengono glutine, e scrive pasta, pane e farina nella versione senza glutine. Nella spesa segna i prodotti da comprare solo con la scritta <strong>«senza glutine»</strong>.</p>
          <p>Alcune regole di base, che non bastano da sole:</p>
          <ul>
            <li>Non riusare l’acqua della pasta o l’olio di frittura di cibi con glutine.</li>
            <li>Lava bene mani, utensili e strofinacci, e metti la carta da forno su teglie e griglie.</li>
            <li>Il formaggio già grattugiato va controllato, tranne Parmigiano Reggiano e Grana Padano DOP.</li>
            <li>Leggi sempre le etichette, anche dei prodotti non segnalati.</li>
          </ul>
          <p>Le regole vengono dall’ABC della dieta del celiaco dell’<a href="https://www.celiachia.it/dieta-senza-glutine/labc-della-dieta-del-celiaco/">Associazione Italiana Celiachia</a>, che non ha controllato l’app. Non va bene nemmeno per l’allergia al grano: alcuni prodotti senza glutine contengono amido di frumento.</p>
        </div>
      )}
      <p className="nota">Le modifiche alle persone aggiornano subito dosi e spesa. Per cambiare i piatti, ricrea il menù.</p>
      {!!famiglia.persone['1-3'] && <p className="nota">Per i più piccoli, sale, consistenza e cibi a rischio di soffocamento (come i pinoli interi) vanno valutati con il pediatra: le ricette non sono pensate per loro.</p>}
      <Aspetto />
    </>
  )
}
