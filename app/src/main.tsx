import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startOffline } from './lib/offline'

// The development server's HTML is not self-contained. Only cache production builds.
if (import.meta.env.PROD) startOffline()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
