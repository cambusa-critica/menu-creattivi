import { useEffect, useMemo, useState } from 'react'
import { MESI, impostaPersonali } from './lib/dati'
import { FAMIGLIA_INIZIALE, quanti } from './lib/famiglia'
import { scriviMemoria, useMemoria } from './lib/memoria'
import { BOZZA_VUOTA, daBozza, inBozza, inRicetta, leggi, type Bozza } from './lib/personali'
import { RITMO_INIZIALE, aggiungiContorno, alternative, cambiaStruttura, mettiPiatto, preparaSettimana, togliPiatto } from './lib/settimana'
import type { Famiglia, Pasto, Personale, Ritmo } from './lib/tipi'
import { Avvertenze } from './viste/Glutine'
import { VistaFamiglia } from './viste/Famiglia'
import { VistaRicette } from './viste/Ricette'
import { Icona, type Disegno } from './viste/Icona'
import { SchedaRicetta } from './viste/Scheda'
import { VistaScrivi } from './viste/Scrivi'
import { VistaSettimana } from './viste/Settimana'
import { VistaSpesa } from './viste/Spesa'

const PAGINE = [['settimana', 'Settimana'], ['spesa', 'Spesa'], ['ricette', 'Ricette'], ['famiglia', 'Chi mangia']] as const
type Pagina = (typeof PAGINE)[number][0] | 'scrivi'
const daIndirizzo = (): Pagina => (location.hash === '#scrivi' ? 'scrivi' : undefined) ?? PAGINE.find(([id]) => `#${id}` === location.hash)?.[0] ?? 'settimana'

