import { useState } from 'react'
import { FRUTTI, conFrutta, inStagione } from '../lib/frutta'
import { elenco, maiuscola } from '../lib/parole'
import { PLURALI } from '../lib/stagione'
import type { Frutta } from '../lib/tipi'
import { Foglio } from './Comuni'
import { Icona } from './Icona'
import { aMese } from './Stagione'

const nome = (n: string) => PLURALI[n] ?? n
/** «Arance, kiwi e mele» */
export const scriviFrutta = (f: Frutta) => maiuscola(elenco(f.scelte.map((n) => nome(n).toLowerCase())))

/** Sotto la settimana: una riga sola, perché a casa la frutta si compra per tutti i giorni. Toccandola si scelgono quale e quanta. */
export function FruttaSettimana({ frutta, mese, aggiungi, cambia }: { frutta: Frutta | null; mese: number; aggiungi: () => void; cambia: (f: Frutta) => void }) {
  const [aperta, setAperta] = useState(false)
  const fuori = conFrutta(frutta) ? frutta.scelte.filter((n) => !inStagione(n, mese)) : []
  // quella già scelta resta in elenco anche fuori stagione, per poterla togliere
  const [anche] = useState(fuori)
  const lista = FRUTTI.filter((i) => inStagione(i.nome, mese) || fuori.includes(i.nome) || anche.includes(i.nome)).sort((a, b) => nome(a.nome).localeCompare(nome(b.nome), 'it'))
  return (
    <>
      <ul className="carta"><li><button className="voce" onClick={() => { if (!frutta) aggiungi(); setAperta(true) }}>
        <Icona nome="frutta" lato={22} />
        <span className="nome">{frutta ? 'Frutta della settimana' : 'Aggiungi la frutta'}
          <small>{!frutta ? 'Di stagione, contata nella spesa e nel voto' : conFrutta(frutta) ? scriviFrutta(frutta) : 'Niente'}</small>
          {fuori.length > 0 && <small className="scritta">Fuori stagione {aMese(mese)}: {elenco(fuori.map((n) => nome(n).toLowerCase()))}</small>}</span>
        <Icona nome="avanti" lato={18} tratto={2} />
      </button></li></ul>
      {aperta && frutta && (
        <Foglio titolo="Frutta della settimana" chiudi={() => setAperta(false)}>
          <h3 id="porzioni">Porzioni al giorno, a testa</h3>
          <div className="tipi porzioni" role="group" aria-labelledby="porzioni">{[0, 1, 2, 3].map((n) => <button key={n} aria-pressed={n === frutta.porzioni} onClick={() => cambia({ ...frutta, porzioni: n })}>{n || 'Niente'}</button>)}</div>
          {frutta.porzioni > 0 && (
            <>
              <h3>Di stagione {aMese(mese)}</h3>
              <ul className="carta scelta-frutta">{lista.map((i) => (
                <li key={i.nome}><label className="scelta"><input type="checkbox" checked={frutta.scelte.includes(i.nome)}
                  onChange={(e) => cambia({ ...frutta, aMano: true, scelte: lista.map((x) => x.nome).filter((x) => (x === i.nome ? e.target.checked : frutta.scelte.includes(x))) })} />
                  <span className="nome">{nome(i.nome)}{!inStagione(i.nome, mese) && <small>fuori stagione</small>}</span></label></li>
              ))}</ul>
            </>
          )}
          <p className="nota" role="status">{!frutta.porzioni ? 'La frutta non entra nella spesa, e nel voto conta come mancante.' : !frutta.scelte.length ? 'Scegli almeno un frutto.' : 'Una porzione da adulto è di circa 150 g senza scarti, come un frutto medio. La spesa si aggiorna da sola.'}</p>
        </Foglio>
      )}
    </>
  )
}
