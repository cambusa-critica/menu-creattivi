import { useState } from 'react'
import { Titolo } from './Comuni'
import { CATEGORIE, INGREDIENTI } from '../lib/dati'
import { CATEGORIE_MIE, RIGA_VUOTA, UNITA, aResa, daBozza, errori, inElenco, inRicetta, simili, type Bozza } from '../lib/personali'
import { conStagione, mesiDa, periodo } from '../lib/gruppi'
import { REPARTI } from '../lib/spesa'
import type { Personale } from '../lib/tipi'

const GRUPPI: Record<string, string> = {
  PASTA: 'pasta', RISO: 'riso', CEREALI: 'cereali', VERDURA: 'verdura', LEGUMI: 'legumi', PESCE: 'pesce', CARNEROSSA: 'carne rossa',
  CARNEBIANCA: 'carne bianca', AFFETTATO: 'salumi', UOVA: 'uova', FORMAGGIO: 'formaggio', PATATE: 'patate',
}

export function VistaScrivi({ bozza, setBozza, salva, svuota }: { bozza: Bozza; setBozza: (b: Bozza) => void; salva: (b: Bozza) => void; svuota: () => void }) {
  const [provato, setProvato] = useState(false)
  /** riga in cui si sta scrivendo: l'avviso «non è nell'elenco» aspetta che si finisca */
  const [attivo, setAttivo] = useState(-1)
  const b = bozza
  const metti = (x: Partial<Bozza>) => setBozza({ ...b, ...x })
  const riga = (n: number, x: Partial<Bozza['ingredienti'][number]>) => metti({ ingredienti: b.ingredienti.map((i, k) => (k === n ? { ...i, ...x } : i)) })
  const mancano = errori(b)
  const resa = aResa(b.categoria)
  // la stagione la decidono gli ingredienti; l'eccezione (surgelati, conserve) si chiede solo se la stagione è limitata
  const noti = b.ingredienti.flatMap((i) => { const noto = inElenco(i.nome); return noto ? [{ nome: noto.nome, dose: 0, unita: 'qb' }] : [] })
  const stagione = mesiDa(noti)
  const limitata = !resa && stagione.length < 12
  const capita = mancano.length || resa ? null : inRicetta(daBozza(b, () => 'mia-prova') as Personale)

  const campi = (i: Bozza['ingredienti'][number], n: number) => (
    <>
      <input type="text" list={i.aggiunta ? undefined : 'elenco'} maxLength={80} placeholder={i.aggiunta ? 'Cosa comprare' : 'Ingrediente'} aria-label={`Ingrediente ${n + 1}`} value={i.nome}
        onFocus={() => setAttivo(n)} onBlur={() => setAttivo(-1)} onChange={(e) => riga(n, { nome: e.target.value })} />
      <input type="text" inputMode="decimal" maxLength={8} placeholder="Quanto" aria-label={`Quantità ${n + 1}`} disabled={i.unita === 'qb'} value={i.unita === 'qb' ? '' : i.dose} onChange={(e) => riga(n, { dose: e.target.value })} />
      <select aria-label={`Unità ${n + 1}`} value={i.unita} onChange={(e) => riga(n, { unita: e.target.value })}>{UNITA.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select>
      <button type="button" className="togli" aria-label={`Togli ingrediente ${n + 1}`} disabled={b.ingredienti.length === 1} onClick={() => metti({ ingredienti: b.ingredienti.filter((_, k) => k !== n) })}>×</button>
    </>
  )

  return (
    <>
      <Titolo da="ricette" titolo={b.id ? 'Modifica la ricetta' : 'Scrivi una ricetta'}>
        <p>Resta su questo dispositivo. Se ti va, poi puoi mandarla al team.</p>
      </Titolo>
      <form className="modulo" noValidate onSubmit={(e) => { e.preventDefault(); setProvato(true); if (!mancano.length) salva(b) }}>
        <label className="intero">Nome<input type="text" maxLength={80} value={b.nome} onChange={(e) => metti({ nome: e.target.value })} /></label>
        <label>Che cos’è
          <select value={b.categoria} onChange={(e) => metti({ categoria: e.target.value as Bozza['categoria'] })}>
            {CATEGORIE_MIE.map((c) => <option key={c} value={c}>{CATEGORIE[c]}</option>)}
          </select>
        </label>
        <label>Minuti, senza ammolli e lievitazioni<input type="text" inputMode="numeric" maxLength={4} value={b.minuti} onChange={(e) => metti({ minuti: e.target.value.replace(/\D/g, '') })} /></label>
        {resa
          ? <label className="intero">Per quanto sono le dosi (per esempio: 30 biscotti)<input type="text" maxLength={60} value={b.resa} onChange={(e) => metti({ resa: e.target.value })} /></label>
          : <label className="intero">Per quanti adulti sono le dosi<input type="text" inputMode="decimal" maxLength={4} value={b.per} onChange={(e) => metti({ per: e.target.value })} /><small>Un bambino sotto i 10 anni conta circa due terzi di un adulto. Poi l’app adatta le dosi alla tua famiglia.</small></label>}

        <fieldset className="intero">
          <legend>Ingredienti</legend>
          <datalist id="elenco">{INGREDIENTI.filter((i) => !i.nonComprare).map((i) => <option key={i.nome} value={i.nome} />)}</datalist>
          {b.ingredienti.map((i, n) => {
            if (i.aggiunta) return null
            const manca = i.nome.trim().length > 2 && !inElenco(i.nome)
            return (
              <div className="riga-ing" key={n}>
                {campi(i, n)}
                {manca && attivo !== n && (
                  <div className="dettagli">
                    <p>«{i.nome.trim()}» non è nell’elenco, quindi l’app non sa valutarlo.{simili(i.nome).length > 0 && ' Forse cercavi:'}</p>
                    <div className="azioni">
                      {simili(i.nome).map((x) => <button type="button" className="secondario" key={x} onClick={() => riga(n, { nome: x })}>{x}</button>)}
                      <button type="button" className="secondario" onClick={() => riga(n, { aggiunta: true })}>Mettilo tra le aggiunte alla spesa</button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          <button type="button" className="secondario" onClick={() => metti({ ingredienti: [...b.ingredienti, RIGA_VUOTA] })}>Aggiungi un ingrediente</button>
        </fieldset>

        {b.ingredienti.some((i) => i.aggiunta) && (
          <fieldset className="intero">
            <legend>Aggiunte alla spesa</legend>
            <p className="nota">Fuori elenco: vanno solo nella lista della spesa. Non contano nel voto e l’app non conosce i loro allergeni.</p>
            {b.ingredienti.map((i, n) => i.aggiunta && (
              <div className="riga-ing" key={n}>
                {campi(i, n)}
                <div className="dettagli due">
                  <label>Reparto<select value={i.reparto} onChange={(e) => riga(n, { reparto: e.target.value })}>{Object.entries(REPARTI).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select></label>
                  <label>Contiene carne o pesce?
                    <select value={i.carnePesce === null ? '' : i.carnePesce ? 'si' : 'no'} onChange={(e) => riga(n, { carnePesce: e.target.value === '' ? null : e.target.value === 'si' })}>
                      <option value="">Non lo so</option><option value="no">No</option><option value="si">Sì</option>
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </fieldset>
        )}

        <label className="intero">Come si fa<textarea rows={7} maxLength={10000} value={b.testo} onChange={(e) => metti({ testo: e.target.value })} /></label>
        <label className="intero">Da pensare prima (ammollo, lievitazione…)<input type="text" maxLength={120} value={b.prima} onChange={(e) => metti({ prima: e.target.value })} /></label>
        <div className="intero">
          <label className="scelta"><input type="checkbox" checked={b.forno} onChange={(e) => metti({ forno: e.target.checked })} />Serve il forno</label>
          {!resa && <label className="scelta"><input type="checkbox" checked={b.proponi} onChange={(e) => metti({ proponi: e.target.checked })} />Proponila quando creo il menù</label>}
        </div>

        {capita && (
          <p className="intero capita"><strong>Dagli ingredienti:</strong> {capita.etichette.length ? `conta come ${capita.etichette.map((g) => GRUPPI[g]).join(', ')}` : 'nessun gruppo alimentare in quantità da contare nel voto'}.</p>
        )}
        {limitata && (
          <div className={`intero stagione ${stagione.length || b.tuttoAnno ? 'capita' : 'avviso'}`}>
            {stagione.length
              ? <p><strong>Di stagione:</strong> {periodo(stagione)}. {b.tuttoAnno ? 'L’app la propone tutto l’anno.' : 'L’app la propone solo in questi mesi.'}</p>
              : <p><strong>Questi ingredienti non sono mai di stagione insieme:</strong> {conStagione(noti).join(', ')}. {b.tuttoAnno ? 'L’app la propone lo stesso.' : 'Puoi salvarla e metterla nel menù a mano, ma l’app non la propone da sola e nel voto risulta fuori stagione.'}</p>}
            <label className="scelta"><input type="checkbox" checked={b.tuttoAnno} onChange={(e) => metti({ tuttoAnno: e.target.checked })} />Uso prodotti surgelati o in conserva: proponila tutto l’anno</label>
          </div>
        )}
        {provato && mancano.length > 0 && <ul className="intero errori" role="alert">{mancano.map((x) => <li key={x}>{x}</li>)}</ul>}
        <div className="azioni intero">
          <button className="principale">Salva la ricetta</button>
          <button type="button" className="testo" onClick={() => { if (confirm(b.id ? 'Lasciare la ricetta com’era?' : 'Cancellare quello che hai scritto?')) svuota() }}>{b.id ? 'Annulla le modifiche' : 'Svuota'}</button>
        </div>
      </form>
    </>
  )
}
