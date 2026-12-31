import { useState } from 'react'
import { CATEGORIE, MESI, tempoRicetta } from '../lib/dati'
import { periodo } from '../lib/gruppi'
import type { Regole } from '../lib/settimana'
import { PRODOTTI, SEMPRE, diStagione, ricetteCon, type Prodotto } from '../lib/stagione'
import { Titolo } from './Comuni'
import { NonPerCeliaci } from './Glutine'
import { Icona } from './Icona'

/** «a dicembre», «ad aprile» */
export const aMese = (mese: number) => `${/^a/.test(MESI[mese - 1]) ? 'ad' : 'a'} ${MESI[mese - 1]}`

export function VistaStagione({ regole, apri }: { regole: Regole; apri: (id: string) => void }) {
  // si può sfogliare l'anno senza cambiare il mese del menù
  const [mese, setMese] = useState(regole.mese)
  const x = { ...regole, mese }
  const riga = (p: Prodotto) => {
    const ricette = ricetteCon(p, x)
    const testo = <span className="nome">{p.nome}<small>{periodo(p.mesi)}</small></span>
    return (
      <li key={p.nome}>
        {ricette.length === 0 ? <div>{testo}</div> : (
          <details><summary>{testo}<em>{ricette.length} {ricette.length === 1 ? 'ricetta' : 'ricette'}</em></summary>
            <ul className="altre">{ricette.map((r) => <li key={r.id}><button onClick={() => apri(r.id)}><span>{r.nome}{r.mia && <mark className="tua">tua</mark>}</span><small>{CATEGORIE[r.categoria]}, {tempoRicetta(r)}</small></button></li>)}</ul>
          </details>
        )}
      </li>
    )
  }
  const altri = PRODOTTI.filter((p) => !p.mesi.includes(mese))
  return (
    <>
      <Titolo da="ricette" titolo="Di stagione">
        <p>Frutta e verdura{' '}
          <select aria-label="Mese da vedere" value={mese} onChange={(e) => setMese(Number(e.target.value))}>{MESI.map((m, i) => <option key={m} value={i + 1}>{aMese(i + 1)}</option>)}</select></p>
        <p className="nota">Di solito costa meno e ha più sapore. Dove vedi il numero di ricette, tocca per aprire quelle adatte alla tua famiglia. Sfogliare i mesi qui non cambia il tuo menù.</p>
      </Titolo>
      {regole.famiglia.senzaGlutine && <NonPerCeliaci />}
      <div className="stagioni">
        {(['verdura', 'frutta'] as const).map((t) => (
          <section key={t} className="prodotti"><h2><Icona nome={t === 'verdura' ? 'verdura' : 'frutta'} lato={24} />{t === 'verdura' ? 'Verdura' : 'Frutta'}</h2>
            <ul key={mese}>{diStagione(t, mese).map(riga)}</ul>
          </section>
        ))}
      </div>
      <p><strong>Tutto l’anno:</strong> {SEMPRE}, che si raccolgono in più periodi o si conservano a lungo.</p>
      <details className="carta apri"><summary><span className="nome">Le altre, e quando arrivano</span><Icona nome="avanti" lato={18} tratto={2} /></summary>
        <ul className="prossime">{altri.map((p) => <li key={p.nome}><strong>{p.nome}</strong>: {periodo(p.mesi)}</li>)}</ul>
      </details>
      <p className="nota">I mesi sono indicativi e valgono per l’Italia: cambiano con la zona e con l’annata. Sono gli stessi con cui l’app sceglie le ricette del menù; per limoni, noci, barbabietole e sedano sono solo un’indicazione, perché nelle ricette li usa tutto l’anno.</p>
    </>
  )
}
