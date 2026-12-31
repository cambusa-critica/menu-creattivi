import { ricetta } from '../lib/dati'
import type { Pasto } from '../lib/tipi'
import { MINIMO_PASTI, valuta } from '../lib/voto'
import { aMese } from './Stagione'

const volte = (n: number) => (n === 0 ? 'mai' : n === 1 ? '1 volta' : `${n} volte`)

export function VotoSettimana({ settimana, vegetariana, mese }: { settimana: Pasto[]; vegetariana: boolean; mese: number }) {
  const v = valuta(settimana, vegetariana, mese)
  if (!v) return <p className="nota">Il voto della settimana compare con almeno {MINIMO_PASTI} pasti.</p>
  const daSistemare = v.criteri.filter((c) => c.problema)
  const mie = new Set(settimana.flatMap((p) => p.piatti).filter((id) => ricetta(id)?.mia)).size
  return (
    <details className="voto">
      <summary>
        <span className={`numero ${v.voto >= 80 ? 'alto' : v.voto >= 60 ? 'medio' : 'basso'}`}>{v.voto}<small> su 100</small></span>
        <span><strong>Voto della settimana</strong><br />
          {daSistemare.length ? daSistemare.map((c) => `${c.problema === 'poco' ? 'poco' : 'troppo'}: ${c.nome.toLowerCase()}`).join(', ') : v.fuoriStagione.length ? 'qualche piatto fuori stagione' : 'ben equilibrata'}</span>
        <span className="dettagli-voto">Dettagli</span>
      </summary>
      <ul>
        {v.criteri.map((c) => (
          <li key={c.nome} className={c.problema ? 'manca' : ''}>
            <span><b>{c.nome}</b>: {volte(c.volte)}<small>Consigliato: {c.consiglio}{c.problema === 'troppo' && `. Lo trovi in: ${c.piatti.join(', ')}`}</small></span>
            <em>{c.punti}/{c.max}</em>
          </li>
        ))}
      </ul>
      {v.fuoriStagione.length > 0 && <p>Fuori stagione {aMese(mese)}, un punto in meno ciascuno: {v.fuoriStagione.join(', ')}.</p>}
      {v.fuoriElenco.length > 0 && <p className="avviso">Il voto non tiene conto delle aggiunte fuori elenco: {v.fuoriElenco.join(', ')}.</p>}
      <p className="nota">
        Vale per i pasti che pianifichi qui: colazioni, frutta, dolci e cereali integrali non si contano.{mie > 0 && ` Comprende ${mie === 1 ? 'una ricetta tua' : `${mie} ricette tue`}.`}{' '}
        Le frequenze sono quelle di Cambusa Critica, dalle <a href="https://www.crea.gov.it/-/on-line-le-linee-guida-per-una-sana-alimentazione-2018">Linee guida CREA</a>. Per esigenze di salute chiedi a un medico o a un dietista.
      </p>
    </details>
  )
}
