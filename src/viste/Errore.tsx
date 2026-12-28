import { Component, type ReactNode } from 'react'

/** Se una pagina va in errore, al posto dello schermo bianco c'è un messaggio e il modo di tornare indietro. I dati salvati non si toccano. */
export class Errore extends Component<{ children: ReactNode }, { errore: boolean }> {
  state = { errore: false }
  static getDerivedStateFromError() { return { errore: true } }
  render() {
    if (!this.state.errore) return this.props.children
    return (
      <main className="largo">
        <h1>Qualcosa è andato storto</h1>
        <p>Questa pagina non si è aperta. I tuoi menù e le tue ricette non sono stati toccati.</p>
        <p>Se succede ancora, scrivi a cambusecritiche.ricette@gmail.com dicendo cosa stavi facendo.</p>
        <p><button className="principale" onClick={() => { location.hash = 'menu'; location.reload() }}>Torna a «I miei menù»</button></p>
      </main>
    )
  }
}
