import { useEffect, useMemo, useState } from 'react'
import { MESI, impostaPersonali } from './lib/dati'
import { FAMIGLIA_INIZIALE, quanti } from './lib/famiglia'
import { PORZIONI_INIZIALI, leggiFrutta, proponiFrutta } from './lib/frutta'
import { comeSalvato, leggiMenu, richiama, ritmoDi } from './lib/menu'
import { scriviMemoria, useMemoria } from './lib/memoria'
import { APP, impostazioniVecchiaApp } from './lib/nativa'
import { BOZZA_VUOTA, daBozza, inBozza, inRicetta, leggi, SITO, type Bozza } from './lib/personali'
import { menuVecchiaApp } from './lib/vecchiaApp'
import { RITMO_INIZIALE, aggiungiContorno, aggiungiPasto, alternative, cambiaStruttura, mettiPiatto, nonAdatti, preparaSettimana, sostituisciNonAdatti, togliPiatto } from './lib/settimana'
import { listaSpesa } from './lib/spesa'
import type { Famiglia, Frutta, MenuSalvato, Pasto, Personale, Ritmo } from './lib/tipi'
import { Avvertenze } from './viste/Glutine'
import { VistaFamiglia } from './viste/Famiglia'
import { DaSostituire, VistaMenu } from './viste/MieiMenu'
import { VistaRicette } from './viste/Ricette'
import { Icona, type Disegno } from './viste/Icona'
import { SchedaRicetta } from './viste/Scheda'
import { VistaScrivi } from './viste/Scrivi'
import { VistaOggi } from './viste/Oggi'
import { SchedaPasto } from './viste/Pasto'
import { VistaRitmo } from './viste/Ritmo'
import { VistaSettimana } from './viste/Settimana'
import { VistaSpesa } from './viste/Spesa'
import { VistaStagione } from './viste/Stagione'
import { VistaValori } from './viste/Valori'

/** le voci sempre in vista */
const PAGINE = [['oggi', 'Oggi'], ['settimana', 'Settimana'], ['menu', 'I miei menù'], ['spesa', 'Spesa'], ['ricette', 'Ricette']] as const
/** le altre pagine, e la voce da cui si aprono */
const DENTRO = { famiglia: 'oggi', ritmo: 'oggi', valori: 'settimana', stagione: 'ricette', scrivi: 'ricette' } as const
type Pagina = (typeof PAGINE)[number][0] | keyof typeof DENTRO
const daIndirizzo = (): Pagina => ([...PAGINE.map(([id]) => id), ...(Object.keys(DENTRO) as (keyof typeof DENTRO)[])]).find((p) => location.hash === `#${p}`) ?? 'oggi'

