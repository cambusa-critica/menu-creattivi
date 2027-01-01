import { useMemo, useState } from 'react'
import { ORDINE, listaSpesa, testoSpesa } from '../lib/spesa'
import { Titolo } from './Comuni'
import { Icona, type Disegno } from './Icona'
import { AvvisoGlutine, NonPerCeliaci } from './Glutine'
import { diStagione } from '../lib/stagione'
import { aMese } from './Stagione'
import { APP, condividiTesto } from '../lib/nativa'
import type { Famiglia, Frutta, Pasto } from '../lib/tipi'

const REPARTO: Record<string, Disegno> = {
  'Frutta e verdura': 'carota', 'Carne e pesce': 'pesce', 'Banco frigo': 'formaggio', Pane: 'pane', 'Pasta, riso e dispensa': 'pasta',
  'Scatolame e conserve': 'barattolo', 'Condimenti e aromi': 'olio',
}

export function VistaSpesa({ mese, settimana, frutta, famiglia, presi, setPresi }: {
  mese: number; settimana: Pasto[]; frutta: Frutta | null; famiglia: Famiglia; presi: string[]; setPresi: (p: string[]) => void
}) {
  const voci = useMemo(() => listaSpesa(settimana, famiglia, frutta), [settimana, famiglia, frutta])
  const [esito, setEsito] = useState('')
  const mancano = voci.filter((v) => !presi.includes(v.chiave))
  if (!voci.length) return <Titolo titolo="Spesa"><p>La lista si scrive da sola quando <a href="#oggi">crei il menù</a>.</p></Titolo>

  const segna = (k: string) => {
    const attuali = presi.filter((p) => voci.some((v) => v.chiave === p))
    setPresi(attuali.includes(k) ? attuali.filter((p) => p !== k) : [...attuali, k])
  }
  const copia = async () => {
    if (APP && await condividiTesto(testoSpesa(mancano, !!famiglia.senzaGlutine), 'La spesa')) return
    try { await navigator.clipboard.writeText(testoSpesa(mancano, !!famiglia.senzaGlutine)); setEsito('Copiata: puoi incollarla in un messaggio.') }
    catch { setEsito('Non è stato possibile copiare.') }
  }
  return (
    <>
      <Titolo titolo="Spesa"><p>{mancano.length === 1 ? `Manca una cosa su ${voci.length}.` : mancano.length ? `Mancano ${mancano.length} cose su ${voci.length}.` : 'Hai preso tutto.'}</p></Titolo>
      <div className="azioni">
        <button className="secondario" disabled={!mancano.length} onClick={copia}><Icona nome={APP ? 'condividi' : 'copia'} />{APP ? 'Condividi' : 'Copia'} quello che manca</button>
        <span role="status">{esito}</span>
      </div>
      {famiglia.senzaGlutine && <><NonPerCeliaci /><AvvisoGlutine settimana={settimana} collega /></>}
      <div className="reparti">
        {ORDINE.map((r) => {
          const qui = voci.filter((v) => v.reparto === r)
          return qui.length > 0 && (
            <section key={r}><h2><Icona nome={REPARTO[r] ?? 'spesa'} lato={20} />{r}</h2>
              <ul>{qui.map((v) => (
                <li key={v.chiave}><label>
                  <input type="checkbox" checked={presi.includes(v.chiave)} onChange={() => segna(v.chiave)} />
                  <span><b>{v.nome}</b>{v.scritta && <small className="scritta">Solo con la scritta «senza glutine»</small>}{v.baccello && <small>Peso senza baccello: con il baccello comprane {v.baccello}</small>}{v.per[0] !== v.nome && <small>{v.per.length <= 2 ? v.per.join(', ') : `Per ${v.per.length} piatti`}</small>}</span><em>{v.quanto}</em>
                </label></li>
              ))}</ul>
            </section>
          )
        })}
      </div>
      {!frutta && <aside className="frutta"><h2><Icona nome="frutta" lato={24} />Ricordati la frutta</h2>
        <p>La lista conta solo gli ingredienti dei piatti. Di stagione {aMese(mese)}: {diStagione('frutta', mese).map((p) => p.nome.toLowerCase()).join(', ')}. Per avere anche le quantità, <a href="#settimana">aggiungila al menù</a>.</p></aside>}
    </>
  )
}
