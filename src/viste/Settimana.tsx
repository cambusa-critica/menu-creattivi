import { useState } from 'react'
import { CATEGORIE, GIORNI, MESI, durata, problemiGlutine, ricetta } from '../lib/dati'
import { STRUTTURE, minutiPasto, pastiMancanti, strutturaDi, type Struttura } from '../lib/settimana'
import type { Momento, Pasto, Ritmo, Tempo } from '../lib/tipi'
import { disegno } from '../lib/disegno'
import { Icona, Quadratino } from './Icona'
import { AvvisoGlutine, NonPerCeliaci } from './Glutine'
import { TestataSettimana, type Salvataggio } from './MieiMenu'
import { VotoSettimana } from './Voto'
import type { ReactNode } from 'react'

const TEMPI: [Tempo, string][] = [['no', 'Niente'], ['veloce', 'Veloce'], ['calma', 'Con calma']]
const MOMENTI: Momento[] = ['pranzo', 'cena']

const Lucchetto = ({ chiuso }: { chiuso: boolean }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d={chiuso ? 'M5 7V5a3 3 0 0 1 6 0v2' : 'M5 7V4a3 3 0 0 1 5.8-1'} />
    <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
  </svg>
)

export function VistaSettimana({ settimana, ritmo, setRitmo, mese, setMese, persone, vegetariana, senzaGlutine, prepara, fissa, togli, tolti, rimetti, struttura, contorno, salvataggio, avviso, apri }: {
  settimana: Pasto[]; ritmo: Ritmo; setRitmo: (r: Ritmo) => void; mese: number; setMese: (m: number) => void
  persone: number; vegetariana: boolean; senzaGlutine: boolean; prepara: () => void; fissa: (p: Pasto) => void
  /** toglie un pasto senza toccare gli altri; `rimetti` ne riporta uno */
  togli: (p: Pasto) => void; tolti: Pasto[]; rimetti: (p: Pasto) => void
  struttura: (p: Pasto, s: Struttura) => void; contorno: (p: Pasto) => void
  /** per mettere da parte il menù */
  salvataggio: Salvataggio
  /** che cosa non va bene in un menù appena richiamato */
  avviso?: ReactNode; apri: (id: string, p: Pasto) => void
}) {
  const [ritmoAperto, setRitmoAperto] = useState(settimana.length === 0)
  /** il pasto di cui si sta cambiando la struttura */
  const [cambio, setCambio] = useState('')
  const imposta = (g: number, m: Momento, t: Tempo) => setRitmo(ritmo.map((x, i) => (i === g ? { ...x, [m]: t } : x)))
  const fatta = settimana.length > 0
  const mancanti = fatta ? pastiMancanti(settimana, ritmo) : []
  const nessuno = ritmo.every((g) => g.pranzo === 'no' && g.cena === 'no')
  const impedito = !persone ? <>Prima indica <a href="#famiglia">chi mangia</a>.</> : nessuno ? 'Scegli almeno un pasto in «Quando cucini, e con quanto tempo».' : undefined
  const ricrea = () => { prepara(); setRitmoAperto(false) }
  const prima = settimana.flatMap((p) => p.piatti.map((id) => ({ p, r: ricetta(id) }))).filter((x) => x.r?.prima)

  return (
    <>
      <div className="titolo">
        <h1>Cosa si mangia questa settimana?</h1>
        <p>
          Per <a href="#famiglia">{persone} {persone === 1 ? 'persona' : 'persone'}</a>, con i prodotti di{' '}
          <select aria-label="Mese" value={mese} onChange={(e) => setMese(Number(e.target.value))}>
            {MESI.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select> (<a href="#stagione">quali sono?</a>){senzaGlutine && ', con il filtro glutine'}
        </p>
      </div>

      <details className="ritmo" open={ritmoAperto} onToggle={(e) => setRitmoAperto(e.currentTarget.open)}>
        <summary>Quando cucini, e con quanto tempo</summary>
        <p className="nota">Veloce: ogni piatto pronto in 30 minuti al massimo. Con calma: anche arrosti, lasagne e pizze fatte in casa. Ammolli e lievitazioni non si contano nel tempo: li trovi in «Da pensare prima».</p>
        <div className="righe">
          {GIORNI.map((g, i) => (
            <div className="riga" key={g}>
              <strong>{g}</strong>
              {MOMENTI.map((m) => (
                <label key={m}><span>{m}</span>
                  <select className={`t-${ritmo[i][m]}`} aria-label={`${g}, ${m}`} value={ritmo[i][m]} onChange={(e) => imposta(i, m, e.target.value as Tempo)}>
                    {TEMPI.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
                  </select>
                </label>
              ))}
            </div>
          ))}
        </div>
      </details>

      {fatta
        ? <TestataSettimana key={salvataggio.attuale?.id} {...salvataggio} settimana={settimana} mese={mese} vuoti={mancanti.length > 0} impedito={impedito} ricrea={ricrea} />
        : <div className="azioni"><button className="principale" disabled={!!impedito} onClick={ricrea}><Icona nome="settimana" />Crea il menù della settimana</button>{impedito && <span>{impedito}</span>}</div>}

      {senzaGlutine && <NonPerCeliaci />}
      {avviso || (senzaGlutine && <AvvisoGlutine settimana={settimana} />)}
      {settimana.length > 0 && <VotoSettimana settimana={settimana} vegetariana={vegetariana} mese={mese} />}
      {settimana.length > 0 && <p><a className="con-icona" href="#valori"><Icona nome="piatto" />Valori nutrizionali del giorno e della settimana</a></p>}

      {prima.length > 0 && (
        <aside className="prima">
          <h2><Icona nome="tempo" lato={22} />Da pensare prima</h2>
          <ul>{prima.map(({ p, r }) => <li key={`${p.giorno}${p.momento}${r!.id}`}><strong>{GIORNI[p.giorno]}, {p.momento}:</strong> {r!.prima} ({r!.nome})</li>)}</ul>
        </aside>
      )}

      <div className="giorni">
        {GIORNI.map((g, i) => {
          const pasti = settimana.filter((p) => p.giorno === i)
          const vuoti = mancanti.filter((p) => p.giorno === i)
          return pasti.length + vuoti.length > 0 && (
            <section className="giorno" key={g}>
              <h2>{g}</h2>
              {pasti.map((p) => {
                const chiave = `${p.giorno}-${p.momento}`
                const ora = strutturaDi(p)
                return (
                <article key={p.momento} className={`pasto ${p.tempo}`}>
                  <header>
                    <h3><Icona nome={p.momento} />{p.momento}</h3>
                    <span className="tempo">{durata(minutiPasto(p))}</span>
                    <button className="blocca" aria-pressed={!!p.fisso} aria-label={`Blocca ${p.momento} di ${g}`} onClick={() => fissa(p)}><Lucchetto chiuso={!!p.fisso} />{p.fisso ? 'Bloccato' : 'Blocca'}</button>
                  </header>
                  <ul>
                    {p.piatti.map((id) => {
                      const r = ricetta(id)
                      return r && <li key={id} className={r.mia ? 'mia' : undefined}><button onClick={() => apri(id, p)}><Quadratino nome={disegno(r)} /><span className="nome"><small>{CATEGORIE[r.categoria]}{r.mia && ', ricetta tua'}</small>{r.nome}{senzaGlutine && problemiGlutine(r) && <mark className="no">{problemiGlutine(r)!.contiene.length ? 'con glutine' : 'glutine da controllare'}</mark>}</span></button></li>
                    })}
                  </ul>
                  <div className="struttura">
                    <div className="piede">
                      <button className="cambia" aria-expanded={cambio === chiave} aria-label={`Cambia struttura: ${g}, ${p.momento}`} onClick={() => setCambio(cambio === chiave ? '' : chiave)}><Icona nome="modifica" lato={16} />Cambia struttura</button>
                      <button className="cambia" aria-label={`Togli ${p.momento} di ${g} dal menù`} onClick={() => { togli(p); setCambio('') }}>Togli pasto</button>
                    </div>
                    {cambio === chiave && (
                      <>
                        <div className="tipi">
                          {(Object.keys(STRUTTURE) as Struttura[]).map((s) => (
                            <button key={s} aria-pressed={s === ora} onClick={() => { if (s !== ora) struttura(p, s); setCambio('') }}>{STRUTTURE[s].nome}</button>
                          ))}
                          {!p.piatti.some((id) => ricetta(id)?.categoria === 'contorno') && <button onClick={() => { contorno(p); setCambio('') }}>Aggiungi un contorno</button>}
                        </div>
                        <p className="nota">L’app sceglie i piatti che mancano e blocca il pasto. Poi puoi cambiarli o toglierli aprendoli.</p>
                      </>
                    )}
                  </div>
                </article>
                )
              })}
              {vuoti.map((p) => { const verbo = tolti.some((t) => t.giorno === i && t.momento === p.momento && t.piatti.length) ? 'Rimetti' : 'Aggiungi'; return <p className="vuoto" key={p.momento}><span><strong>{p.momento === 'pranzo' ? 'Pranzo' : 'Cena'}:</strong> niente in programma</span><button className="secondario" aria-label={`${verbo} ${p.momento} di ${g}`} onClick={() => rimetti(p)}>{verbo}</button></p> })}
            </section>
          )
        })}
      </div>
    </>
  )
}
