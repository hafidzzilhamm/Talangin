import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { siapkanLuring } from './lib/luring'
import { tutupPembuka } from './lib/pembuka'
import { muatTema, pasangTema, samakanWarnaBrowser } from './lib/tema'

pasangTema(muatTema())
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', samakanWarnaBrowser)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

void tutupPembuka()
void siapkanLuring()
