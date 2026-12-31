import { useEffect, useRef, useState } from 'react'
import { CATEGORIE, GIORNI, allergeni, ingredientiPer, nonControllati, problemiGlutine, rischioGlutine, tempoRicetta, ricetta } from '../lib/dati'
import { doseFamiglia, quanti, scriviDose } from '../lib/famiglia'
import { conStagione } from '../lib/gruppi'
import { EMAIL, daCondividere, linkTelegram, linkWhatsApp, mailProposta } from '../lib/personali'
import { disegno } from '../lib/disegno'
import { NonPerCeliaci } from './Glutine'
import { ValoriNutrizionali } from './Valori'
import { Icona, Quadratino } from './Icona'
import { APP, condividiTesto } from '../lib/nativa'
import { scarica } from '../lib/scarica'
import type { Famiglia, Pasto, Personale, Ricetta } from '../lib/tipi'

export function SchedaRicetta({ inMenu, id, salvata, famiglia, altre, usate, pasti, personale, cambia, cercaAltro, ultimo, togli, metti, modifica, cancella, escludi, chiudi }: {
  /** in quanti menù salvati si trova */
  inMenu: number; id: string; salvata?: boolean; famiglia: Famiglia; altre: Ricetta[]; usate: string[]; pasti: Pasto[]; personale?: Personale; cambia: (id: string) => void; /** sceglie il sostituto fra tutte le ricette */ cercaAltro?: () => void; togli?: () => void; /** è l'unico piatto del pasto */ ultimo?: boolean; metti: (p: Pasto) => void
  modifica: () => void; cancella: () => void; escludi: () => void; chiudi: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal() }, [])
  const [dove, setDove] = useState(0)
  const [copiata, setCopiata] = useState('')
  const [scelte, setScelte] = useState(false)
  /** Sul telefono si apre il menù del sistema; sul computer, o se non c'è, si sceglie qui. */
  const condividi = async (p: Personale) => {
    if (APP) { const { title, text } = daCondividere(p); if (!(await condividiTesto(text, title))) setScelte(true); return }
    if (!navigator.share || !matchMedia('(pointer: coarse)').matches) return setScelte(!scelte)
    try { await navigator.share(daCondividere(p)) } catch (e) { if ((e as Error).name !== 'AbortError') setScelte(true) }
  }
  const copia = async (p: Personale) => {
    try { await navigator.clipboard.writeText(daCondividere(p).text); setCopiata('Copiato.') } catch { setCopiata('Non è stato possibile copiare.') }
  }
  const r = ricetta(id)
  if (!r) return null
  const voci = ingredientiPer(r, famiglia)
  const all = allergeni(voci)
  const nuove = altre.filter((a) => !usate.includes(a.id))
  const aCaso = nuove.length ? nuove : altre
  const ignoti = nonControllati(voci)
  const n = quanti(famiglia)
  const sg = !!famiglia.senzaGlutine
  const glutine = sg ? problemiGlutine(r) : null
  const nomeVoce = (i: (typeof voci)[number]) => <span>{i.nome}{i.facoltativo && ' (a piacere)'}{sg && rischioGlutine(i.nome) && <small className="scritta">Solo con la scritta «senza glutine»</small>}</span>
  return (
    <dialog ref={ref} aria-labelledby="nome-piatto" onClose={chiudi} onClick={(e) => { if (e.target === ref.current) chiudi() }}>
      <div className={r.mia ? 'scheda mia' : 'scheda'}>
        <div className="testa">
          <Quadratino nome={disegno(r)} grande />
          <div>
            <h2 id="nome-piatto">{r.nome}</h2>
            <p className="dati">{CATEGORIE[r.categoria]}{r.minuti > 0 && `, ${tempoRicetta(r)}`}{r.forno && ', serve il forno'}</p>
          </div>
          <button className="tondo" onClick={chiudi}><Icona nome="togli" tratto={2.2} /><span className="solo-voce">Chiudi</span></button>
        </div>
        {salvata && <p className="salvata" role="status"><strong>Ricetta salvata.</strong> La trovi nella pagina Ricette insieme alle altre, alla voce «{CATEGORIE[r.categoria]}», segnata in viola.</p>}
        {salvata === false && personale && (
          <div className="avviso" role="alert"><p><strong>Ricetta non salvata:</strong> la memoria del dispositivo è piena o bloccata. Se chiudi l’app si perde. Mettila in un file, che poi potrai ricaricare dalla pagina Ricette.</p>
            <button className="secondario" onClick={() => scarica([personale], id.replace(/^mia-/, 'ricetta-'))}>Salva in un file</button></div>
        )}
        {r.mia && <p className="tua">Ricetta tua, non controllata dal team</p>}
        {glutine && <p className="avviso" role="alert"><strong>{glutine.contiene.length ? 'Non va bene per chi evita il glutine.' : 'Glutine da controllare.'}</strong>{glutine.contiene.length > 0 && ` Contiene glutine: ${glutine.contiene.join(', ')}.`}{glutine.ignoti.length > 0 && ` L’app non sa se contengono glutine: ${glutine.ignoti.join(', ')}.`}</p>}
        {sg && !glutine && <NonPerCeliaci />}
        {r.nota && <p className="avviso">{r.nota}</p>}
        {r.prima && <p className="avviso">{r.prima}</p>}
        <h3>Per {r.resa ?? `${n} ${n === 1 ? 'persona' : 'persone'}`}</h3>
        <ul className="ingredienti">{voci.filter((i) => !i.fuoriLista).map((i) => <li key={`${i.nome}${i.unita}`}>{nomeVoce(i)}<b>{scriviDose(r.resa ? i.dose : doseFamiglia(i.dose, i.unita, i.nome, famiglia, i.cresceMeno), i.unita)}</b></li>)}</ul>
        {voci.some((i) => i.fuoriLista) && (
          <><h3>Aggiunte alla spesa</h3>
            <ul className="ingredienti">{voci.filter((i) => i.fuoriLista).map((i) => <li key={i.nome}><span>{i.nome}</span><b>{scriviDose(r.resa ? i.dose : doseFamiglia(i.dose, i.unita, i.nome, famiglia, i.cresceMeno), i.unita)}</b></li>)}</ul></>
        )}
        {r.mia && !r.mesi.length && <p className="avviso"><strong>Mai di stagione tutta insieme:</strong> {conStagione(r.ingredienti).join(', ')}. L’app non la propone da sola.</p>}
        {r.testo && <><h3>Come si fa</h3><p>{r.testo}</p></>}
        {sg && !glutine && <p className="nota">Pane, pan grattato, pasta e farina, anche dove il testo non lo ripete, vanno intesi senza glutine.{voci.some((i) => i.nome === 'farina senza glutine') && ' La farina senza glutine assorbe in modo diverso: regola i liquidi.'} I prodotti senza glutine possono contenere altri allergeni, come latte, uova, soia e lupini.</p>}
        {ignoti.length > 0 && <p className="avviso"><strong>Allergeni non controllati:</strong> {ignoti.join(', ')}. L’app non conosce questi ingredienti: leggi l’etichetta.</p>}
        {r.notaStagione && <p className="nota">{r.notaStagione}</p>}
        <p className="nota">{all.length ? `Allergeni negli ingredienti: ${all.join(', ').replaceAll('_', ' ')}.` : ignoti.length ? 'Nessun allergene segnalato negli altri ingredienti.' : 'Nessun allergene segnalato negli ingredienti.'} Controlla sempre le etichette.</p>
        <ValoriNutrizionali r={r} famiglia={famiglia} />
        {!APP && r.daRivedere && <p className="avviso"><strong>Ricetta da rivedere.</strong> {r.daRivedere}</p>}
        {pasti.length > 0 && !r.resa && r.categoria !== 'pane' && (
          <div className="metti">
            <h3>Mettila nella settimana</h3>
            <select aria-label="Pasto" value={dove} onChange={(e) => setDove(Number(e.target.value))}>{pasti.map((p, i) => <option key={i} value={i}>{GIORNI[p.giorno]}, {p.momento}</option>)}</select>
            <button className="principale" onClick={() => metti(pasti[dove])}><Icona nome="settimana" />Metti</button>
            <p className="nota">Prende il posto del piatto uguale per tipo e blocca il pasto.</p>
          </div>
        )}
        {personale && (
          <>
            <div className="azioni">
              <button className="secondario" aria-expanded={scelte || undefined} onClick={() => void condividi(personale)}><Icona nome="condividi" />Condividi</button>
              <button className="secondario" onClick={modifica}><Icona nome="modifica" />Modifica</button>
              <button className="testo" onClick={() => { if (confirm(`Cancellare «${personale.nome}»? Non si può annullare.${inMenu ? ` Sparirà anche ${inMenu === 1 ? 'da un menù salvato' : `da ${inMenu} menù salvati`}.` : ''}`)) cancella() }}>Cancella</button>
            </div>
            {scelte && (
              <div className="azioni condividi">
                <a className="secondario" href={linkWhatsApp(personale)} target="_blank" rel="noreferrer">WhatsApp</a>
                <a className="secondario" href={linkTelegram(personale)} target="_blank" rel="noreferrer">Telegram</a>
                <button className="secondario" onClick={() => void copia(personale)}>Copia il testo</button><span role="status">{copiata}</span>
              </div>
            )}
            <div className="tua-azioni">
              <h3>Se vuoi, proponila a tutti</h3>
              <p>Tu puoi già usarla così. Se vuoi che entri nell’app anche per gli altri, mandala al team, che la prova e la controlla. Si apre una mail già scritta, da rileggere prima di inviare.</p>
              {personale.testo
                ? <><div className="azioni"><a className="secondario" href={mailProposta(personale)}>Manda al team</a></div>
                    <p className="nota">Se la mail non si apre, usa «Condividi» e manda il testo a {EMAIL}.</p></>
                : <p className="nota">Prima aggiungi come si fa.</p>}
              <p className="nota">Se entra nell’app viene pubblicata con la licenza delle altre ricette (CC BY-NC-SA 4.0).</p>
            </div>
          </>
        )}
        {(altre.length > 0 || togli) && (
          <section className="sostituisci"><h3>Cambia questo piatto</h3>
            <div className="azioni due">
              {altre.length > 0 && <button className="principale" onClick={() => cambia(aCaso[Math.floor(Math.random() * aCaso.length)].id)}>Cambia a caso</button>}
              {togli && <button className="secondario" onClick={togli}>{ultimo ? 'Togli il pasto' : 'Togli dal pasto'}</button>}
            </div>
            {altre.length > 0 && <p>Oppure tocca un piatto da mettere al posto di «{r.nome}»:</p>}
            {altre.length > 0 && <ul className="altre">{altre.map((a) => <li key={a.id}><button onClick={() => cambia(a.id)}><span>{a.nome}{a.mia && <mark className="tua">tua</mark>}</span><small>{tempoRicetta(a)}</small></button></li>)}</ul>}
            {cercaAltro && <button className="secondario" onClick={cercaAltro}><Icona nome="cerca" />Cerca fra tutte le ricette</button>}
          </section>
        )}
        {r.categoria !== 'pane' && !r.resa && !r.mia && <button className="testo" onClick={escludi}>Non ci piace: non proporlo più</button>}
      </div>
    </dialog>
  )
}
