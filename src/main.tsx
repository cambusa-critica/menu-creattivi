import '@fontsource-variable/bricolage-grotesque'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { avviaApp } from './lib/nativa'
import { Errore } from './viste/Errore'
import './stile.css'

createRoot(document.getElementById('root')!).render(<StrictMode><Errore><App /></Errore></StrictMode>)
void avviaApp()
