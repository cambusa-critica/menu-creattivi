import { useEffect, useState } from 'react'
import { MESI } from './lib/dati'
import { FAMIGLIA_INIZIALE, quanti } from './lib/famiglia'
import { useMemoria } from './lib/memoria'
import { RITMO_INIZIALE, alternative, preparaSettimana } from './lib/settimana'
import type { Famiglia, Pasto, Ritmo } from './lib/tipi'
import { VistaFamiglia } from './viste/Famiglia'
import { VistaRicette } from './viste/Ricette'
import { SchedaRicetta } from './viste/Scheda'
import { VistaSettimana } from './viste/Settimana'
import { VistaSpesa } from './viste/Spesa'

const PAGINE = [['settimana', 'Settimana'], ['spesa', 'Spesa'], ['ricette', 'Ricette'], ['famiglia', 'Chi mangia']] as const
type Pagina = (typeof PAGINE)[number][0]
const daIndirizzo = (): Pagina => PAGINE.find(([id]) => `#${id}` === location.hash)?.[0] ?? 'settimana'

export default function App() {
  const [pagina, setPagina] = useState(daIndirizzo)
  const [famiglia, setFamiglia] = useMemoria<Famiglia>('famiglia', FAMIGLIA_INIZIALE)
  const [ritmo, setRitmo] = useMemoria<Ritmo>('ritmo', RITMO_INIZIALE)
  const [mese, setMese] = useState(new Date().getMonth() + 1)
  const [settimana, setSettimana] = useMemoria<Pasto[]>('settimana', [])
  const [esclusi, setEsclusi] = useMemoria<string[]>('esclusi', [])
  const [presi, setPresi] = useMemoria<string[]>('presi', [])
  /** piatto aperto; con il pasto, se si arriva dalla settimana */
  const [aperto, setAperto] = useState<{ id: string; pasto?: Pasto } | null>(null)

  useEffect(() => {
    const cambia = () => { setPagina(daIndirizzo()); scrollTo(0, 0) }
    addEventListener('hashchange', cambia)
    return () => removeEventListener('hashchange', cambia)
  }, [])

  const regole = { famiglia, mese, esclusi }
  const stesso = (a: Pasto, b: Pasto) => a.giorno === b.giorno && a.momento === b.momento
  const sostituisci = (pasto: Pasto, id: string, nuovo: string) => {
    setSettimana((s) => s.map((p) => (stesso(p, pasto) ? { ...p, piatti: p.piatti.map((x) => (x === id ? nuovo : x)) } : p)))
    setAperto(null)
  }
  const escludi = (id: string, pasto?: Pasto) => {
    setEsclusi((e) => [...new Set([...e, id])])
    const altra = pasto && alternative(settimana, pasto, id, regole)[0]
    if (pasto && altra) sostituisci(pasto, id, altra.id)
    else setAperto(null)
  }
  const n = quanti(famiglia)

  return (
    <>
      <header className="testata">
        <div className="largo">
          <a className="marchio" href="#settimana"><img src="./icona.svg" alt="" width="44" height="44" /><span>Menù CreAttivi</span></a>
          <nav aria-label="Pagine">
            {PAGINE.map(([id, nome]) => <a key={id} href={`#${id}`} aria-current={pagina === id ? 'page' : undefined}>{nome}</a>)}
          </nav>
        </div>
      </header>
      <main className="largo">
        {pagina === 'settimana' && (
          <VistaSettimana
            settimana={settimana} ritmo={ritmo} setRitmo={setRitmo} mese={mese} setMese={setMese} persone={n}
            prepara={() => setSettimana(preparaSettimana(ritmo, regole, settimana))}
            fissa={(p) => setSettimana((s) => s.map((x) => (stesso(x, p) ? { ...x, fisso: !x.fisso } : x)))}
            apri={(id, pasto) => setAperto({ id, pasto })}
          />
        )}
        {pagina === 'spesa' && <VistaSpesa settimana={settimana} famiglia={famiglia} presi={presi} setPresi={setPresi} />}
        {pagina === 'ricette' && (
          <VistaRicette mese={mese} nomeMese={MESI[mese - 1]} vegetariana={famiglia.vegetariana} esclusi={esclusi}
            riammetti={(id) => setEsclusi((e) => e.filter((x) => x !== id))} apri={(id) => setAperto({ id })} />
        )}
        {pagina === 'famiglia' && <VistaFamiglia famiglia={famiglia} setFamiglia={setFamiglia} />}
      </main>
      <footer className="largo">
        Versione di prova. Tutto resta su questo dispositivo: niente registrazione, niente pubblicità.{' '}
        <a href="mailto:cambusecritiche.ricette@gmail.com?subject=Prova%20di%20Men%C3%B9%20CreAttivi">Scrivici cosa ne pensi</a>{' '}
        o guarda il <a href="https://github.com/cambusa-critica/menu-creattivi">codice</a>.
      </footer>
      {aperto && (
        <SchedaRicetta key={aperto.id} id={aperto.id} famiglia={famiglia} chiudi={() => setAperto(null)}
          altre={aperto.pasto ? alternative(settimana, aperto.pasto, aperto.id, regole) : []}
          cambia={(nuovo) => sostituisci(aperto.pasto!, aperto.id, nuovo)}
          escludi={() => escludi(aperto.id, aperto.pasto)} />
      )}
    </>
  )
}
