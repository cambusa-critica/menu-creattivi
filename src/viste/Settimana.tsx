import { useState, type ReactNode } from 'react'
import { GIORNI, MESI, durata, problemiGlutine, ricetta } from '../lib/dati'
import { minutiPasto, pastiMancanti } from '../lib/settimana'
import { maiuscola } from '../lib/parole'
import type { Pasto } from '../lib/tipi'
import { Foglio, Scelte, Titolo, Voce, type DatiScelte } from './Comuni'
import { AvvisoGlutine, NonPerCeliaci } from './Glutine'
import { Icona } from './Icona'
import { AzioniSettimana, type Salvataggio } from './MieiMenu'
import { giornoDi } from './Oggi'
import { SegnoGlutine } from './Pasto'
import { VotoSettimana } from './Voto'

export function VistaSettimana({ settimana, scelte, persone, impedito, crea, tolti, rimetti, salvataggio, avviso, apriPasto }: {
  settimana: Pasto[]; scelte: DatiScelte; persone: number; /** perché adesso non si può creare il menù */ impedito?: ReactNode; crea: () => void
  /** i pasti tolti; `rimetti` ne riporta uno */
  tolti: Pasto[]; rimetti: (p: Pasto) => void
  /** per mettere da parte il menù */
  salvataggio: Salvataggio
  /** che cosa non va bene in un menù appena richiamato */
  avviso?: ReactNode; apriPasto: (p: Pasto) => void
}) {
  const [altro, setAltro] = useState(false)
  const { famiglia, ritmo, mese } = scelte
  const senzaGlutine = !!famiglia.senzaGlutine
  if (!settimana.length) return (
    <>
      <Titolo titolo="Settimana"><p>Qui trovi i pasti di ogni giorno, quando il menù è pronto.</p></Titolo>
      <Scelte {...scelte} />
      {senzaGlutine && <NonPerCeliaci />}
      <button className="principale" disabled={!!impedito} onClick={crea}>Crea il menù</button>
      {impedito && <p className="nota">{impedito}</p>}
      <ul className="carta"><Voce a="menu" icona="menu" titolo="I miei menù" /></ul>
    </>
  )
  const mancanti = pastiMancanti(settimana, ritmo)
  const oggi = giornoDi(new Date())
  const prima = settimana.flatMap((p) => p.piatti.map((id) => ({ p, r: ricetta(id) }))).filter((x) => x.r?.prima)
  return (
    <>
      <Titolo titolo="Settimana" azione={<button className="tondo" aria-label="Altro sul menù" onClick={() => setAltro(true)}><Icona nome="altro" lato={24} tratto={3.6} /></button>}>
        <p>{salvataggio.attuale?.nome ?? maiuscola(MESI[mese - 1])}, {persone} {persone === 1 ? 'persona' : 'persone'}</p>
      </Titolo>

      {senzaGlutine && <NonPerCeliaci />}
      {avviso || (senzaGlutine && <AvvisoGlutine settimana={settimana} />)}
      <VotoSettimana settimana={settimana} vegetariana={famiglia.vegetariana} mese={mese} />

      <div className="carta settimana">
        {GIORNI.map((g, i) => {
          const pasti = [...settimana, ...mancanti].filter((p) => p.giorno === i).sort((a, b) => (a.momento === b.momento ? 0 : a.momento === 'pranzo' ? -1 : 1))
          return pasti.length > 0 && (
            <section className={i === oggi ? 'giorno oggi' : 'giorno'} key={g}>
              <h2 aria-label={g}>{g.slice(0, 3)}</h2>
              <div>{pasti.map((p) => {
                if (mancanti.includes(p)) {
                  const verbo = tolti.some((t) => t.giorno === i && t.momento === p.momento && t.piatti.length) ? 'Rimetti' : 'Aggiungi'
                  return <p className="vuoto" key={p.momento}><Icona nome={p.momento} lato={18} /><span className="nome">Niente in programma</span><button className="testo" aria-label={`${verbo} ${p.momento} di ${g}`} onClick={() => rimetti(p)}>{verbo}</button></p>
                }
                const piatti = p.piatti.flatMap((id) => ricetta(id) ?? [])
                return (
                  <button key={p.momento} className="pasto" onClick={() => apriPasto(p)}>
                    <Icona nome={p.momento} lato={18} />
                    <span className="nome"><span className="solo-voce">{p.momento}: </span>{piatti.map((r, n) => <span key={r.id} className={r.mia ? 'piatto mia' : 'piatto'}>{r.nome}{senzaGlutine && problemiGlutine(r) && <SegnoGlutine r={r} />}{n > 0 && n < piatti.length - 1 && ', '}{n === 0 && piatti.length > 1 && <span className="solo-voce">, </span>}</span>)}</span>
                    <small>{p.fisso && <Icona nome="blocca" lato={14} />}{p.fisso && <span className="solo-voce">bloccato, </span>}{durata(minutiPasto(p))}</small>
                  </button>
                )
              })}</div>
            </section>
          )
        })}
      </div>

      {prima.length > 0 && (
        <details className="carta apri">
          <summary><Icona nome="tempo" lato={22} /><span className="nome">Da pensare prima</span><small>{prima.length}</small><Icona nome="avanti" lato={18} tratto={2} /></summary>
          <ul>{prima.map(({ p, r }) => <li key={`${p.giorno}${p.momento}${r!.id}`}><strong>{GIORNI[p.giorno]}, {p.momento}:</strong> {r!.prima} ({r!.nome})</li>)}</ul>
        </details>
      )}
      <AzioniSettimana key={salvataggio.attuale?.id} {...salvataggio} settimana={settimana} mese={mese} vuoti={mancanti.length > 0} impedito={impedito} ricrea={crea} />

      {altro && (
        <Foglio titolo="Il menù" chiudi={() => setAltro(false)}>
          <ul className="comandi">
            <Voce a="menu" icona="menu" titolo="I miei menù"><small>{salvataggio.menu.length || ''}</small></Voce>
            <Voce a="valori" icona="piatto" titolo="Valori nutrizionali" />
          </ul>
          <h3>Come nasce</h3>
          <Scelte {...scelte} />
          <p className="nota">Se cambi qualcosa, ricrea il menù per avere piatti nuovi. Dosi e spesa si aggiornano da sole.</p>
        </Foglio>
      )}
    </>
  )
}
