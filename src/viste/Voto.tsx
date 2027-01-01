import { ricetta } from '../lib/dati'
import type { Frutta, Pasto } from '../lib/tipi'
import { MINIMO_PASTI, valuta } from '../lib/voto'
import { consiglio } from '../lib/parole'
import { Icona } from './Icona'
import { aMese } from './Stagione'

const volte = (n: number) => (n === 0 ? 'mai' : n === 1 ? '1 volta' : `${n} volte`)

export function VotoSettimana({ settimana, frutta, vegetariana, mese }: { settimana: Pasto[]; frutta: Frutta | null; vegetariana: boolean; mese: number }) {
  const v = valuta(settimana, vegetariana, mese, frutta)
  if (!v) return <p className="nota">Il voto della settimana compare con almeno {MINIMO_PASTI} pasti.</p>
  const daSistemare = v.criteri.filter((c) => c.problema)
  const mie = new Set(settimana.flatMap((p) => p.piatti).filter((id) => ricetta(id)?.mia)).size
  return (
    <details className="voto">
      <summary>
        <span className={`numero ${v.voto >= 80 ? 'alto' : v.voto >= 60 ? 'medio' : 'basso'}`}><span className="solo-voce">Voto della settimana: </span>{v.voto}<span className="solo-voce"> su 100.</span></span>
        <span className="nome">{!daSistemare.length && v.fuoriStagione.length ? 'Qualcosa è fuori stagione.' : consiglio(v.criteri)}</span>
        <Icona nome="avanti" lato={18} tratto={2} />
      </summary>
      <p><strong>Voto della settimana: {v.voto} su 100</strong></p>
      <ul>
        {v.criteri.map((c) => (
          <li key={c.nome} className={c.problema ? 'manca' : ''}>
            <span><b>{c.nome}</b>: {c.quanto ?? volte(c.volte)}<small>Consigliato: {c.consiglio}{c.problema === 'troppo' && `. Lo trovi in: ${c.piatti.join(', ')}`}</small></span>
            <em>{c.punti}/{c.max}</em>
          </li>
        ))}
      </ul>
      {v.fuoriStagione.length > 0 && <p>Fuori stagione {aMese(mese)}, un punto in meno ciascuno: {v.fuoriStagione.join(', ')}.</p>}
      {v.fuoriElenco.length > 0 && <p className="avviso">Il voto non tiene conto delle aggiunte fuori elenco: {v.fuoriElenco.join(', ')}.</p>}
      <p className="nota">
        Vale per quello che pianifichi qui: colazioni, dolci e cereali integrali non si contano{!frutta && ', e nemmeno la frutta finché non la aggiungi al menù'}.{mie > 0 && ` Comprende ${mie === 1 ? 'una ricetta tua' : `${mie} ricette tue`}.`}{' '}
        Le frequenze sono quelle di Cambusa Critica, dalle <a href="https://www.crea.gov.it/-/on-line-le-linee-guida-per-una-sana-alimentazione-2018">Linee guida CREA</a>. Per esigenze di salute chiedi a un medico o a un dietista.
      </p>
    </details>
  )
}
