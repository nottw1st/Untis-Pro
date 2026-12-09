import { useState } from 'react'
import { progress } from './toolMath'
export { freeFor } from './toolMath'

const key = 'untis-school-year'
function readDates() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (typeof saved?.start === 'string' && typeof saved.end === 'string') return {start:String(saved.start),end:String(saved.end)}
  } catch { /* Storage may be disabled. */ }
  return null
}

export function SchoolYear({today}:{today:string}) {
  const year = Number(today.slice(0,4)) - (today.slice(5,7) < '08' ? 1 : 0)
  const [custom,setCustom] = useState(readDates)
  const [warning,setWarning] = useState(false)
  const dates = custom ?? {start:year+'-08-01',end:(year+1)+'-07-31'}
  const result = progress(dates.start,dates.end,today)
  function change(next:typeof custom) {
    setCustom(next)
    try {
      if (next) localStorage.setItem(key,JSON.stringify(next))
      else localStorage.removeItem(key)
      setWarning(false)
    } catch { setWarning(true) }
  }
  return <>
    <p className="eyebrow">Tools</p>
    <h2>Schuljahresfortschritt</h2>
    <section className="meta-card year-card">
      {result ? <div role="status">
        <strong className="year-percent">{result.percent.toLocaleString('de-DE')} %</strong>
        <progress aria-label="Schuljahresfortschritt" value={result.done} max={result.total}/>
        <p>{result.done} von {result.total} Kalendertagen abgeschlossen</p>
        <h3>{today < dates.start ? 'Das Schuljahr beginnt noch.' : !result.left ? 'Schuljahr geschafft!' :
          result.left===1 ? 'Heute ist der letzte Tag!' : 'Noch '+result.left+' Tage einschließlich heute'}</h3>
      </div> : <p role="status">Wähle beide Daten. Der letzte Tag darf nicht vor dem ersten liegen.</p>}
      <p className="muted">Der Fortschritt steigt um Mitternacht. Wochenenden und Ferien zählen mit.</p>
      <div className="grade-inputs">
        <label className="field">Erster Tag<input type="date" value={dates.start} onChange={e=>change({...dates,start:e.target.value})}/></label>
        <label className="field">Letzter Tag<input type="date" value={dates.end} onChange={e=>change({...dates,end:e.target.value})}/></label>
      </div>
      <p className="muted">Standardmäßig gilt der Zeitraum vom 1. August bis 31. Juli. Du kannst hier deinen ersten und letzten Schultag einstellen. Die Auswahl bleibt auf diesem Gerät.</p>
      {custom && <button onClick={()=>change(null)}>Standardzeitraum verwenden</button>}
      {warning && <p role="alert">Die Auswahl konnte nicht dauerhaft gespeichert werden.</p>}
    </section>
  </>
}
