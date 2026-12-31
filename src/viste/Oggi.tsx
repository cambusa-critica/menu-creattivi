import { useEffect, useState, type ReactNode } from 'react'
import { CATEGORIE, GIORNI, MESI, durata, ricetta } from '../lib/dati'
import { chiMangia } from '../lib/parole'
import { minutiPasto } from '../lib/settimana'
import type { Pasto } from '../lib/tipi'
import { Scelte, Titolo, Voce, type DatiScelte } from './Comuni'
import { NonPerCeliaci } from './Glutine'
import { Icona } from './Icona'
import { Piatti } from './Pasto'

/** La data di oggi: si ricontrolla quando si torna all'app, che sul telefono resta aperta per giorni. */
function useOggi() {
  const [oggi, setOggi] = useState(() => new Date())
  useEffect(() => {
    const torna = () => { if (!document.hidden) setOggi(new Date()) }
    document.addEventListener('visibilitychange', torna)
    return () => document.removeEventListener('visibilitychange', torna)
  }, [])
  return oggi
}
/** 0 = lunedì, come nel menù */
export const giornoDi = (d: Date) => (d.getDay() + 6) % 7

const nomi = (p: Pasto) => p.piatti.flatMap((id) => ricetta(id) ?? [])

export function VistaOggi({ settimana, daPrendere, scelte, impedito, crea, apri, apriPasto }: {
  settimana: Pasto[]; daPrendere: number; scelte: DatiScelte; /** perché non si può creare il menù */ impedito?: ReactNode; crea: () => void
  apri: (id: string, p: Pasto) => void; apriPasto: (p: Pasto) => void
}) {
  const data = useOggi()
  const oggi = giornoDi(data)
  if (!settimana.length) return (
    <div className="benvenuto">
      <img src="./logo.svg" alt="" width="84" height="84" />
      <h1>Cosa si mangia questa settimana?</h1>
      <p>Menù di stagione per casa tua, con la lista della spesa già pronta.</p>
      <Scelte {...scelte} />
      {scelte.famiglia.senzaGlutine && <NonPerCeliaci />}
      <button className="principale" disabled={!!impedito} onClick={crea}>Crea il menù</button>
      <p className="nota">{impedito ?? 'Si può cambiare tutto anche dopo.'}</p>
    </div>
  )
  const del = (g: number) => settimana.filter((p) => p.giorno === g).sort((a, b) => (a.momento === b.momento ? 0 : a.momento === 'pranzo' ? -1 : 1))
  const domani = (oggi + 1) % 7
  const prima = [...del(oggi), ...del(domani)].flatMap((p) => nomi(p).filter((r) => r.prima).map((r) => ({ p, r })))
  const prossimi = [1, 2, 3, 4, 5, 6].flatMap((n) => del((oggi + n) % 7)).slice(0, 2)
  return (
    <>
      <Titolo titolo={GIORNI[oggi]} azione={<img className="solo-telefono" src="./logo.svg" alt="" width="44" height="44" />}><p>{data.getDate()} {MESI[data.getMonth()]}</p></Titolo>
      {scelte.famiglia.senzaGlutine && <NonPerCeliaci />}
      {del(oggi).map((p) => (
        <section className="adesso" key={p.momento}>
          <h2><Icona nome={p.momento} lato={20} />{p.momento === 'cena' ? 'Stasera' : 'A pranzo'}<small>{durata(minutiPasto(p))}</small></h2>
          <Piatti pasto={p} apri={apri} dopo={(r) => <small>{CATEGORIE[r.categoria].toLowerCase()}</small>} senzaGlutine={!!scelte.famiglia.senzaGlutine} />
        </section>
      ))}
      {!del(oggi).length && <p className="carta vuota">Per oggi non c’è niente in programma.</p>}
      {prima.length > 0 && (
        <aside className="prima">{prima.map(({ p, r }) => <p key={`${p.giorno}${p.momento}${r.id}`}><strong>Per {p.giorno === oggi ? 'oggi' : 'domani'}, {r.nome}</strong>{r.prima}</p>)}</aside>
      )}
      {prossimi.length > 0 && (
        <section className="gruppo"><h2>Prossimi giorni</h2>
          <ul className="carta">{prossimi.map((p) => (
            <li key={`${p.giorno}${p.momento}`}><button className="voce" onClick={() => apriPasto(p)}><small className="quando">{GIORNI[p.giorno]}{p.momento === 'pranzo' && ', pranzo'}</small><span className="nome">{nomi(p)[0]?.nome}</span><Icona nome="avanti" lato={18} tratto={2} /></button></li>
          ))}</ul>
        </section>
      )}
      <ul className="carta">
        <Voce a="spesa" icona="spesa" titolo="Lista della spesa"><small>{daPrendere ? `${daPrendere} da prendere` : 'presa tutta'}</small></Voce>
        <Voce a="famiglia" icona="famiglia" titolo="Chi mangia"><small>{chiMangia(scelte.famiglia)}</small></Voce>
        <Voce a="stagione" icona="verdura" titolo="Frutta e verdura di stagione" />
      </ul>
    </>
  )
}
