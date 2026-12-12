import {useEffect,useRef,useState} from 'react'
import {parseBackup} from './backup'
import {both} from './language'
import {loadData} from './storage'
import type {AppData} from './types'

const key='untis-public-source-v1'
type Source={url:string,baseline:string,checked:number}
type Preview={url:string,plan:AppData}
function read():Source|null {
  try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}
}
function snapshot(plan:AppData){
  const {schoolYear,gradeSubjects,...rest}=plan
  return JSON.stringify(rest)
}
async function get(url:string,signal:AbortSignal){
  const response=await fetch(url,{signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'})
  if(!response.ok)throw Error(String(response.status))
  return response
}
export function repository(input:string){
  const match=/^https:\/\/github\.com\/([a-z0-9-]+)\/([a-z0-9_.-]+)\/?$/i.exec(input.trim())
  if(!match||/^\.+$/.test(match[2]))throw Error('URL')
  return match[1]+'/'+match[2]
}
async function download(url:string,signal:AbortSignal){
  const repo=repository(url)
  const list=await (await get('https://api.github.com/repos/'+repo+'/contents',signal)).json()
  const files=list.filter((f:{type:string,name:string})=>f.type==='file'&&/\.json$/i.test(f.name))
  if(files.length!==1)throw Error('files')
  const raw=new URL(files[0].download_url)
  if(raw.origin!=='https://raw.githubusercontent.com'||raw.username||raw.password||raw.search)throw Error('URL')
  const plan=parseBackup(await (await get(raw.href,signal)).text())
  if(plan.entries.some(e=>!e.id||!e.date||!e.start||!e.end||e.start>=e.end))throw Error('data')
  return plan
}

export function GitHubSync({update}:{update:(fn:(old:AppData)=>AppData)=>void}){
  const [source,setSource]=useState(read)
  const [input,setInput]=useState(source?.url??'')
  const [preview,setPreview]=useState<Preview|null>(null)
  const [status,setStatus]=useState('')
  const request=useRef<AbortController|null>(null)
  function save(next:Source|null){
    if(next)localStorage.setItem(key,JSON.stringify(next))
    else localStorage.removeItem(key)
    setSource(next)
  }
  function apply(url:string,plan:AppData,first:boolean){
    update(old=>({...plan,gradeSubjects:old.gradeSubjects,schoolYear:first?plan.schoolYear??old.schoolYear:old.schoolYear??plan.schoolYear}))
    save({url,baseline:snapshot(plan),checked:Date.now()})
    setPreview(null)
    setStatus(both('Plan aktualisiert.','Timetable updated.'))
  }
  async function check(url:string,manual:boolean){
    if(request.current)return
    const controller=new AbortController()
    request.current=controller
    const timeout=setTimeout(()=>controller.abort('timeout'),25000)
    setStatus(both('Prüfe GitHub …','Checking GitHub …'))
    setPreview(null)
    try{
      const previous=read()
      const plan=await download(url,controller.signal)
      if(controller.signal.aborted||JSON.stringify(previous)!==JSON.stringify(read()))return
      if(manual && previous?.url!==url){
        setPreview({url,plan});setStatus('');return
      }
      if(!previous||previous.url!==url)return
      if(snapshot(plan)===previous.baseline){
        save({...previous,checked:Date.now()})
        setStatus(both('Keine neue Version.','No newer version.'))
      }else if(!plan.entries.length||snapshot(loadData())!==previous.baseline){
        setPreview({url,plan})
        setStatus(both('Update pausiert. Lokale Änderungen oder ein leerer Plan erfordern deine Bestätigung.','Update paused. Local edits or an empty timetable require confirmation.'))
      }else apply(url,plan,false)
    }catch{
      if(request.current===controller)setStatus(both('Abruf oder Speicherung fehlgeschlagen. Prüfe Verbindung, öffentliches Repository und JSON-Backup. Bei zu vielen Anfragen später erneut versuchen.','Could not fetch or save. Check your connection, public repository and JSON backup. Retry later if rate limited.'))
    }finally{
      clearTimeout(timeout)
      if(request.current===controller)request.current=null
    }
  }
  useEffect(()=>{
    const refresh=()=>{
      const saved=read()
      if(saved&&!document.hidden&&navigator.onLine&&Date.now()-saved.checked>60000)void check(saved.url,false)
    }
    refresh()
    const timer=setInterval(refresh,15*60000)
    document.addEventListener('visibilitychange',refresh)
    window.addEventListener('online',refresh)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('visibilitychange',refresh)
      window.removeEventListener('online',refresh)
      request.current?.abort()
      request.current=null
    }
  },[])
  return <section className="meta-card settings-card" style={{marginTop:'1rem',overflowWrap:'anywhere'}}>
    <h3>{both('Automatische Updates über GitHub','Automatic updates from GitHub')}</h3>
    <p className="muted">{both('Genau ein JSON-Backup im Hauptordner eines öffentlichen Repositories. Nur ausdrücklich zur Veröffentlichung freigegebene Daten verwenden. GitHub erhält beim Abruf deine IP-Adresse. Die App lädt keine Pläne hoch.','Put one JSON backup in the root of a public repository. Only use data approved for publication. GitHub receives your IP address. This app never uploads plans.')}</p>
    <label className="field">{both('Repository-Link','Repository URL')}<input type="url" autoCapitalize="none" spellCheck={false} placeholder="https://github.com/name/repo" value={input} onChange={e=>{setInput(e.target.value);setPreview(null)}}/></label>
    {source&&<p>{both('Aktiv','Active')} · {source.url}<br/>{both('Zuletzt geprüft','Last checked')} · {new Date(source.checked).toLocaleString()}</p>}
    <div className="manage-actions">
      <button disabled={!input.trim()} onClick={()=>void check(input.trim(),true)}>{both('Jetzt prüfen','Check now')}</button>
      {source&&<button onClick={()=>{request.current?.abort();request.current=null;save(null);setInput('');setPreview(null);setStatus('')}}>{both('Verbindung trennen','Disconnect')}</button>}
    </div>
    <p role="status">{status}</p>
    {preview&&<div>
      <p>{preview.url} · {preview.plan.entries.length} {both('Einträge','entries')}</p>
      <p>{both('Die Übernahme ersetzt deinen lokalen Plan. Exportiere ihn vorher bei Bedarf. Danach prüft die App beim Öffnen und alle 15 Minuten im Vordergrund auf Änderungen. Bei lokalen Planänderungen fragt sie vor dem Ersetzen nach.','Applying replaces your local timetable. Export it first if needed. Updates are checked on opening and every 15 minutes while visible. Local edits require confirmation before replacement.')}</p>
      <div className="manage-actions"><button className="primary" onClick={()=>apply(preview.url,preview.plan,!source||source.url!==preview.url)}>{both('Plan ersetzen und Updates aktivieren','Replace timetable and enable updates')}</button>
      <button onClick={()=>setPreview(null)}>{both('Abbrechen','Cancel')}</button></div>
    </div>}
  </section>
}
