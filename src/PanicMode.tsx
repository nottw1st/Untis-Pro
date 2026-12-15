import { useCallback, useEffect, useState } from 'react'
import { both } from './language'

const storageKey = 'untis-panic-controls'
const keys = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')
const actions = ['blank', 'redirect', 'ipad', 'mac', 'windows'] as const
type Action = typeof actions[number]
function readAction(value: unknown): Action {
  return actions.find(action => action === value) ?? 'blank'
}
type Controls = { key: string; logo: boolean; action: Action; url: string }

function destination(value: string) {
  try {
    const input = value.trim()
    if (!input || /[\s\\]/.test(input) || /^[/?#]/.test(input)) return ''
    const explicit = /^https?:\/\//i.test(input)
    const url = new URL(explicit ? input : 'https://' + input)
    if (!explicit && !url.hostname.includes('.') && url.hostname !== 'localhost') return ''
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''
  } catch {
    return ''
  }
}

function readControls(): Controls {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return { key: keys.includes(saved.key) ? saved.key : '', logo: saved.logo === true, action: readAction(saved.action), url: typeof saved.url === "string" ? saved.url : "" }
  } catch {
    return { key: '', logo: false, action: 'blank', url: '' }
  }
}

export function usePanicMode() {
  const [controls, setControls] = useState(readControls)
  const [closed, setClosed] = useState(false)
  function close() {
    const target = controls.action === 'redirect' && destination(controls.url)
    setClosed(true)
    if (target) window.location.replace(target)
  }
  useEffect(() => {
    if (!controls.key || closed) return
    const press = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
      if (event.target instanceof Element && event.target.closest('input:not([type=checkbox]):not([type=radio]):not([type=button]), textarea, select, [contenteditable]:not([contenteditable=false])')) return
      if (event.key.toUpperCase() === controls.key) {
        event.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [controls, closed])
  function save(next: Controls) {
    setControls(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }
  const reopen = useCallback(() => setClosed(false), [])
  return { controls, save, closed, close, reopen }
}

export function PanicSettings({ controls, save }: { controls: Controls; save: (next: Controls) => void }) {
  function randomKey() {
    const candidates = keys.filter(key => key !== controls.key)
    save({ ...controls, key: candidates[Math.floor(Math.random() * candidates.length)] })
  }
  return <section className="settings-card meta-card">
    <h3>{both('Panikmodus', 'Panic mode')}</h3>
    <p>{both('Blendet die App sofort aus. Nach einem leeren Bildschirm kannst du sie neu laden. Die Taste ist beim Tippen in Eingabefeldern pausiert.', 'Hides the app immediately. Reload to return from a blank screen. The shortcut pauses while typing in input fields.')}</p>
    <label className="field">{both('Aktion beim Auslösen', 'When triggered')}
      <select value={controls.action} onChange={event => save({ ...controls, action: readAction(event.target.value) })}>
        <option value="blank">{both('Leerer Bildschirm', 'Blank screen')}</option>
        <option value="redirect">{both('Website öffnen', 'Open website')}</option>
        {(['ipad', 'mac', 'windows'] as const).map((system, i) => <option key={system} value={system}>{['iPad', 'Mac', 'Windows'][i]} · {both('Update simulieren', 'Simulate update')}</option>)}
      </select>
    </label>
    {controls.action === 'redirect' && <label className="field">{both('Zieladresse', 'Destination URL')}
      <input type="text" inputMode="url" autoCapitalize="none" spellCheck={false} placeholder="schule.de" value={controls.url} onChange={event => save({ ...controls, url: event.target.value })}/>
      {!destination(controls.url) && <small>{both('Gib eine Website ein, zum Beispiel schule.de. Bis dahin erscheint ein leerer Bildschirm.', 'Enter a website, for example school.org. Until then, a blank screen appears.')}</small>}
    </label>}
    <label className="field">{both('Auslösetaste', 'Shortcut key')}
      <select value={controls.key} onChange={event => save({ ...controls, key: event.target.value })}>
        <option value="">{both('Aus', 'Off')}</option>
        {keys.map(key => <option key={key}>{key}</option>)}
      </select>
    </label>
    <div className="manage-actions"><button onClick={randomKey}>{both('Zufällige Taste wählen', 'Choose a random key')}</button></div>
    <label className="check"><input type="checkbox" checked={controls.logo} onChange={event => save({ ...controls, logo: event.target.checked })}/>{both('Beim Tippen auf das Logo auslösen', 'Trigger when tapping the logo')}</label>
  </section>
}

export function PanicScreen({ action, reopen }: { action: Action; reopen: () => void }) {
  const simulated = action === 'ipad' || action === 'mac' || action === 'windows'
  const [percent, setPercent] = useState(0)
  useEffect(() => {
    if (!simulated) return
    const start = Date.now()
    const timer = window.setInterval(() => {
      const next = Math.min(100, Math.floor((Date.now() - start) / 1800))
      setPercent(next)
      if (next === 100) window.clearInterval(timer)
    }, 1000)
    const exit = (event: KeyboardEvent) => { if (event.key === 'Escape') reopen() }
    window.addEventListener('keydown', exit)
    return () => { window.clearInterval(timer); window.removeEventListener('keydown', exit) }
  }, [simulated, reopen])
  if (!simulated) return <div style={{position:'fixed', inset:0, background:'Canvas', zIndex:9999}} />
  return <section className={'update-screen ' + action}>
    <div className="update-status">
      <strong>{action === 'ipad' ? 'iPadOS' : action === 'mac' ? 'macOS' : 'Windows Update'}</strong>
      <p>{percent === 100 ? both('Update abgeschlossen', 'Update complete') : both('Update wird installiert', 'Installing update')} · {percent} %</p>
      <progress max={100} value={percent} aria-label={both('Fortschritt', 'Progress')}/>
    </div>
    <button onClick={reopen}>{both('Simulation beenden', 'Exit simulation')}</button>
  </section>
}
