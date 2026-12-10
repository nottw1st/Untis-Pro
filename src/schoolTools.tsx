import {useState} from 'react'
import {progress} from './toolMath'
import {states,schoolDates,validCalendar,type Calendar} from './calendar'
import {both,t} from './language'
import type {AppData} from './types'
export {freeFor} from './toolMath'

export function migrateCalendar(data:AppData):AppData {
  if(data.schoolYear)return data
  try {
    const saved=JSON.parse(localStorage.getItem('untis-school-year')||'null')
    const old={start:saved?.start,end:saved?.end,state:'',mode:'custom'}
    if(validCalendar(old))return {...data,schoolYear:old}
  } catch {}
  return {...data,schoolYear:{state:'',mode:'auto'}}
}

export function SchoolYear({today,calendar,onChange,settings=false}:{settings?:boolean;today:string;calendar?:Calendar;onChange:(c:Calendar)=>void}){
  const c:Calendar=calendar??{state:'',mode:'auto'}
  const automatic=schoolDates(c.state,today)
  const [editing,edit]=useState(false)
  const [draft,setDraft]=useState({start:'',end:''})
  const custom=c.mode==='custom'
  const dates=custom?c:automatic
  const result=dates?.start&&dates.end?progress(dates.start,dates.end,today):null
  const format=(day:string)=>new Date(day).toLocaleDateString(t('de-DE'),{dateStyle:'medium',timeZone:'UTC'})
  return <>
    <p className="eyebrow">{settings?t("Einstellungen"):"Tools"}</p><h2>{t('Schuljahresfortschritt')}</h2>
    <section className="meta-card year-card">
      {(settings || (!custom && !c.state)) && <>
      <label className="field">{both('Bundesland','German state')}
        <select value={c.state} onChange={e=>{edit(false);onChange({...c,state:e.target.value as Calendar['state']})}}>
          <option value="">{both('Bundesland wählen','Select state')}</option>
          {Object.entries(states).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <div className="manage-actions">
        <button aria-pressed={!custom&&!editing} className={!custom&&!editing?'primary':''} onClick={()=>{edit(false);onChange({...c,mode:'auto'})}}>{both('Automatisch','Automatic')}</button>
        <button aria-pressed={custom||editing} className={custom||editing?'primary':''} onClick={()=>{setDraft({start:c.start??automatic?.start??'',end:c.end??automatic?.end??''});edit(true)}}>{both('Benutzerdefiniert','Custom dates')}</button>
      </div>
      {editing && <>
        <div className="grade-inputs">
          <label className="field">{both('Erster Tag','First day')}<input type="date" value={draft.start} onChange={e=>setDraft({...draft,start:e.target.value})}/></label>
          <label className="field">{both('Letzter Tag','Last day')}<input type="date" value={draft.end} onChange={e=>setDraft({...draft,end:e.target.value})}/></label>
        </div>
        <div className="manage-actions"><button className="primary" disabled={!validCalendar({...c,...draft,mode:'custom'})} onClick={()=>{onChange({...c,...draft,mode:'custom'});edit(false)}}>{t('Speichern')}</button><button onClick={()=>edit(false)}>{t('Abbrechen')}</button></div>
        {draft.end && draft.end<draft.start && <p role="alert">{both('Das Ende liegt vor dem Beginn.','The end precedes the start.')}</p>}
      </>}
      </>}
      {!editing && (result && dates?.start && dates.end ? <div role="status">
        <p>{format(dates.start)} – {format(dates.end)}</p>
        <strong className="year-percent">{result.percent.toLocaleString(t('de-DE'))} %</strong>
        <progress aria-label={t('Schuljahresfortschritt')} value={result.done} max={result.total}/>
        <p>{result.done} {t('von')} {result.total} {both('Kalendertagen abgeschlossen','calendar days completed')}</p>
        <h3>{today<dates.start?both('Das Schuljahr beginnt noch.','The school year has not started yet.'):!result.left?both('Schuljahr geschafft!','School year complete!'):result.left===1?both('Heute ist der letzte Tag!','Today is the last day!'):both('Noch '+result.left+' Tage einschließlich heute',result.left+' days left including today')}</h3>
      </div>:<p>{c.state?both('Für dieses Jahr fehlen Ferientermine. Wähle eigene Daten.','No holiday dates for this year. Choose custom dates.'):both('Wähle dein Bundesland oder einen eigenen Zeitraum.','Select your state or set custom dates.')}</p>)}
      {!settings && (custom || c.state) && <small>{both("Änderbar unter Einstellungen → Schuljahr","Change in Settings → School year")}</small>}
      {settings && <><p className="muted">{both('Die Automatik zählt alle Kalendertage zwischen den Sommerferien, vom ersten bis zum letzten Wochentag (Montag bis Freitag). Regionale Ausnahmen kannst du selbst einstellen.','Automatic mode counts all calendar days between summer breaks, from the first to the last weekday. Use custom dates for local exceptions.')}</p>
      <small>{both('Quelle','Source')} · KMK 2025–2030 · {both('Im JSON-Backup gespeichert','Saved in the JSON backup')}</small></>}
    </section>
  </>
}
