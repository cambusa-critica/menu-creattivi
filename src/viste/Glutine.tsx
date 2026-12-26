import { conGlutineIn } from '../lib/settimana'
import type { Pasto } from '../lib/tipi'

/**
 * Avviso fisso quando il filtro è attivo: l'app non è uno strumento per la dieta di un celiaco. Di una ricetta non si scrive mai
 * che è «senza glutine» (per un prodotto è una dicitura di legge). Il testo completo è in fondo a ogni pagina (Avvertenze).
 */
export function NonPerCeliaci() {
  return (
    <p className="avviso"><strong>Ricette e menù non sono pensati per celiaci.</strong> L’app fa solo un filtro sugli ingredienti che non dovrebbero contenere glutine: può sbagliare, e non sa niente di marche e contaminazioni. Controlla ogni etichetta; nel dubbio chiedi al medico.</p>
  )
}

export function Avvertenze() {
  return (
    <details className="avvertenze">
      <summary>Allergie e celiachia: leggi prima di usare l’app</summary>
      <p><strong>Le ricette e i menù non sono pensati per celiaci</strong>, né per chi ha allergie o intolleranze. L’app fa solo un filtro: riconosce gli ingredienti che di solito contengono glutine e propone piatti con ingredienti che non dovrebbero averne. Non è una garanzia e non sostituisce una dieta.</p>
      <ul>
        <li>Le indicazioni su glutine e allergeni possono contenere errori e non sono state controllate da medici, dietisti o associazioni di pazienti.</li>
        <li>L’app non conosce le marche che compri: leggi l’etichetta di ogni prodotto, anche se non è segnalato.</li>
        <li>L’app non tiene conto delle contaminazioni in cucina, che per un celiaco contano quanto gli ingredienti.</li>
        <li>Se cucini per un celiaco o un allergico, concorda il menù con lui o con la famiglia e, nel dubbio, chiedi al medico.</li>
      </ul>
      <p>La scelta di ciò che si compra, si cucina e si serve resta di chi cucina.</p>
    </details>
  )
}

/** Il menù può contenere piatti scelti prima di attivare «senza glutine», bloccati o messi a mano: va detto, mai dato per buono. */
export function AvvisoGlutine({ settimana, collega }: { settimana: Pasto[]; collega?: boolean }) {
  const piatti = conGlutineIn(settimana)
  if (!piatti.length) return null
  return (
    <p className="avviso" role="alert"><strong>In questo menù ci sono piatti con glutine o da controllare:</strong> {piatti.map((r) => r.nome).join(', ')}. {collega ? <a href="#settimana">Ricrea il menù</a> : 'Ricrea il menù'}; se il pasto è bloccato, apri il piatto e cambialo.</p>
  )
}
