import { useState } from 'react'
import { CATEGORIE, RICETTE, VELOCE, tempoRicetta, ricetta, vegetariana as eVegetariana } from '../lib/dati'
import type { Categoria } from '../lib/tipi'

const senzaAccenti = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function VistaRicette({ mese, nomeMese, vegetariana, esclusi, riammetti, apri }: {
  mese: number; nomeMese: string; vegetariana: boolean; esclusi: string[]; riammetti: (id: string) => void; apri: (id: string) => void
}) {
  const [cerca, setCerca] = useState('')
  const [tempo, setTempo] = useState<'tutte' | 'veloce' | 'calma'>('tutte')
  const [stagione, setStagione] = useState(true)
  const parole = senzaAccenti(cerca).split(/\s+/).filter(Boolean)
  const lista = RICETTE.filter((r) => {
    const testo = senzaAccenti(`${r.nome} ${r.ingredienti.map((i) => i.nome).join(' ')}`)
    return r.categoria !== 'pane' && parole.every((p) => testo.includes(p)) && (!stagione || r.mesi.includes(mese)) &&
      (!vegetariana || eVegetariana(r)) && (tempo === 'tutte' || (tempo === 'veloce') === (r.minuti <= VELOCE))
  })
  return (
    <>
      <div className="titolo"><h1>Le ricette</h1><p>{lista.length} {lista.length === 1 ? 'ricetta' : 'ricette'}{vegetariana && ' senza carne e pesce'}</p></div>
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
