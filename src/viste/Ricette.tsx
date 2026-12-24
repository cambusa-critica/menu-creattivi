import { useRef, useState } from 'react'
import { CATEGORIE, RICETTE, VELOCE, tempoRicetta, ricetta, vegetariana as eVegetariana } from '../lib/dati'
import { leggiFile } from '../lib/personali'
import type { Categoria, Personale } from '../lib/tipi'
import { scarica } from '../lib/scarica'

const senzaAccenti = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function VistaRicette({ mese, nomeMese, vegetariana, esclusi, personali, scrivi, carica, riammetti, apri }: {
  mese: number; nomeMese: string; vegetariana: boolean; esclusi: string[]; personali: Personale[]; scrivi: () => void; carica: (r: Personale[]) => string; riammetti: (id: string) => void; apri: (id: string) => void
}) {
  const [cerca, setCerca] = useState('')
  const [tempo, setTempo] = useState<'tutte' | 'veloce' | 'calma'>('tutte')
  const [stagione, setStagione] = useState(true)
  const [esito, setEsito] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const leggi = async (f?: File) => {
    if (!f) return
    const letto = f.size < 5e6 ? leggiFile(await f.text()) : null
    if (!letto || (!letto.ricette.length && !letto.scartate)) return setEsito('Questo file non contiene ricette di Menù CreAttivi.')
    setEsito(`${letto.ricette.length ? carica(letto.ricette) : ''}${letto.scartate ? ` Non leggibili: ${letto.scartate}.` : ''}`.trim())
  }
  const parole = senzaAccenti(cerca).split(/\s+/).filter(Boolean)
  const lista = RICETTE.filter((r) => {
    const testo = senzaAccenti(`${r.nome} ${r.ingredienti.map((i) => i.nome).join(' ')}`)
    return r.categoria !== 'pane' && parole.every((p) => testo.includes(p)) && (!stagione || r.mesi.includes(mese)) &&
      (!vegetariana || eVegetariana(r)) && (tempo === 'tutte' || (tempo === 'veloce') === (r.minuti <= VELOCE))
  })
  return (
    <>
      <div className="titolo"><h1>Le ricette</h1><p>{lista.length} {lista.length === 1 ? 'ricetta' : 'ricette'}{vegetariana && ' senza carne e pesce'}</p></div>
      <section className="ricettario mie">
        <h2>Le tue ricette</h2>
        {personali.length === 0
          ? <p>Hai un piatto di casa che qui manca? Scrivilo: entra nel menù, nella spesa e nel voto della settimana.</p>
          : <ul>{[...personali].sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((p) => { const r = ricetta(p.id); return r && <li key={p.id}><button onClick={() => apri(p.id)}><span>{r.nome}</span><small>{CATEGORIE[r.categoria]}, {tempoRicetta(r)}</small></button></li> })}</ul>}
        <div className="azioni">
          <button className="principale" onClick={scrivi}>Scrivi una ricetta</button>
          {personali.length > 0 && <button className="secondario" onClick={() => scarica(personali, 'ricette-menu-creattivi')}>Salva tutte in un file</button>}
          <button className="secondario" onClick={() => file.current?.click()}>Carica da un file</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void leggi(e.target.files?.[0]); e.target.value = '' }} />
          <span role="status">{esito}</span>
        </div>
        {personali.length > 0 && <p className="nota">Le tue ricette sono già salvate, ma solo su questo dispositivo. Per averle anche su un altro, o per non perderle se cancelli i dati del browser, salvale in un file e caricalo dove ti serve.</p>}
      </section>
      <div className="filtri">
        <input type="search" placeholder="Piatto o ingrediente" aria-label="Cerca un piatto o un ingrediente" value={cerca} onChange={(e) => setCerca(e.target.value)} />
        <select aria-label="Tempo" value={tempo} onChange={(e) => setTempo(e.target.value as typeof tempo)}>
          <option value="tutte">Qualsiasi tempo</option><option value="veloce">Fino a 30 minuti</option><option value="calma">Con calma</option>
        </select>
        <label className="scelta"><input type="checkbox" checked={stagione} onChange={(e) => setStagione(e.target.checked)} />Solo di stagione ({nomeMese})</label>
      </div>
      {!lista.length && <p>Nessun piatto con questi filtri. Prova a togliere «Solo di stagione».</p>}
      {(['piatto_unico', 'primo', 'secondo', 'contorno', 'base', 'dolce'] as Categoria[]).map((c) => {
        const qui = lista.filter((r) => r.categoria === c).sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
        return qui.length > 0 && (
          <section className="ricettario" key={c}><h2>{CATEGORIE[c]}</h2>
            <ul>{qui.map((r) => <li key={r.id}><button onClick={() => apri(r.id)}><span>{r.nome}{r.daRivedere && <mark>da rivedere</mark>}</span><small>{tempoRicetta(r)}</small></button></li>)}</ul>
          </section>
        )
      })}
      {esclusi.length > 0 && (
        <section className="ricettario"><h2>Non le proponiamo più</h2>
          <ul>{esclusi.map((id) => <li key={id}><button onClick={() => riammetti(id)}><span>{ricetta(id)?.nome ?? id}</span><small>Riammetti</small></button></li>)}</ul>
        </section>
      )}
    </>
  )
}
