import { t } from './language'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { applyAppearance, readAppearance, systemDarkQuery } from './appearance'
import './styles.css'
import './untus.css'
import './liquid-navigation.css'

applyAppearance(readAppearance(), window.matchMedia(systemDarkQuery).matches)
const root = createRoot(document.getElementById('root')!)
function render(updateReady: boolean) {
  root.render(<StrictMode>
    {updateReady && <div className="notice" role="status">
      {t("Neue Version verfügbar. Speichere zuerst offene Änderungen.")}
      <button style={{fontSize:'1rem', padding:'.75rem'}} onClick={() => location.reload()}>{t("Neu laden")}</button>
    </div>}
    <App />
  </StrictMode>)
}
render(false)
registerSW({
  immediate: true,
  onNeedReload: () => render(true),
  onRegisteredSW(_, registration) {
    if (!registration) return
    // Installed iPad apps often resume without navigating or checking for updates.
    let checking = false
    let lastCheck = -Infinity
    const check = async () => {
      if (document.hidden || !navigator.onLine || checking || performance.now() - lastCheck < 2000) return
      checking = true
      lastCheck = performance.now()
      try {
        await registration.update()
      } catch {
        // A failed network check leaves the installed offline version available.
      } finally {
        checking = false
      }
    }
    window.setInterval(check, 30_000)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    window.addEventListener('pageshow', check)
    check()
  }
})
