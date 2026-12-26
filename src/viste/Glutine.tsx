import { conGlutineIn } from '../lib/settimana'
import type { Pasto } from '../lib/tipi'

/** Il menù può contenere piatti scelti prima di attivare «senza glutine», bloccati o messi a mano: va detto, mai dato per buono. */
export function AvvisoGlutine({ settimana, collega }: { settimana: Pasto[]; collega?: boolean }) {
  const piatti = conGlutineIn(settimana)
  if (!piatti.length) return null
  return (
    <p className="avviso" role="alert"><strong>In questo menù ci sono piatti con glutine o da controllare:</strong> {piatti.map((r) => r.nome).join(', ')}. {collega ? <a href="#settimana">Ricrea il menù</a> : 'Ricrea il menù'}; se il pasto è bloccato, apri il piatto e cambialo.</p>
  )
}
