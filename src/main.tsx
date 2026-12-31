import '@fontsource-variable/bricolage-grotesque'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { avviaApp } from './lib/nativa'
import { avviaTema } from './lib/tema'
import { Errore } from './viste/Errore'
import './stile.css'

avviaTema()
createRoot(document.getElementById('root')!).render(<StrictMode><Errore><App /></Errore></StrictMode>)
void avviaApp()