export default function App() {
  const [pagina, setPagina] = useState(daIndirizzo)
  const [famiglia, setFamiglia] = useMemoria<Famiglia>('famiglia', FAMIGLIA_INIZIALE)
  const [ritmo, setRitmo] = useMemoria<Ritmo>('ritmo', RITMO_INIZIALE)
  const [mese, setMese] = useState(new Date().getMonth() + 1)
  const [settimana, setSettimana] = useMemoria<Pasto[]>('settimana', [])
  /** la frutta della settimana; null = menù di prima che ci fosse, finché non la si aggiunge */
  const [fruttaSalvata, setFrutta] = useMemoria<Frutta | null>('frutta', null)
  const frutta = useMemo(() => leggiFrutta(fruttaSalvata), [fruttaSalvata])
  /** quante porzioni vuole questa famiglia: valgono anche per i prossimi menù */
  const [porzioni, setPorzioni] = useMemoria<number>('porzioni-frutta', PORZIONI_INIZIALI)
  const [esclusi, setEsclusi] = useMemoria<string[]>('esclusi', [])
  const [presi, setPresi] = useMemoria<string[]>('presi', [])
  const [salvate, setPersonali] = useMemoria<Personale[]>('ricette', [])
  const [bozza, setBozza] = useMemoria<Bozza>('bozza', BOZZA_VUOTA)
  const personali = useMemo(() => (Array.isArray(salvate) ? salvate : []).map(leggi).filter((r) => !!r), [salvate])
  const mieRicette = useMemo(() => personali.map(inRicetta), [personali])
  impostaPersonali(mieRicette)
  const [menuSalvati, setMenu] = useMemoria<MenuSalvato[]>('menu', [])
  const menu = useMemo(() => (Array.isArray(menuSalvati) ? menuSalvati : []).map(leggiMenu).filter((m) => !!m), [menuSalvati])
  /** il menù salvato da cui viene la settimana (id), e se è stato appena richiamato e va controllato */
  const [origine, setOrigine] = useMemoria<string>('menu-in-uso', '')
  const [richiamato, setRichiamato] = useMemoria<boolean>('menu-richiamato', false)
  const attuale = menu.find((m) => m.id === origine)
  /** piatto aperto; con il pasto, se si arriva dalla settimana; con l'esito, se è appena stato salvato */
  const [aperto, setAperto] = useState<{ id: string; pasto?: Pasto; salvata?: boolean } | null>(null)
  /** pasto aperto, con quello che si può farne; la ricetta di un suo piatto si apre sopra */
  const [pastoAperto, setPastoAperto] = useState<Pasto | null>(null)
  /** il pasto si apre già sulla ricerca di un piatto */
  const [cercaPiatto, setCercaPiatto] = useState(false)

  useEffect(() => {
    const cambia = () => {
      const nuova = daIndirizzo()
      setPagina(nuova); setPastoAperto(null); setCercaPiatto(false); scrollTo(0, 0)
      // una ricetta aperta non resta sopra un'altra pagina; quella appena salvata (o non salvata, con l'avviso) invece si apre proprio passando a «Ricette»
      setAperto((a) => (a?.salvata !== undefined && nuova === 'ricette' ? a : null))
    }
    addEventListener('hashchange', cambia)
    return () => removeEventListener('hashchange', cambia)
  }, [])

  /** Nell'app Android, una volta sola: i menù salvati con la vecchia app, che era un'altra con lo stesso nome. */
  const [vecchia, setVecchia] = useMemoria<{ menu: number; persi: number; letto: boolean } | null>('vecchia-app', null)
  useEffect(() => {
    if (!APP || vecchia) return
    void impostazioniVecchiaApp().then((testo) => {
      const { menu: trovati, persi } = testo ? menuVecchiaApp(testo) : { menu: [], persi: 0 }
      if (trovati.length) setMenu((m) => [...(Array.isArray(m) ? m : []).filter((x) => !trovati.some((t) => t.id === x?.id)), ...trovati])
      setVecchia({ menu: trovati.length, persi, letto: !trovati.length })
    }).catch(() => { /* si riprova alla prossima apertura */ })
  }, []) // solo all'avvio

  const regole = { famiglia, mese, esclusi }
  const stesso = (a: Pasto, b: Pasto) => a.giorno === b.giorno && a.momento === b.momento
  const sostituisci = (pasto: Pasto, id: string, nuovo: string) => {
    setSettimana((s) => s.map((p) => (stesso(p, pasto) ? { ...p, piatti: p.piatti.map((x) => (x === id ? nuovo : x)) } : p)))
    setAperto(null)
  }
  /** i pasti tolti: «Rimetti» li riporta com'erano, finché non si ricrea il menù o se ne usa un altro */
  const [tolti, setTolti] = useMemoria<Pasto[]>('tolti', [])
  const togliPasto = (via: Pasto) => {
    if (settimana.length === 1 && !confirm('È l’ultimo pasto rimasto: se lo togli il menù resta vuoto e non si può annullare. Continuare?')) return
    setTolti((t) => [...t.filter((x) => !stesso(x, via)), via])
    setSettimana((s) => s.filter((p) => !stesso(p, via)))
    setPastoAperto(null)
  }
  const rimetti = (p: Pasto) => {
    const nuova = aggiungiPasto(settimana, tolti.find((t) => stesso(t, p)) ?? p, regole)
    if (nuova === settimana) return alert('Non c’è un piatto adatto a stagione e scelte della famiglia.')
    setSettimana(nuova)
    setTolti((t) => t.filter((x) => !stesso(x, p)))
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
  const scriviMenu = (tutti: MenuSalvato[]) => {
    const ok = scriviMemoria('menu', tutti)
    if (ok) setMenu(tutti)
    else alert('Menù non salvato: la memoria del dispositivo è piena o bloccata.')
    return ok
  }
  const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  const salvaMenu = (nome: string) => {
    const id = `menu-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    if (scriviMenu([{ id, nome, quando: oggi(), pasti: settimana, ...(frutta && { frutta }) }, ...menu])) { setOrigine(id); setRichiamato(false) }
  }
  const usaMenu = (m: MenuSalvato) => {
    const salvata = !settimana.length || menu.some((x) => comeSalvato(x, settimana, frutta))
    if (!salvata && !confirm(`Il menù di adesso non è salvato: se usi «${m.nome}» lo perdi. Continuare?`)) return
    const { pasti } = richiama(m)
    // se è già quello in uso si tengono lucchetti e spunte della spesa
    if (origine !== m.id || !comeSalvato(m, settimana, frutta)) { setSettimana(pasti); setFrutta(m.frutta ?? null); setRitmo(ritmoDi(pasti)); setPresi([]); setTolti([]); setOrigine(m.id) }
    setRichiamato(true)
    location.hash = 'settimana'
  }
  /** Menù da un file, con le ricette dell'utente che contengono: stesse regole delle ricette. */
  const caricaMenu = (nuovi: MenuSalvato[], ricette: Personale[]): string => {
    const file = [...new Map(nuovi.map((m) => [m.id, m])).values()]
    const qui = new Map(menu.map((m) => [m.id, JSON.stringify(m)]))
    const aggiunti = file.filter((m) => !qui.has(m.id))
    const diversi = file.filter((m) => qui.has(m.id) && qui.get(m.id) !== JSON.stringify(m))
    const cambiati = diversi.length && confirm(`Questi menù ci sono già, ma nel file sono diversi: ${diversi.map((m) => m.nome).join(', ')}. Sostituirli con quelli del file?`) ? diversi : []
    if ((aggiunti.length || cambiati.length) && !scriviMenu([...aggiunti, ...menu.map((m) => cambiati.find((c) => c.id === m.id) ?? m)])) return 'Niente è stato caricato.'
    return `Menù aggiunti: ${aggiunti.length}. Aggiornati: ${cambiati.length}. Già presenti: ${file.length - aggiunti.length - cambiati.length}.${ricette.length ? ` Ricette: ${carica(ricette).toLowerCase()}` : ''}`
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
    setTolti((s) => s.map((p) => ({ ...p, piatti: p.piatti.filter((x) => x !== id) })))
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
  const impedito = !n ? <>Prima indica <a href="#famiglia">chi mangia</a>.</> : ritmo.every((g) => g.pranzo === 'no' && g.cena === 'no') ? <>Prima scegli <a href="#ritmo">quando cucini</a>.</> : undefined
  const crea = () => { setSettimana(preparaSettimana(ritmo, regole, settimana)); setFrutta(proponiFrutta(mese, [0, 1, 2, 3].includes(porzioni) ? porzioni : PORZIONI_INIZIALI, frutta)); setTolti([]); setOrigine(''); setRichiamato(false); location.hash = 'settimana'; scrollTo(0, 0) }
  const scelte = { famiglia, ritmo, mese, setMese }
  const pasto = pastoAperto && settimana.find((p) => stesso(p, pastoAperto))
  const daPrendere = useMemo(() => listaSpesa(settimana, famiglia, frutta).filter((v) => !presi.includes(v.chiave)).length, [settimana, famiglia, frutta, presi, mieRicette])

  return (
    <>
      <header className={pagina === 'oggi' && settimana.length ? 'testata casa' : 'testata'}>
        <div className="largo">
          <a className="marchio" href="#oggi"><img src="./logo.svg" alt="" width="52" height="52" /><span>Menù CreAttivi</span></a>
          <nav aria-label="Pagine">
            {PAGINE.map(([id, nome]) => <a key={id} href={`#${id}`} aria-current={pagina === id || (pagina in DENTRO && DENTRO[pagina as keyof typeof DENTRO] === id) ? 'page' : undefined}><Icona nome={id as Disegno} lato={22} />{nome}</a>)}
          </nav>
        </div>
      </header>
      <main className={`largo ${pagina}`}>
        {vecchia && !vecchia.letto && (
          <div className="avviso da-sostituire" role="status">
            <p><strong>Abbiamo ritrovato {vecchia.menu === 1 ? 'il menù' : 'i menù'} che avevi salvato</strong> con la versione precedente dell’app: {vecchia.menu === 1 ? 'è' : 'sono'} in «I miei menù», con «(vecchia app)» nel nome. Colazioni e merende qui non ci sono più; la frutta puoi aggiungerla dalla pagina Settimana.{vecchia.persi > 0 && ` ${vecchia.persi === 1 ? 'Un piatto non c’è' : `${vecchia.persi} piatti non ci sono`} più: controlla i menù.`}</p>
            <div className="azioni">
              <a className="principale" href="#menu" onClick={() => setVecchia({ ...vecchia, letto: true })}>Vai a «I miei menù»</a>
              <button className="secondario" onClick={() => setVecchia({ ...vecchia, letto: true })}>Va bene</button>
            </div>
          </div>
        )}
        {pagina === 'oggi' && <VistaOggi settimana={settimana} daPrendere={daPrendere} scelte={scelte} impedito={impedito} crea={crea} apri={(id, p) => setAperto({ id, pasto: p })} apriPasto={setPastoAperto} />}
        {pagina === 'ritmo' && <VistaRitmo ritmo={ritmo} setRitmo={setRitmo} fatta={settimana.length > 0} />}
        {pagina === 'settimana' && (
          <VistaSettimana
            settimana={settimana} frutta={frutta} aggiungiFrutta={() => setFrutta(proponiFrutta(mese, porzioni || PORZIONI_INIZIALI))} cambiaFrutta={(f) => { setFrutta(f); setPorzioni(f.porzioni) }} scelte={scelte} persone={n} impedito={impedito} crea={crea}
            salvataggio={{ menu, attuale, salva: salvaMenu, aggiorna: () => { scriviMenu(menu.map((m) => (m.id === origine ? { ...m, quando: oggi(), pasti: settimana, ...(frutta && { frutta }) } : m))); setRichiamato(false) } }}
            avviso={richiamato && attuale && (nonAdatti(settimana, regole).length > 0 || richiama(attuale).mancanti.length > 0) && (
              <DaSostituire settimana={settimana} mancanti={richiama(attuale).mancanti} regole={regole} lascia={() => setRichiamato(false)}
                sostituisci={() => { const nuova = sostituisciNonAdatti(settimana, regole); setSettimana(nuova); setRichiamato(nonAdatti(nuova, regole).length > 0) }} />
            )}
            tolti={tolti} rimetti={rimetti} apriPasto={setPastoAperto}
          />
        )}
        {pagina === 'menu' && (
          <VistaMenu menu={menu} attuale={attuale} settimana={settimana} frutta={frutta} regole={regole} personali={personali} usa={usaMenu} carica={caricaMenu}
            rinomina={(m, nome) => scriviMenu(menu.map((x) => (x.id === m.id ? { ...x, nome } : x)))}
            cancella={(m) => { scriviMenu(menu.filter((x) => x.id !== m.id)); if (origine === m.id) setOrigine('') }} />
        )}
        {pagina === 'spesa' && <VistaSpesa mese={mese} settimana={settimana} frutta={frutta} famiglia={famiglia} presi={presi} setPresi={setPresi} />}
        {pagina === 'ricette' && (
          <VistaRicette mese={mese} nomeMese={MESI[mese - 1]} vegetariana={famiglia.vegetariana} senzaGlutine={!!famiglia.senzaGlutine} esclusi={esclusi} personali={personali}
            scrivi={() => { location.hash = 'scrivi' }} carica={carica}
            riammetti={(id) => setEsclusi((e) => e.filter((x) => x !== id))} apri={(id) => setAperto({ id })} />
        )}
        {pagina === 'stagione' && <VistaStagione regole={regole} apri={(id) => setAperto({ id })} />}
        {pagina === 'valori' && <VistaValori settimana={settimana} frutta={frutta} famiglia={famiglia} apri={(id, pasto) => setAperto({ id, pasto })} />}
        {pagina === 'scrivi' && <VistaScrivi key={bozza.id ?? 'nuova'} bozza={bozza} setBozza={setBozza} salva={salva} svuota={() => { setBozza(BOZZA_VUOTA); location.hash = 'ricette' }} />}
        {pagina === 'famiglia' && <VistaFamiglia famiglia={famiglia} setFamiglia={setFamiglia} />}
      </main>
      {(pagina === 'oggi' || pagina === 'famiglia') && <footer className="largo">
        <Avvertenze />
        Tutto resta su questo dispositivo: niente registrazione, niente pubblicità.{' '}
        <a href="mailto:cambusecritiche.ricette@gmail.com?subject=Men%C3%B9%20CreAttivi">Scrivici cosa ne pensi</a>{' '}
        o guarda il <a href="https://github.com/cambusa-critica/menu-creattivi">codice</a>.{' '}
        <a href={`${SITO}privacy.html`}>Informativa sulla privacy</a>. Versione {__VERSIONE__}.
      </footer>}
      {pasto && (
        <SchedaPasto key={`${pasto.giorno}${pasto.momento}${cercaPiatto}`} cerca={cercaPiatto} pasto={pasto} regole={regole} metti={(id) => setSettimana((s) => s.map((x) => (stesso(x, pasto) ? mettiPiatto(x, id) : x)))} apri={(id, p) => setAperto({ id, pasto: p })} chiudi={() => { setPastoAperto(null); setCercaPiatto(false) }}
          fissa={() => setSettimana((s) => s.map((x) => (stesso(x, pasto) ? { ...x, fisso: !x.fisso } : x)))}
          struttura={(s) => aggiorna(cambiaStruttura(settimana, pasto, s, regole))}
          contorno={() => aggiorna(aggiungiContorno(settimana, pasto, regole))}
          togli={() => togliPasto(pasto)} />
      )}
      {aperto && (
        <SchedaRicetta key={aperto.id} id={aperto.id} inMenu={menu.filter((m) => m.pasti.some((p) => p.piatti.includes(aperto.id))).length} salvata={aperto.salvata} famiglia={famiglia} chiudi={() => setAperto(null)}
          altre={aperto.pasto ? alternative(settimana, aperto.pasto, aperto.id, regole) : []}
          cercaAltro={aperto.pasto && (() => { setPastoAperto(aperto.pasto!); setCercaPiatto(true); setAperto(null) })}
          cambia={(nuovo) => sostituisci(aperto.pasto!, aperto.id, nuovo)}
          ultimo={aperto.pasto?.piatti.length === 1}
          togli={aperto.pasto && (() => { const p = aperto.pasto!; if (p.piatti.length > 1) aggiorna(togliPiatto(p, aperto.id)); else togliPasto(p); setAperto(null) })}
          usate={settimana.flatMap((p) => p.piatti)}
          pasti={aperto.pasto ? [] : settimana} personale={personali.find((p) => p.id === aperto.id)}
          metti={(p) => { setSettimana((s) => s.map((x) => (stesso(x, p) ? mettiPiatto(x, aperto.id) : x))); setAperto(null); location.hash = 'settimana' }}
          modifica={() => modifica(personali.find((p) => p.id === aperto.id)!)} cancella={() => cancella(aperto.id)}
          escludi={() => escludi(aperto.id, aperto.pasto)} />
      )}
    </>
  )
}
