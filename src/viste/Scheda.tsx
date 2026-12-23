import { useEffect, useRef } from 'react'
import { CATEGORIE, allergeni, ingredientiPer, tempoRicetta, ricetta } from '../lib/dati'
import { doseFamiglia, quanti, scriviDose } from '../lib/famiglia'
import type { Famiglia, Ricetta } from '../lib/tipi'

export function SchedaRicetta({ id, famiglia, altre, cambia, escludi, chiudi }: {
  id: string; famiglia: Famiglia; altre: Ricetta[]; cambia: (id: string) => void; escludi: () => void; chiudi: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal() }, [])
  const r = ricetta(id)
  if (!r) return null
  const voci = ingredientiPer(r, famiglia)
  const all = allergeni(voci)
  const n = quanti(famiglia)
  return (
    <dialog ref={ref} aria-labelledby="nome-piatto" onClose={chiudi} onClick={(e) => { if (e.target === ref.current) chiudi() }}>
      <div className="scheda">
        <button className="chiudi" onClick={chiudi}>Chiudi</button>
        <h2 id="nome-piatto">{r.nome}</h2>
        <p className="dati">{CATEGORIE[r.categoria]}{r.minuti > 0 && `, ${tempoRicetta(r)}`}{r.forno && ', serve il forno'}</p>
        {r.nota && <p className="avviso">{r.nota}</p>}
        {r.prima && <p className="avviso">{r.prima}</p>}
        <h3>Per {r.resa ?? `${n} ${n === 1 ? 'persona' : 'persone'}`}</h3>
        <ul className="ingredienti">{voci.map((i) => <li key={i.nome}><span>{i.nome}{i.facoltativo && ' (a piacere)'}</span><b>{scriviDose(r.resa ? i.dose : doseFamiglia(i.dose, i.unita, i.nome, famiglia), i.unita)}</b></li>)}</ul>
        {r.testo && <><h3>Come si fa</h3><p>{r.testo}</p></>}
        {r.notaStagione && <p className="nota">{r.notaStagione}</p>}
        <p className="nota">{all.length ? `Allergeni negli ingredienti: ${all.join(', ').replaceAll('_', ' ')}.` : 'Nessun allergene segnalato negli ingredienti.'} Controlla sempre le etichette.</p>
        {r.daRivedere && <p className="avviso"><strong>Ricetta da rivedere.</strong> {r.daRivedere}</p>}
        {altre.length > 0 && (
          <><h3>Oppure</h3>
            <button className="principale" onClick={() => cambia(altre[Math.floor(Math.random() * altre.length)].id)}>Cambia a caso</button>
            <ul className="altre">{altre.map((a) => <li key={a.id}><button onClick={() => cambia(a.id)}><span>{a.nome}</span><small>{tempoRicetta(a)}</small></button></li>)}</ul></>
        )}
        {r.categoria !== 'pane' && !r.resa && <button className="testo" onClick={escludi}>Non ci piace: non proporlo più</button>}
      </div>
    </dialog>
  )
}
