import { useEffect, useRef, useState } from 'react'
import { CATEGORIE, GIORNI, allergeni, ingredientiPer, nonControllati, tempoRicetta, ricetta } from '../lib/dati'
import { doseFamiglia, quanti, scriviDose } from '../lib/famiglia'
import { conStagione } from '../lib/gruppi'
import { mailProposta, testoProposta } from '../lib/personali'
import { scarica } from '../lib/scarica'
import type { Famiglia, Pasto, Personale, Ricetta } from '../lib/tipi'

export function SchedaRicetta({ id, famiglia, altre, usate, pasti, personale, cambia, metti, modifica, cancella, escludi, chiudi }: {
  id: string; famiglia: Famiglia; altre: Ricetta[]; usate: string[]; pasti: Pasto[]; personale?: Personale; cambia: (id: string) => void; metti: (p: Pasto) => void
  modifica: () => void; cancella: () => void; escludi: () => void; chiudi: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal() }, [])
  const [dove, setDove] = useState(0)
  const [copiata, setCopiata] = useState('')
  const r = ricetta(id)
  if (!r) return null
  const voci = ingredientiPer(r, famiglia)
  const all = allergeni(voci)
  const nuove = altre.filter((a) => !usate.includes(a.id))
  const aCaso = nuove.length ? nuove : altre
  const ignoti = nonControllati(voci)
  const n = quanti(famiglia)
  return (
    <dialog ref={ref} aria-labelledby="nome-piatto" onClose={chiudi} onClick={(e) => { if (e.target === ref.current) chiudi() }}>
      <div className={r.mia ? 'scheda mia' : 'scheda'}>
        <button className="chiudi" onClick={chiudi}>Chiudi</button>
        <h2 id="nome-piatto">{r.nome}</h2>
        <p className="dati">{CATEGORIE[r.categoria]}{r.minuti > 0 && `, ${tempoRicetta(r)}`}{r.forno && ', serve il forno'}</p>
        {r.mia && <p className="tua">Ricetta tua, non controllata dal team</p>}
        {r.nota && <p className="avviso">{r.nota}</p>}
        {r.prima && <p className="avviso">{r.prima}</p>}
        <h3>Per {r.resa ?? `${n} ${n === 1 ? 'persona' : 'persone'}`}</h3>
        <ul className="ingredienti">{voci.filter((i) => !i.fuoriLista).map((i) => <li key={i.nome}><span>{i.nome}{i.facoltativo && ' (a piacere)'}</span><b>{scriviDose(r.resa ? i.dose : doseFamiglia(i.dose, i.unita, i.nome, famiglia), i.unita)}</b></li>)}</ul>
        {voci.some((i) => i.fuoriLista) && (
          <><h3>Aggiunte alla spesa</h3>
            <ul className="ingredienti">{voci.filter((i) => i.fuoriLista).map((i) => <li key={i.nome}><span>{i.nome}</span><b>{scriviDose(r.resa ? i.dose : doseFamiglia(i.dose, i.unita, i.nome, famiglia), i.unita)}</b></li>)}</ul></>
        )}
        {r.mia && !r.mesi.length && <p className="avviso"><strong>Mai di stagione tutta insieme:</strong> {conStagione(r.ingredienti).join(', ')}. L’app non la propone da sola.</p>}
        {r.testo && <><h3>Come si fa</h3><p>{r.testo}</p></>}
        {ignoti.length > 0 && <p className="avviso"><strong>Allergeni non controllati:</strong> {ignoti.join(', ')}. L’app non conosce questi ingredienti: leggi l’etichetta.</p>}
        {r.notaStagione && <p className="nota">{r.notaStagione}</p>}
        <p className="nota">{all.length ? `Allergeni negli ingredienti: ${all.join(', ').replaceAll('_', ' ')}.` : ignoti.length ? 'Nessun allergene segnalato negli altri ingredienti.' : 'Nessun allergene segnalato negli ingredienti.'} Controlla sempre le etichette.</p>
        {r.daRivedere && <p className="avviso"><strong>Ricetta da rivedere.</strong> {r.daRivedere}</p>}
        {pasti.length > 0 && !r.resa && r.categoria !== 'pane' && (
          <div className="metti">
            <h3>Mettila nella settimana</h3>
            <select aria-label="Pasto" value={dove} onChange={(e) => setDove(Number(e.target.value))}>{pasti.map((p, i) => <option key={i} value={i}>{GIORNI[p.giorno]}, {p.momento}</option>)}</select>
            <button className="principale" onClick={() => metti(pasti[dove])}>Metti</button>
            <p className="nota">Prende il posto del piatto uguale per tipo e blocca il pasto.</p>
          </div>
        )}
        {personale && (
          <div className="tua-azioni">
            <h3>Vuoi proporla a tutti?</h3>
            <p>Mandala al team: la prova, la controlla e, se va bene, la mette nell’app per tutti. Si apre una mail già scritta, che puoi rileggere prima di inviare.</p>
            {personale.testo
              ? <div className="azioni"><a className="principale" href={mailProposta(personale)}>Manda al team</a>
                  <button className="secondario" onClick={async () => { try { await navigator.clipboard.writeText(testoProposta(personale)); setCopiata('Copiata.') } catch { setCopiata('Il browser non permette di copiare.') } }}>Copia il testo</button><span role="status">{copiata}</span></div>
              : <p className="nota">Prima aggiungi come si fa.</p>}
            <p className="nota">Se entra nell’app viene pubblicata con la licenza delle altre ricette (CC BY-NC-SA 4.0).</p>
            <div className="azioni">
              <button className="secondario" onClick={modifica}>Modifica</button>
              <button className="secondario" onClick={() => scarica([personale], id.replace(/^mia-/, 'ricetta-'))}>Salva in un file</button>
              <button className="testo" onClick={() => { if (confirm(`Cancellare «${personale.nome}»? Non si può annullare.`)) cancella() }}>Cancella</button>
            </div>
          </div>
        )}
        {altre.length > 0 && (
          <><h3>Oppure</h3>
            <button className="principale" onClick={() => cambia(aCaso[Math.floor(Math.random() * aCaso.length)].id)}>Cambia a caso</button>
            <ul className="altre">{altre.map((a) => <li key={a.id}><button onClick={() => cambia(a.id)}><span>{a.nome}{a.mia && <mark className="tua">tua</mark>}</span><small>{tempoRicetta(a)}</small></button></li>)}</ul></>
        )}
        {r.categoria !== 'pane' && !r.resa && !r.mia && <button className="testo" onClick={escludi}>Non ci piace: non proporlo più</button>}
      </div>
    </dialog>
  )
}
