import '@fontsource/jersey-10/latin-400'
import '@fontsource/nunito/latin-400'
import '@fontsource/nunito/latin-700'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './estilo.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
