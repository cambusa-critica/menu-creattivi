import { useRef, useState } from 'react'
import { VELOCE, problemiGlutine, tempoRicetta, ricetta, tutteLeRicette, vegetariana as eVegetariana } from '../lib/dati'
import { leggiFile } from '../lib/personali'
import type { Categoria, Personale, Ricetta } from '../lib/tipi'
import { disegno } from '../lib/disegno'
import { NonPerCeliaci } from './Glutine'
import { Titolo, Voce } from './Comuni'
import { Icona, Quadratino } from './Icona'
import { APP } from '../lib/nativa'
import { scarica } from '../lib/scarica'

/** in che ordine e con che nome si sfogliano le categorie */
const SCHEDE: [Categoria, string][] = [['primo', 'Primi'], ['secondo', 'Secondi'], ['contorno', 'Contorni'], ['piatto_unico', 'Piatti unici'], ['base', 'Salse e impasti'], ['dolce', 'Dolci']]

const senzaAccenti = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function VistaRicette({ mese, nomeMese, vegetariana, senzaGlutine, esclusi, personali, scrivi, carica, riammetti, apri }: {
  mese: number; nomeMese: string; vegetariana: boolean; senzaGlutine: boolean; esclusi: string[]; personali: Personale[]; scrivi: () => void; carica: (r: Personale[]) => string; riammetti: (id: string) => void; apri: (id: string) => void
}) {
  const [cerca, setCerca] = useState('')
  const [veloci, setVeloci] = useState(false)
  const [soloVeg, setSoloVeg] = useState(false)
  const [scelta, setScelta] = useState<Categoria>('primo')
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
    return r.categoria !== 'pane' && parole.every((p) => testo.includes(p)) && (!veloci || r.minuti <= VELOCE) && (!soloVeg || eVegetariana(r)) &&
      (r.mia || (!solo && (!stagione || !fuori(r)) && (!vegetariana || eVegetariana(r)) && (!senzaGlutine || !problemiGlutine(r))))
  })
  const glutine = (r: Ricetta) => { const p = senzaGlutine && problemiGlutine(r); return !p ? '' : p.contiene.length ? 'con glutine, ' : 'glutine da controllare, ' }
  const perche = (r: Ricetta) => !r.mia ? '' : glutine(r) ? glutine(r) : vegetariana && !eVegetariana(r) ? (r.ingredienti.some((i) => i.fuoriLista?.carnePesce === null) ? 'carne o pesce da controllare, ' : 'con carne o pesce, ') : fuori(r) ? 'fuori stagione, ' : ''
  // cercando, o guardando solo le proprie, i piatti si vedono tutti insieme; altrimenti una categoria alla volta
  const insieme = parole.length > 0 || solo
  const qui = insieme ? SCHEDE.filter(([c]) => lista.some((r) => r.categoria === c)) : SCHEDE.filter(([c]) => c === scelta)
  const filtri: [string, boolean, (v: boolean) => void][] = [['Di stagione', stagione, setStagione], ['Veloci', veloci, setVeloci]]
  if (!vegetariana) filtri.push(['Vegetariane', soloVeg, setSoloVeg])
  if (mie > 0) filtri.push(['Le mie', solo, setSoloMie])
  return (
    <>
      <Titolo titolo="Ricette" azione={<button className="tondo" aria-label="Scrivi una ricetta" onClick={scrivi}><Icona nome="piu" tratto={2.2} /></button>} />
      {senzaGlutine && <NonPerCeliaci />}
      <div className="filtri">
        <label className="cerca"><Icona nome="cerca" /><input type="search" placeholder="Piatto o ingrediente" aria-label="Cerca un piatto o un ingrediente" value={cerca} onChange={(e) => setCerca(e.target.value)} /></label>
        <div className="scorri" role="group" aria-label="Filtri">{filtri.map(([nome, attivo, imposta]) => <button key={nome} className="filtro" aria-pressed={attivo} onClick={() => imposta(!attivo)}>{nome}</button>)}</div>
        {!insieme && <div className="scorri categorie" role="group" aria-label="Tipo di piatto">{SCHEDE.map(([c, nome]) => <button key={c} aria-pressed={c === scelta} onClick={(e) => { setScelta(c); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }) }}>{nome}</button>)}</div>}
      </div>
      {!(insieme ? lista : lista.filter((r) => r.categoria === scelta)).length && <p>Nessun piatto con questi filtri.{stagione && ' Prova a togliere «Di stagione».'} Se manca, puoi scriverlo tu con «+».</p>}
      {qui.map(([c, nome]) => {
        const piatti = lista.filter((r) => r.categoria === c).sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
        return piatti.length > 0 && (
          <section className="ricettario" key={c} aria-label={nome}>{insieme && <h2>{nome}</h2>}
            <ul className="carta">{piatti.map((r) => <li key={r.id} className={r.mia ? 'mia' : undefined}><button onClick={() => apri(r.id)}><Quadratino nome={disegno(r)} /><span className="nome">{r.nome}{r.mia && <mark className="tua">tua</mark>}{!APP && r.daRivedere && <mark>da rivedere</mark>}</span><small>{perche(r)}{tempoRicetta(r)}</small></button></li>)}</ul>
          </section>
        )
      })}
      <ul className="carta"><Voce a="stagione" icona="verdura" titolo="Frutta e verdura di stagione"><small>{nomeMese}</small></Voce></ul>
      {esclusi.length > 0 && (
        <section className="ricettario"><h2>Non le proponiamo più</h2>
          <ul className="carta">{esclusi.map((id) => <li key={id}><button onClick={() => riammetti(id)}><span>{ricetta(id)?.nome ?? id}</span><small>Riammetti</small></button></li>)}</ul>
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
