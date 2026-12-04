import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { applyAppearance, readAppearance, systemDarkQuery } from './appearance'
import './styles.css'
import './untus.css'
import './liquid-navigation.css'

applyAppearance(readAppearance(), window.matchMedia(systemDarkQuery).matches)
registerSW({ immediate: true })
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
