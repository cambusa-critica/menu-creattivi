import { useRef, useState } from 'react'
import { CATEGORIE, VELOCE, problemiGlutine, tempoRicetta, ricetta, tutteLeRicette, vegetariana as eVegetariana } from '../lib/dati'
import { leggiFile } from '../lib/personali'
import type { Categoria, Personale, Ricetta } from '../lib/tipi'
import { disegno } from '../lib/disegno'
import { NonPerCeliaci } from './Glutine'
import { Icona, Quadratino } from './Icona'
import { APP } from '../lib/nativa'
import { scarica } from '../lib/scarica'

const senzaAccenti = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function VistaRicette({ mese, nomeMese, vegetariana, senzaGlutine, esclusi, personali, scrivi, carica, riammetti, apri }: {
  mese: number; nomeMese: string; vegetariana: boolean; senzaGlutine: boolean; esclusi: string[]; personali: Personale[]; scrivi: () => void; carica: (r: Personale[]) => string; riammetti: (id: string) => void; apri: (id: string) => void
}) {
  const [cerca, setCerca] = useState('')
  const [tempo, setTempo] = useState<'tutte' | 'veloce' | 'calma'>('tutte')
  const [stagione, setStagione] = useState(true)
  const [soloMie, setSoloMie] = useState(false)
  const [esito, setEsito] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const leggi = async (f?: File) => {
    if (!f) return
    const letto = f.size < 5e6 ? leggiFile(await f.text()) : null
    if (!letto || (!letto.ricette.length && !letto.scartate)) return setEsito('Questo file non contiene ricette di Menù CreAttivi.')
    setEsito(`${letto.ricette.length ? carica(letto.ricette) : ''}${letto.scartate ? ` Non leggibili: ${letto.scartate}.` : ''}`.trim())
  }
  const parole = senzaAccenti(cerca).split(/\s+/).filter(Boolean)
  const mie = personali.length
  const solo = soloMie && mie > 0
  const fuori = (r: Ricetta) => !r.mesi.includes(mese)
  // quelle scritte dall'utente non si nascondono per stagione o perché hanno carne: si dice perché l'app non le propone
  const lista = tutteLeRicette().filter((r) => {
    const testo = senzaAccenti(`${r.nome} ${r.ingredienti.map((i) => i.nome).join(' ')}`)
    return r.categoria !== 'pane' && parole.every((p) => testo.includes(p)) && (tempo === 'tutte' || (tempo === 'veloce') === (r.minuti <= VELOCE)) &&
      (r.mia || (!solo && (!stagione || !fuori(r)) && (!vegetariana || eVegetariana(r)) && (!senzaGlutine || !problemiGlutine(r))))
  })
  const glutine = (r: Ricetta) => { const p = senzaGlutine && problemiGlutine(r); return !p ? '' : p.contiene.length ? 'con glutine, ' : 'glutine da controllare, ' }
  const perche = (r: Ricetta) => !r.mia ? '' : glutine(r) ? glutine(r) : vegetariana && !eVegetariana(r) ? (r.ingredienti.some((i) => i.fuoriLista?.carnePesce === null) ? 'carne o pesce da controllare, ' : 'con carne o pesce, ') : fuori(r) ? 'fuori stagione, ' : ''
  const trovateMie = lista.filter((r) => r.mia).length
  return (
    <>
      <div className="titolo">
        <div className="titolo-riga"><h1>Le ricette</h1><button className="secondario" onClick={scrivi}><Icona nome="modifica" />Scrivi una ricetta</button></div>
        <p>{lista.length} {lista.length === 1 ? 'ricetta' : 'ricette'}{trovateMie > 0 && trovateMie < lista.length && `, di cui ${trovateMie} ${trovateMie === 1 ? 'tua' : 'tue'}`}{senzaGlutine && '. Con il filtro glutine'}</p>
      </div>
      {senzaGlutine && <NonPerCeliaci />}
      <div className="filtri">
        <input type="search" placeholder="Piatto o ingrediente" aria-label="Cerca un piatto o un ingrediente" value={cerca} onChange={(e) => setCerca(e.target.value)} />
        <select aria-label="Tempo" value={tempo} onChange={(e) => setTempo(e.target.value as typeof tempo)}>
          <option value="tutte">Qualsiasi tempo</option><option value="veloce">Fino a 30 minuti</option><option value="calma">Con calma</option>
        </select>
        <label className="scelta"><input type="checkbox" checked={stagione} onChange={(e) => setStagione(e.target.checked)} />Solo di stagione ({nomeMese})</label>
        {mie > 0 && <label className="scelta"><input type="checkbox" checked={solo} onChange={(e) => setSoloMie(e.target.checked)} />Solo le mie ({mie})</label>}
      </div>
      <p><a className="con-icona" href="#stagione"><Icona nome="verdura" />Frutta e verdura di stagione</a></p>
      {!lista.length && <p>Nessun piatto con questi filtri. Prova a togliere «{solo ? 'Solo le mie' : 'Solo di stagione'}». Se manca, puoi scriverlo tu.</p>}
      {(['piatto_unico', 'primo', 'secondo', 'contorno', 'base', 'dolce'] as Categoria[]).map((c) => {
        const qui = lista.filter((r) => r.categoria === c).sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
        return qui.length > 0 && (
          <section className="ricettario" key={c}><h2>{CATEGORIE[c]}</h2>
            <ul>{qui.map((r) => <li key={r.id} className={r.mia ? 'mia' : undefined}><button onClick={() => apri(r.id)}><Quadratino nome={disegno(r)} /><span className="nome">{r.nome}{r.mia && <mark className="tua">tua</mark>}{!APP && r.daRivedere && <mark>da rivedere</mark>}</span><small>{perche(r)}{tempoRicetta(r)}</small></button></li>)}</ul>
          </section>
        )
      })}
      {esclusi.length > 0 && (
        <section className="ricettario"><h2>Non le proponiamo più</h2>
          <ul>{esclusi.map((id) => <li key={id}><button onClick={() => riammetti(id)}><span>{ricetta(id)?.nome ?? id}</span><small>Riammetti</small></button></li>)}</ul>
        </section>
      )}
      <section className="ricettario mie">
        <h2>Conserva o sposta le tue ricette</h2>
        <p>{mie > 0 ? `Le tue ricette sono già salvate, ma solo su questo dispositivo. Per averle anche su un altro, o per non perderle se ${APP ? 'cambi telefono o disinstalli l’app' : 'cancelli i dati del browser'}, salvale in un file e caricalo dove ti serve.` : 'Se hai salvato le tue ricette in un file da un altro dispositivo, puoi caricarlo qui.'}</p>
        <div className="azioni">
          {mie > 0 && <button className="secondario" onClick={() => scarica(personali, 'ricette-menu-creattivi')}>Salva tutte in un file</button>}
          <button className="secondario" onClick={() => file.current?.click()}>Carica da un file</button>
          <input ref={file} type="file" accept=".json,application/json,application/octet-stream,text/plain" hidden onChange={(e) => { void leggi(e.target.files?.[0]); e.target.value = '' }} />
          <span role="status">{esito}</span>
        </div>
      </section>
    </>
  )
}