export default function App() {
  const [pagina, setPagina] = useState(daIndirizzo)
  const [famiglia, setFamiglia] = useMemoria<Famiglia>('famiglia', FAMIGLIA_INIZIALE)
  const [ritmo, setRitmo] = useMemoria<Ritmo>('ritmo', RITMO_INIZIALE)
  const [mese, setMese] = useState(new Date().getMonth() + 1)
  const [settimana, setSettimana] = useMemoria<Pasto[]>('settimana', [])
  const [esclusi, setEsclusi] = useMemoria<string[]>('esclusi', [])
  const [presi, setPresi] = useMemoria<string[]>('presi', [])
  const [salvate, setPersonali] = useMemoria<Personale[]>('ricette', [])
  const [bozza, setBozza] = useMemoria<Bozza>('bozza', BOZZA_VUOTA)
  const personali = useMemo(() => (Array.isArray(salvate) ? salvate : []).map(leggi).filter((r) => !!r), [salvate])
  const mieRicette = useMemo(() => personali.map(inRicetta), [personali])
  impostaPersonali(mieRicette)
  /** piatto aperto; con il pasto, se si arriva dalla settimana; con l'esito, se è appena stato salvato */
  const [aperto, setAperto] = useState<{ id: string; pasto?: Pasto; salvata?: boolean } | null>(null)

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
  const aggiorna = (nuovo: Pasto | null) => {
    if (!nuovo) return alert('Non c’è un piatto adatto a stagione e scelte della famiglia: il pasto resta com’era.')
    setSettimana((s) => s.map((p) => (stesso(p, nuovo) ? nuovo : p)))
  }
  const escludi = (id: string, pasto?: Pasto) => {
    setEsclusi((e) => [...new Set([...e, id])])
    const altra = pasto && alternative(settimana, pasto, id, regole)[0]
    if (pasto && altra) sostituisci(pasto, id, altra.id)
    else setAperto(null)
  }
  const nuovoId = () => `mia-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const salva = (b: Bozza) => {
    const p = daBozza(b, nuovoId)
    const tutte = [...personali.filter((x) => x.id !== p.id), p]
    const salvata = scriviMemoria('ricette', tutte)
    setPersonali(tutte)
    setBozza(BOZZA_VUOTA)
    location.hash = 'ricette'
    setAperto({ id: p.id, salvata })
  }
  const modifica = (p: Personale) => {
    const inCorso = bozza.id !== p.id && (bozza.nome.trim() || bozza.ingredienti.some((i) => i.nome.trim()))
    if (inCorso && !confirm(`Stavi scrivendo «${bozza.nome.trim() || 'un’altra ricetta'}» e non l’hai salvata. Lasciarla perdere?`)) return
    if (bozza.id !== p.id) setBozza(inBozza(p))
    setAperto(null)
    location.hash = 'scrivi'
  }
  const cancella = (id: string) => {
    setPersonali(personali.filter((p) => p.id !== id))
    setSettimana((s) => s.map((p) => ({ ...p, piatti: p.piatti.filter((x) => x !== id) })).filter((p) => p.piatti.length))
    if (bozza.id === id) setBozza(BOZZA_VUOTA)
    setAperto(null)
  }
  /** Ricette da un file: le nuove si aggiungono, quelle cambiate si sostituiscono solo se l'utente vuole. */
  const carica = (nuove: Personale[]): string => {
    const qui = new Map(personali.map((p) => [p.id, p]))
    const file = [...new Map(nuove.map((p) => [p.id, p])).values()]
    const aggiunte = file.filter((p) => !qui.has(p.id))
    const diverse = file.filter((p) => qui.has(p.id) && JSON.stringify(leggi(p)) !== JSON.stringify(qui.get(p.id)))
    const sostituisce = diverse.length > 0 && confirm(`Queste ricette ci sono già, ma nel file sono diverse: ${diverse.map((p) => p.nome).join(', ')}. Sostituirle con quelle del file?`)
    const cambiate = sostituisce ? diverse : []
    if (aggiunte.length || cambiate.length) setPersonali([...personali.filter((p) => !cambiate.some((c) => c.id === p.id)), ...cambiate, ...aggiunte])
    return `Aggiunte: ${aggiunte.length}. Aggiornate: ${cambiate.length}. Già presenti: ${file.length - aggiunte.length - cambiate.length}.`
  }
  const n = quanti(famiglia)

  return (
    <>
      <header className="testata">
        <div className="largo">
          <a className="marchio" href="#settimana"><img src="./logo.svg" alt="" width="52" height="52" /><span>Menù CreAttivi</span></a>
          <nav aria-label="Pagine">
            {PAGINE.map(([id, nome]) => <a key={id} href={`#${id}`} aria-current={pagina === id || (pagina === 'scrivi' && id === 'ricette') ? 'page' : undefined}><Icona nome={id as Disegno} lato={22} />{nome}</a>)}
          </nav>
        </div>
      </header>
      <main className="largo">
        {pagina === 'settimana' && (
          <VistaSettimana
            settimana={settimana} ritmo={ritmo} setRitmo={setRitmo} mese={mese} setMese={setMese} persone={n} vegetariana={famiglia.vegetariana} senzaGlutine={!!famiglia.senzaGlutine}
            prepara={() => setSettimana(preparaSettimana(ritmo, regole, settimana))}
            fissa={(p) => setSettimana((s) => s.map((x) => (stesso(x, p) ? { ...x, fisso: !x.fisso } : x)))}
            struttura={(p, s) => aggiorna(cambiaStruttura(settimana, p, s, regole))}
            contorno={(p) => aggiorna(aggiungiContorno(settimana, p, regole))}
            apri={(id, pasto) => setAperto({ id, pasto })}
          />
        )}
        {pagina === 'spesa' && <VistaSpesa settimana={settimana} famiglia={famiglia} presi={presi} setPresi={setPresi} />}
        {pagina === 'ricette' && (
          <VistaRicette mese={mese} nomeMese={MESI[mese - 1]} vegetariana={famiglia.vegetariana} senzaGlutine={!!famiglia.senzaGlutine} esclusi={esclusi} personali={personali}
            scrivi={() => { location.hash = 'scrivi' }} carica={carica}
            riammetti={(id) => setEsclusi((e) => e.filter((x) => x !== id))} apri={(id) => setAperto({ id })} />
        )}
        {pagina === 'scrivi' && <VistaScrivi key={bozza.id ?? 'nuova'} bozza={bozza} setBozza={setBozza} salva={salva} svuota={() => { setBozza(BOZZA_VUOTA); location.hash = 'ricette' }} />}
        {pagina === 'famiglia' && <VistaFamiglia famiglia={famiglia} setFamiglia={setFamiglia} />}
      </main>
      <footer className="largo">
        <Avvertenze />
        Versione di prova. Tutto resta su questo dispositivo: niente registrazione, niente pubblicità.{' '}
        <a href="mailto:cambusecritiche.ricette@gmail.com?subject=Prova%20di%20Men%C3%B9%20CreAttivi">Scrivici cosa ne pensi</a>{' '}
        o guarda il <a href="https://github.com/cambusa-critica/menu-creattivi">codice</a>.
      </footer>
      {aperto && (
        <SchedaRicetta key={aperto.id} id={aperto.id} salvata={aperto.salvata} famiglia={famiglia} chiudi={() => setAperto(null)}
          altre={aperto.pasto ? alternative(settimana, aperto.pasto, aperto.id, regole) : []}
          cambia={(nuovo) => sostituisci(aperto.pasto!, aperto.id, nuovo)}
          togli={aperto.pasto && aperto.pasto.piatti.length > 1 ? () => { aggiorna(togliPiatto(aperto.pasto!, aperto.id)); setAperto(null) } : undefined}
          usate={settimana.flatMap((p) => p.piatti)}
          pasti={aperto.pasto ? [] : settimana} personale={personali.find((p) => p.id === aperto.id)}
          metti={(p) => { setSettimana((s) => s.map((x) => (stesso(x, p) ? mettiPiatto(x, aperto.id) : x))); setAperto(null); location.hash = 'settimana' }}
          modifica={() => modifica(personali.find((p) => p.id === aperto.id)!)} cancella={() => cancella(aperto.id)}
          escludi={() => escludi(aperto.id, aperto.pasto)} />
      )}
    </>
  )
}
