import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/press-start-2p/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import './styles/base.css'
import './styles/handheld.css'
import './styles/garden.css'
import './styles/games.css'
import './styles/v2.css'
import App from './App'
import { SaveProvider } from './lib/SaveContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SaveProvider>
      <App />
    </SaveProvider>
  </StrictMode>,
)
