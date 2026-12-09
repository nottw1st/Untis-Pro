import { type ChangeEvent, useEffect, useMemo, useState } from 'react'
import { emptyEntry, type AppData, type EntryType, type PlanEntry, types } from './types'
import { exportData, loadData, saveData, sampleData } from './storage'
import { formatMinutes, layoutDay, mergeShared, minutes, timeBounds } from './weekGrid'
import { buildRoomDirectory, indexRoomBookings, roomLabel, roomStatus, type RoomStatus } from './roomSearch'
import { parseBackup } from './backup'
import { buildTeacherDirectory, formatTeacherName, resolveTeacherNames, searchKey as normal, teacherCodeKey, teacherMatches, type Teacher } from './teachers'
import { applyAppearance, readAppearance, saveAppearance, systemDarkQuery, type Appearance } from './appearance'
import { AppearanceSettings } from './AppearanceSettings'
import { LiquidNavigation } from './LiquidNavigation'
import { GradeTool } from './GradeTool'
import { SchoolYear, freeFor } from './schoolTools'
import brandIcon from './untus-pro.svg?inline'

type Tab = 'now' | 'search' | 'room' | 'tools' | 'settings'
type SettingsTab = 'appearance' | 'backup' | 'import' | 'entries' | 'teachers' | 'times'

const navigation: { tab: Tab; label: string }[] = [
  { tab: 'now', label: 'Übersicht' },
  { tab: 'search', label: 'Stundenplan' },
  { tab: 'room', label: 'Räume' },
  { tab: 'tools', label: 'Tools' },
  { tab: 'settings', label: 'Einstellungen' }
]

const settingsSections: { tab: SettingsTab; label: string }[] = [
  { tab: 'appearance', label: 'Erscheinungsbild' },
  { tab: 'backup', label: 'Datensicherung' },
  { tab: 'import', label: 'Screenshots importieren' },
  { tab: 'entries', label: 'Einträge' },
  { tab: 'teachers', label: 'Lehrkräfte' },
  { tab: 'times', label: 'Stundenzeiten' }
]

function AppIcon({ kind }: { kind: Tab }) {
  const paths: Record<Tab, React.ReactNode> = {
    // The glass lens redraws SVG paths and circles on its canvas.
    tools: <path d="M6 7h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3ZM9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18M12 12v3"/>,
    now: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v5l3 2" /></>,
    search: <><circle cx="10.8" cy="10.8" r="5.8" /><path d="m15 15 4.1 4.1" /></>,
    room: <><path d="M5 20h14M7 20V5.5A1.5 1.5 0 0 1 8.5 4h7A1.5 1.5 0 0 1 17 5.5V20" /><path d="M13.5 12h.2" /></>,
    settings: <><path d="M5 7h14M5 12h14M5 17h14" /><circle cx="9" cy="7" r="2" /><circle cx="15" cy="12" r="2" /><circle cx="10.5" cy="17" r="2" /></>
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>
}
const weekday = (date: string) => date ? new Intl.DateTimeFormat('de-DE', { weekday: 'long' }).format(new Date(`${date}T12:00:00`)) : ''
const today = () => new Date().toLocaleDateString('sv-SE')
const timeToNumber = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5))
const inRange = (entry: PlanEntry, t: string) => timeToNumber(entry.start) <= timeToNumber(t) && timeToNumber(entry.end) > timeToNumber(t)
const occursOn = (entry: PlanEntry, date: string) => { if (!entry.weekly) return entry.date === date; if (date < entry.date) return false; const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${entry.date}T00:00:00Z`)) / 86400000); return days % (7 * (entry.intervalWeeks || 1)) === 0 }
const subjectExplanation = (subject:string) => subject.trim().toLowerCase() === 'f-fw spr' ? 'Französisch in der sprachlichen Fachwelt' : subject.trim().toLowerCase() === 'ilv' ? 'Vorbereitung in der 9. Klasse auf das Überspringen der 11. Klasse' : ''
const cancelled = (entry: PlanEntry, date: string, all: PlanEntry[]) => entry.type !== 'Entfall' && !!entry.className && all.some(x => !x.archived && x.type === 'Entfall' && occursOn(x,date) && normal(x.className) === normal(entry.className) && x.start <= entry.start && x.end >= entry.end && (!x.subject || normal(x.subject) === normal(entry.subject)) && (!x.teacherCode || normal(x.teacherCode) === normal(entry.teacherCode)))
const activeOn = (entries: PlanEntry[], date: string, clock: string) => entries.filter(entry =>
  !entry.archived && entry.type !== 'Entfall' && occursOn(entry, date) && inRange(entry, clock) && !cancelled(entry, date, entries)
).map(entry => ({ ...entry, date }))
function useClock() { const [now,setNow] = useState(() => new Date()); useEffect(() => { const refresh=()=>setNow(new Date()); const timer=setInterval(refresh, 15000); document.addEventListener('visibilitychange',refresh); window.addEventListener('focus',refresh); return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh)} },[]); return now }
const localDate = (date: Date) => date.toLocaleDateString('sv-SE')
function datesInWeek(date: string, days = 5) {
  const monday = new Date(`${date}T12:00:00`)
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7)
  return Array.from({ length: days }, (_, offset) => {
    const day = new Date(monday)
    day.setDate(day.getDate() + offset)
    return localDate(day)
  })
}

function Field({ label, children }: { label: string, children: React.ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }

type RoomCheck = { room: string; date: string; clock: string }
type RoomDirectory = ReturnType<typeof buildRoomDirectory>
const roomStatusLabel: Record<RoomStatus, string> = { frei: 'Frei', besetzt: 'Besetzt', unklar: 'Überschneidung' }

function RoomStatusCard({ room, bookings }: { room: string; bookings: PlanEntry[] }) {
  const status = roomStatus(bookings)
  return <>
    <div className={`room-status ${status}`} role="status"><span>{roomLabel(room)}</span><strong>{status === 'unklar' ? 'Unklar' : roomStatusLabel[status]}</strong></div>
    {status === 'unklar' && <p className="warning">Datenfehler. Für diesen Raum überschneiden sich Belegungen.</p>}
    {bookings.length > 0 && <div className="card-list">{mergeShared(bookings).map(entry => <PlanCard key={entry.id} entry={entry} />)}</div>}
  </>
}

function RoomOverview({ rooms, active, onOpenRoom }: { rooms: RoomDirectory; active: PlanEntry[]; onOpenRoom: (room: string) => void }) {
  const bookings = indexRoomBookings(active, rooms.keyOf)
  const groups: Record<RoomStatus, string[]> = { frei: [], besetzt: [], unklar: [] }
  for (const room of rooms.rooms) groups[roomStatus(bookings.get(rooms.keyOf(room)) ?? [])].push(room)

  return <section className="room-overview" aria-labelledby="room-overview-heading">
    <h3 id="room-overview-heading">Räume jetzt</h3>
    <div className="room-overview-groups">{(['frei', 'besetzt', 'unklar'] as const).filter(status => status !== 'unklar' || groups[status].length > 0).map(status => <details className="overview-activity" key={status}>
      <summary><span className={`room-indicator ${status}`} aria-hidden="true" />{roomStatusLabel[status]} ({groups[status].length})</summary>
      {groups[status].length ? <ul className="room-overview-list">{groups[status].map(room => <li key={room}>
        <button type="button" onClick={() => onOpenRoom(room)}>{roomLabel(room)}</button>
      </li>)}</ul> : <p className="muted">{status === 'frei' ? 'Kein freier Raum.' : 'Kein belegter Raum.'}</p>}
    </details>)}</div>
  </section>
}
function EntryEditor({ entry, onChange, onDelete }: { entry: PlanEntry, onChange: (e: PlanEntry) => void, onDelete?: () => void }) {
  const change = (key: keyof PlanEntry, value: string) => onChange({ ...entry, [key]: value })
  return <article className="entry-editor">
    <div className="entry-actions"><strong>{entry.type} · {entry.date}</strong>{onDelete && <button className="danger text-button" onClick={onDelete}>Löschen</button>}</div>
    <div className="form-grid">
      <Field label="Datum"><input type="date" value={entry.date} onChange={e => change('date', e.target.value)} /></Field>
      <Field label="Wochentag"><input value={entry.weekday ?? weekday(entry.date)} onChange={e => change('weekday', e.target.value)} /></Field>
      <Field label="Beginn"><input type="time" value={entry.start} onChange={e => change('start', e.target.value)} /></Field>
      <Field label="Ende"><input type="time" value={entry.end} onChange={e => change('end', e.target.value)} /></Field>
      <Field label="Stunde"><input value={entry.period} onChange={e => change('period', e.target.value)} /></Field>
      <Field label="Klasse / Kurs"><input value={entry.className} onChange={e => change('className', e.target.value)} /></Field>
      <Field label="Fach"><input value={entry.subject} onChange={e => change('subject', e.target.value)} /></Field>
      <Field label="Lehrkraft-Kürzel"><input value={entry.teacherCode} onChange={e => change('teacherCode', e.target.value)} /></Field>
      <Field label="Name (optional)"><input placeholder="Nachname, Vorname" value={entry.teacherName} onChange={e => change('teacherName', e.target.value)} /></Field>
      <Field label="Raum"><input value={entry.room} onChange={e => change('room', e.target.value)} /></Field>
      <Field label="Typ"><select value={entry.type} onChange={e => change('type', e.target.value)}>{types.map(x => <option key={x}>{x}</option>)}</select></Field>
      <label className="check"><input type="checkbox" checked={!!entry.weekly} onChange={e => onChange({ ...entry, weekly: e.target.checked })} /> Wiederholung ab Datum</label>
      {entry.weekly && <Field label="Rhythmus"><select value={entry.intervalWeeks || 1} onChange={e=>onChange({...entry,intervalWeeks:Number(e.target.value)})}><option value={1}>Jede Woche</option><option value={2}>Alle zwei Wochen</option></select></Field>}
      <Field label="Hinweis"><input value={entry.note ?? ''} onChange={e => change('note', e.target.value)} /></Field>
    </div>
  </article>
}

export default function App() {
  const [data, setData] = useState<AppData>(loadData)
  const [appearance, setAppearance] = useState(readAppearance)
  const [tab, setTab] = useState<Tab>('now')
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance')
  const [planQuery, setPlanQuery] = useState('')
  const [roomCheck, setRoomCheck] = useState<RoomCheck | null>(null)
  const openPlan = (query = '') => { setPlanQuery(query); setTab('search') }
  const [notice, setNotice] = useState('')
  const update = (updater: (d: AppData) => AppData) => setData(current => { const next = updater(current); saveData(next); return next })
  useEffect(() => { saveData(data) }, [data])
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  useEffect(() => {
    const media = window.matchMedia(systemDarkQuery)
    const refresh = () => applyAppearance(appearance, media.matches)
    refresh()
    media.addEventListener('change', refresh)
    return () => media.removeEventListener('change', refresh)
  }, [appearance])
  function changeAppearance(value: Appearance) {
    setAppearance(value)
    saveAppearance(value)
  }
  const resolvedData = useMemo(() => resolveTeacherNames(data), [data])
  const rooms = useMemo(() => buildRoomDirectory(data.entries, data.roomAliases), [data.entries, data.roomAliases])
  const props = { data: resolvedData, update, notice, setNotice }
  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><img className="brand-mark" src={brandIcon} alt="" width="44" height="44" /><h1>Untis <span>Pro</span></h1></div>
      <LiquidNavigation items={navigation} selected={tab} glass={appearance.glass} icon={key => <AppIcon kind={key} />}
        onSelect={key => { if (key === 'room' && tab !== 'room') setRoomCheck(null); setTab(key) }} />
    </header>
    {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')}>×</button></div>}
    <main className="content">
      {tab === 'now' && <Now {...props} rooms={rooms} onOpenPlan={openPlan} onOpenBackup={() => { setSettingsTab('backup'); setTab('settings') }} onOpenRoom={check => { setRoomCheck(check); setTab('room') }} />}
      {tab === 'search' && <Search {...props} rooms={rooms} initialQuery={planQuery} />}
      {tab === 'room' && <Room {...props} rooms={rooms} initialCheck={roomCheck} />}
      <div hidden={tab !== 'tools'}><Tools /></div>
      {tab === 'settings' && <>
        <h2>Einstellungen</h2>
        <div className="search-modes" role="group" aria-label="Einstellungsbereich">
          {settingsSections.map(({tab: key, label}) => <button key={key} type="button" className={settingsTab === key ? 'primary' : ''} aria-pressed={settingsTab === key} onClick={() => setSettingsTab(key)}>{label}</button>)}
        </div>
        {settingsTab === 'appearance' ? <AppearanceSettings appearance={appearance} onChange={changeAppearance} /> :
          settingsTab === 'import' ? <Import {...props} /> : <Manage {...props} rawData={data} section={settingsTab} />}
      </>}
    </main>
  </div>
}

function Now({ data, rooms, onOpenPlan, onOpenBackup, onOpenRoom }: { data: AppData; rooms: RoomDirectory; onOpenPlan: (query?: string) => void; onOpenBackup: () => void; onOpenRoom: (check: RoomCheck) => void }) {
  const now=useClock(); const date=localDate(now), clock=now.toTimeString().slice(0,5)
  const active = activeOn(data.entries, date, clock)
  const classes = useMemo(() => [...new Set(data.entries.filter(e => !e.archived && e.className).map(e => e.className))].sort((a,b) => a.localeCompare(b,'de',{numeric:true})), [data.entries])
  const [selectedClass, setSelectedClass] = useState(() => localStorage.getItem('schulplan-selected-class') ?? data.entries.find(e => e.id.startsWith('verified-8d-v1-'))?.className ?? '')
  const planClass = classes.includes(selectedClass) ? selectedClass : ''
  const personal = (e: PlanEntry) => !!planClass && e.className === planClass && (e.type === 'Unterricht' || e.type === 'Vertretung') && !e.id.startsWith('verified-parallel-')
  const mine = active.filter(personal)
  const upcoming = Array.from({length:8},(_,offset)=>{const d=new Date(now);d.setDate(d.getDate()+offset);const day=localDate(d);return data.entries.filter(e=>!e.archived && personal(e) && occursOn(e,day) && !cancelled(e,day,data.entries) && (offset>0 || e.start>clock)).map(e=>({...e,date:day}))}).flat().sort((a,b)=>`${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))
  const next=upcoming.length ? upcoming.filter(e=>e.date===upcoming[0].date && e.start===upcoming[0].start) : []
  return <>
    <div className="title-row today-heading">
      <div><h2>Übersicht</h2><p className="muted">{now.toLocaleDateString('de-DE',{dateStyle:'full'})} · laut eingetragenem Plan</p></div>
      <time className="today-clock" dateTime={clock}><AppIcon kind="now" />{clock}</time>
    </div>
    {classes.length ? <div className="overview-actions">
      <Field label="Meine Klasse"><select value={planClass} onChange={event => {
        setSelectedClass(event.target.value)
        localStorage.setItem('schulplan-selected-class', event.target.value)
      }}><option value="">Klasse wählen</option>{classes.map(value => <option key={value}>{value}</option>)}</select></Field>
      <button type="button" onClick={() => onOpenPlan(planClass)}>Wochenplan öffnen</button>
    </div> : <div className="manage-actions"><button className="primary" onClick={onOpenBackup}>Plandaten importieren</button></div>}
    {planClass && <div className="lesson-overview">
      <section className="lesson-panel current" aria-labelledby="current-lesson">
        <h3 id="current-lesson">Aktuelle Stunde</h3>
        <div className="card-list">{mine.length ? mine.map(e => <PlanCard key={e.id} entry={{ ...e, date }} />) : <Empty text="Aktuell ist keine Stunde eingetragen." />}</div>
      </section>
      <section className="lesson-panel next" aria-labelledby="next-lesson">
        <h3 id="next-lesson">Nächste Stunde</h3>
        <div className="card-list">{next.length ? next.map(e => <PlanCard key={e.id} entry={e} />) : <Empty text="In den nächsten sieben Tagen ist keine weitere Stunde eingetragen." />}</div>
      </section>
    </div>}
    {rooms.rooms.length > 0 && <RoomOverview rooms={rooms} active={active} onOpenRoom={room => onOpenRoom({ room, date, clock })} />}
    <details className="overview-activity">
      <summary>Aktuelle Termine in der Schule ({active.length})</summary>
      <div className="card-list">{active.length ? active.map(e => <PlanCard key={e.id} entry={{ ...e, date }} />) : <Empty text="Für diesen Zeitpunkt ist keine Belegung eingetragen." />}</div>
    </details>
  </>
}

function Search({ data, rooms, initialQuery }: { data: AppData; rooms: RoomDirectory; initialQuery: string }) {
  const now=useClock(), currentDate=localDate(now), clock=now.toTimeString().slice(0,5)
  const [query, setQuery] = useState(initialQuery); const [date, setDate] = useState(today()); const [time, setTime] = useState('08:30')
  const [mode, setMode] = useState<'now'|'day'|'time'|'week'>(initialQuery ? 'week' : 'now')
  const [selection, setSelection] = useState<
    { kind: 'teacher'; teacher: Teacher } | { kind: 'room' | 'class'; value: string } | null
  >(initialQuery ? { kind: 'class', value: initialQuery } : null)
  const needle = normal(query.trim())
  const directory = useMemo(() => buildTeacherDirectory(data.entries), [data.entries])
  const candidates = useMemo(() => {
    return directory.teachers.filter(teacher => teacherMatches(teacher, query))
  }, [directory, query])
  const candidateIds = useMemo(() => new Set(candidates.map(teacher => teacher.id)), [candidates])
  const matchingRooms = useMemo(() => {
    return rooms.rooms.filter(room => rooms.matches(room, query)).sort((a, b) =>
      Number(rooms.matches(b, query, true)) - Number(rooms.matches(a, query, true))
    ).slice(0, 10)
  }, [rooms, query])
  const exactRoom = matchingRooms.find(room => rooms.matches(room, query, true))
  const searchedRoom = selection?.kind === 'room' ? selection.value : !selection ? exactRoom : undefined
  const matchingClasses = useMemo(() => {
    if (!needle) return []
    const names = data.entries.filter(entry => !entry.archived && normal(entry.className).includes(needle)).map(entry => entry.className)
    return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'de', { numeric: true })).slice(0, 10)
  }, [data.entries, needle])
  const selectTeacher = (candidate: Teacher) => {
    setSelection({ kind: 'teacher', teacher: candidate })
    setQuery(candidate.name || candidate.code)
    setDate(currentDate)
    setMode('week')
  }
  const selectPlan = (kind: 'room' | 'class', value: string) => {
    setSelection({ kind, value })
    setQuery(value)
    if (kind === 'class') {
      if (mode === 'now') setDate(currentDate)
      setMode('week')
    }
  }
  const matches = (entry: PlanEntry) => {
    if (searchedRoom) return rooms.matches(entry.room, searchedRoom, true)
    if (selection?.kind === 'class') return normal(entry.className) === normal(selection.value)
    const teacherId = directory.entryTeacherId(entry)
    if (selection?.kind === 'teacher') return teacherId === selection.teacher.id
    return !needle || (!!teacherId && candidateIds.has(teacherId)) || rooms.matches(entry.room, query) ||
      [entry.className, entry.subject].some(value => normal(value).includes(needle))
  }
  const entriesOn = (day:string) => data.entries.filter(e=>!e.archived && occursOn(e,day) && !cancelled(e,day,data.entries) && matches(e)).map(e=>({...e,date:day})).sort((a,b)=>a.start.localeCompare(b.start))
  const results = (entries:PlanEntry[], empty:string) => <div className="card-list">{entries.length ? entries.map(e=><PlanCard key={`${e.id}-${e.date}`} entry={e}/>) : <Empty text={empty}/>}</div>
  const active = mode==='now' ? activeOn(data.entries, currentDate, clock).filter(matches).sort((a,b)=>a.start.localeCompare(b.start)) : []
  const timed = mode==='time' && time ? activeOn(data.entries, date, time).filter(matches).sort((a,b)=>a.start.localeCompare(b.start)) : []
  const fullDay = mode==='day' ? entriesOn(date) : []
  const upcoming = mode==='now' ? Array.from({length:15},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()+i);const day=localDate(d);return entriesOn(day).filter(e=>e.type!=='Entfall' && (i>0 || e.start>clock))}).flat().sort((a,b)=>`${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)) : []
  const next = upcoming.length ? upcoming.filter(e=>e.date===upcoming[0].date && e.start===upcoming[0].start) : []
  const weekDates = datesInWeek(date)
  return <><div className="title-row"><div><p className="eyebrow">Plan durchsuchen</p><h2>Lehrkräfte, Räume und Klassen</h2></div></div>
    <label className="search-box"><AppIcon kind="search" /><input
      value={query}
      onChange={event => { setQuery(event.target.value); setSelection(null) }}
      onKeyDown={event => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing || selection) return
        if (exactRoom) selectPlan('room', exactRoom)
        else if (matchingRooms.length === 1 && !candidates.length && !matchingClasses.length) selectPlan('room', matchingRooms[0])
      }}
      enterKeyHint="search"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      placeholder="z. B. Müller, B2.14, Turnhalle oder 8d"
      aria-label="Lehrkraft, Raum oder Klasse suchen"
    /></label>
    {!selection && matchingRooms.length > 0 && <div className="teacher-suggestions" role="group" aria-label="Raumvorschläge"><span>Räume</span><div>{matchingRooms.map(value => <button type="button" key={value} onClick={() => selectPlan('room', value)}>{roomLabel(value)}</button>)}</div></div>}
    {!selection && candidates.length>0 && <div className="teacher-suggestions" role="group" aria-label="Lehrkraftvorschläge"><span>Lehrkräfte</span><div>{candidates.slice(0, 10).map(c=><button key={c.id} onClick={()=>selectTeacher(c)}>{c.name || c.code}{c.name && c.code ? ` (${c.code})` : ''}</button>)}</div></div>}
    {!selection && matchingClasses.length > 0 && <div className="teacher-suggestions" role="group" aria-label="Klassenvorschläge"><span>Klassen und Kurse</span><div>{matchingClasses.map(value => <button key={value} type="button" onClick={() => selectPlan('class', value)}>{value}</button>)}</div></div>}
    {selection && <div className="manage-actions"><button className="text-button" onClick={() => { setSelection(null); setQuery('') }}>Auswahl aufheben</button></div>}
    <div className="search-modes" role="group" aria-label="Suchzeitraum">{([['now','Jetzt'],['day','Ganzer Tag'],['time','Datum und Uhrzeit'],['week','Wochenplan']] as const).map(([key,label])=><button key={key} className={mode===key?'primary':''} aria-pressed={mode===key} onClick={()=>setMode(key)}>{label}</button>)}</div>
    {mode!=='now' && <div className="search-date"><Field label={mode==='week'?'Datum innerhalb der Woche':'Datum'}><input type="date" value={date} onChange={e=>setDate(e.target.value || today())} /></Field>{mode==='time' && <Field label="Uhrzeit"><input type="time" value={time} onChange={e=>setTime(e.target.value)} /></Field>}</div>}
    <p className="muted">Laut eingetragenem Plan. {!searchedRoom && 'Mit * markierte Namen wurden anhand des Nachnamenanfangs automatisch zugeordnet.'} {mode==='now' && `Gerätezeit: ${clock} Uhr.`}</p>
    {mode==='now' && <><h3>Jetzt</h3>{searchedRoom ? <RoomStatusCard room={searchedRoom} bookings={active} /> : results(active,'Für diesen Zeitpunkt ist kein passender Termin eingetragen.')}{(!searchedRoom || next.length > 0) && <><h3>Als Nächstes</h3>{results(next,'In den nächsten 14 Tagen ist kein weiterer Termin eingetragen.')}</>}</>}
    {mode==='day' && <><h3>Ganzer Tag · {date}</h3>{searchedRoom && fullDay.every(entry => entry.type === 'Entfall') ? <RoomStatusCard room={searchedRoom} bookings={[]} /> : results(fullDay,'Für dieses Datum ist kein passender Termin eingetragen.')}</>}
    {mode==='time' && time && <><h3>Am {date} um {time} Uhr</h3>{searchedRoom ? <RoomStatusCard room={searchedRoom} bookings={timed} /> : results(timed,'Für diesen Zeitpunkt ist kein passender Termin eingetragen.')}</>}
    {mode==='week' && <><h3>Wochenplan {selection ? `· ${selection.kind === 'teacher' ? selection.teacher.name || selection.teacher.code : selection.kind === 'room' ? roomLabel(selection.value) : selection.value}` : ''}</h3><p className="muted">Leere Felder bedeuten: Es liegen keine passenden Plandaten vor.</p>{needle ? <WeekGrid dates={weekDates} results={weekDates.map(entriesOn)} allEntries={data.entries} periodTimes={data.periodTimes}/> : <Empty text="Suche nach einer Lehrkraft, Klasse oder einem Raum, um den Wochenplan zu sehen."/>}<details className="abbreviation-help"><summary>Fachkürzel erklärt</summary><p><strong>SOL</strong> · Selbstorganisiertes Lernen<br/><strong>FW</strong> · Fachwelt, eine Etage für bestimmte Fächer<br/><strong>Spr</strong> · sprachliche Fachwelt; z. B. F-FW Spr: Französisch in der sprachlichen Fachwelt<br/><strong>ILV</strong> · Vorbereitung in der 9. Klasse auf das Überspringen der 11. Klasse<br/><strong>Smd / Swd</strong> · Sport männlich / weiblich<br/><strong>OGTS</strong> · Offene Ganztagsschule</p></details></>}
  </>
}

function WeekGrid({dates,results,allEntries,periodTimes}:{dates:string[],results:PlanEntry[][],allEntries:PlanEntry[],periodTimes:AppData['periodTimes']}) {
  const [selected,setSelected]=useState<PlanEntry|null>(null)
  const schoolWeek=dates.flatMap(day=>allEntries.filter(e=>!e.archived && occursOn(e,day)))
  const bounds=timeBounds(schoolWeek,periodTimes)
  const height=bounds ? (bounds.end-bounds.start)*1.5 : 240
  const visibleSelected=selected && dates.includes(selected.date) && results.some(day=>day.some(e=>e.id===selected.id && e.date===selected.date)) ? selected : null
  return <div className="schedule-scroll"><div className="schedule" aria-label="Wochenplan Montag bis Freitag">
    <div className="schedule-head"><div className="schedule-corner">Zeit</div>{dates.map(day=><div className="schedule-day-title" key={day}><strong>{weekday(day)}</strong><span>{new Date(`${day}T12:00:00`).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</span></div>)}</div>
    <div className="schedule-body" style={{height}}><div className="schedule-times">{bounds?.ticks.map(t=><span key={t} style={{top:(t-bounds.start)*1.5}}>{formatMinutes(t)}</span>)}</div>
      {dates.map((day,index)=><div className="schedule-column" key={day} aria-label={weekday(day)}>
        {bounds?.ticks.map(t=><div className="schedule-line" key={t} style={{top:(t-bounds.start)*1.5}}/>)}
        {bounds && layoutDay(mergeShared(results[index])).map(({entry,lane,lanes})=><button type="button" className={`schedule-event ${entry.type==='Sprechstunde'?'office':''} ${entry.type==='Entfall'?'cancelled':''}`} key={`${entry.id}-${day}`} style={{top:(minutes(entry.start)-bounds.start)*1.5,height:(minutes(entry.end)-minutes(entry.start))*1.5,left:`calc(${lane*100/lanes}% + 2px)`,width:`calc(${100/lanes}% - 4px)`}} onClick={()=>setSelected(entry)} aria-label={[entry.start+'–'+entry.end,entry.type,entry.subject,entry.className,entry.room,entry.teacherName || entry.teacherCode].filter(Boolean).join(' · ')} title="Details anzeigen">
          <strong>{entry.type==='Sprechstunde'?'Sprechstunde':entry.type==='Entfall'?`Entfall ${entry.subject}`:entry.subject}</strong><span>{entry.start}–{entry.end}</span>{(entry.className || entry.room) && <span>{[entry.className,entry.room].filter(Boolean).join(' · ')}</span>}{(entry.teacherName || entry.teacherCode) && <span>{entry.teacherName || entry.teacherCode}{entry.teacherNameIsInferred?' *':''}</span>}{entry.teacherIdentityUncertain && <span>Person nicht zugeordnet</span>}
        </button>)}
      </div>)}
    </div>
  </div>{visibleSelected && <div className="schedule-details"><div className="entry-actions"><strong>Termindetails</strong><button className="text-button" onClick={()=>setSelected(null)}>Schließen</button></div><PlanCard entry={visibleSelected}/></div>}</div>
}

function SwitchView({labels, second, change}: {labels:[string,string]; second:boolean; change:(value:boolean)=>void}) {
  return <div className="search-modes tool-switch">
    {labels.map((label,i)=><button key={label} aria-pressed={second===(i===1)}
      className={second===(i===1)?'primary':''} onClick={()=>change(i===1)}>{label}</button>)}
  </div>
}

function Tools() {
  const [year,setYear]=useState(false)
  const now=useClock()
  return <>
    <SwitchView labels={['Notenspiegel','Schuljahresfortschritt']} second={year} change={setYear}/>
    <div hidden={year}><GradeTool /></div>
    <div hidden={!year}><SchoolYear today={localDate(now)}/></div>
  </>
}

function Room({ data, rooms, initialCheck }: { data: AppData; rooms: RoomDirectory; initialCheck: RoomCheck | null }) {
  const [finder,setFinder]=useState(false)
  const [duration,setDuration]=useState('45')
  const [room, setRoom] = useState(initialCheck?.room ?? '')
  const [date, setDate] = useState(initialCheck?.date ?? today())
  const [clock, setClock] = useState(() => initialCheck?.clock ?? new Date().toTimeString().slice(0, 5))
  const ready = !!(room && date && clock)
  const bookings = ready ? activeOn(data.entries, date, clock).filter(entry => rooms.matches(entry.room, room, true)) : []
  const end=minutes(clock)+Number(duration)
  const valid=!!date && /^\d+$/.test(duration) && Number(duration)>0 && end<=1440
  const day=finder && valid ? data.entries.filter(e=>!e.archived && e.type!=='Entfall' && occursOn(e,date) && !cancelled(e,date,data.entries)) : []
  const free=freeFor(rooms,day,clock,formatMinutes(end))
  return <>
    <SwitchView labels={['Raumstatus','Raumfinder']} second={finder} change={setFinder}/>
    {finder ? <>
      <h2>Raumfinder</h2>
      <p className="muted">Welche Räume sind laut eingetragenem Plan durchgehend frei?</p>
      <div className="filter-card">
        <Field label="Datum"><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></Field>
        <Field label="Ab"><input type="time" value={clock} onChange={e=>setClock(e.target.value)}/></Field>
        <Field label="Dauer in Minuten"><input inputMode="numeric" value={duration} onChange={e=>setDuration(e.target.value)}/></Field>
      </div>
      <div role="status">{!valid ? <p>Wähle Datum, Beginn und eine positive ganze Minutenzahl bis spätestens Mitternacht.</p>
        : !rooms.rooms.length ? <p>Im Plan sind noch keine Räume eingetragen.</p>
        : <><h3>{free.length} von {rooms.rooms.length} frei · {clock}–{formatMinutes(end)}</h3>
          <p className="muted">Fehlende Belegungen gelten als frei. Tippe auf einen Raum für den Status zur Startzeit.</p></>}</div>
      {valid && <div className="room-chips">{free.map(value=><button key={value} className="room-chip frei" onClick={()=>{setRoom(value);setFinder(false)}}>{roomLabel(value)}</button>)}</div>}
    </> : <>
    <h2>Raumstatus</h2>
    <p className="muted">Belegung laut eingetragenem Plan</p>
    <div className="filter-card">
      <Field label="Raum"><select value={room} onChange={e => setRoom(e.target.value)}><option value="">{rooms.rooms.length ? 'Raum wählen' : 'Keine Räume eingetragen'}</option>{rooms.rooms.map(value => <option key={value} value={value}>{roomLabel(value)}</option>)}</select></Field>
      <Field label="Datum"><input type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
      <Field label="Uhrzeit"><input type="time" value={clock} onChange={e => setClock(e.target.value)} /></Field>
    </div>
    {ready && <RoomStatusCard room={room} bookings={bookings} />}
    </>}
  </>
}

function Import({ data, update, setNotice }: { data: AppData, update: (u: (d: AppData) => AppData) => void, setNotice: (s:string)=>void }) {
  const [recognized, setRecognized] = useState<PlanEntry[]>([]); const [busy, setBusy] = useState(false); const [source, setSource] = useState('')
  const [drafts, setDrafts] = useState<PlanEntry[]>(() => { try { return JSON.parse(localStorage.getItem('schulplan-review.v1') || '[]') } catch { return [] } }); const [draftIndex, setDraftIndex] = useState(0)
  const updateDrafts = (rows: PlanEntry[]) => { setDrafts(rows); localStorage.setItem('schulplan-review.v1', JSON.stringify(rows)) }
  const [reference, setReference] = useState('')
  const readReview = async (e: ChangeEvent<HTMLInputElement>) => { const f=e.target.files?.[0]; if (!f) return; try { const parsed=JSON.parse(await f.text()); if (parsed.kind !== 'schulplan-review-v1' || !Array.isArray(parsed.entries)) throw Error(); updateDrafts(parsed.entries); setDraftIndex(0); setNotice(`${parsed.entries.length} ungeprüfte Vorschläge geladen. Jeder Eintrag muss einzeln bestätigt werden.`) } catch { setNotice('Die Prüfliste konnte nicht gelesen werden.') } }
  const acceptDraft = () => { const entry=drafts[draftIndex]; if (!entry || !entry.date || !entry.start || !entry.end || entry.end <= entry.start) { setNotice('Bitte gültiges Datum und gültige Zeiten eintragen.'); return } update(d=>({...d,entries:[...d.entries,{...entry,id: globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(36).slice(2)}`}],lastImport:{source:'Einzeln geprüfte OCR-Prüfliste',at:new Date().toISOString()}})); const next=drafts.filter((_,i)=>i!==draftIndex); updateDrafts(next); setDraftIndex(Math.max(0,Math.min(draftIndex,next.length-1))); setNotice('Eintrag übernommen. Die übrigen Vorschläge bleiben ungeprüft.') }
  const fileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file) return; setSource(file.name); setBusy(true)
    try { const text = await localOcr(file); setRecognized(parseOcr(text)); setNotice('OCR fertig. Bitte jede Zeile prüfen, bevor du sie speicherst.') } catch (err) { setNotice(`OCR konnte nicht ausgeführt werden: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}. Du kannst unten trotzdem manuell Einträge anlegen.`) } finally { setBusy(false) }
  }
  const saveRecognized = () => { if (!recognized.length) return; update(d => ({ ...d, entries: [...d.entries, ...recognized.map(e => ({...e, weekday: e.weekday || weekday(e.date)}))], lastImport: { source: source || 'manuelle Eingabe', at: new Date().toISOString() } })); setRecognized([]); setNotice('Geprüfte Einträge wurden lokal gespeichert.') }
  return <><p className="eyebrow">Lokaler Datenimport</p><h2>Screenshot prüfen und übernehmen</h2><p className="muted">Bild- und PDF-Dateien werden nur im Browser verarbeitet. Es wird kein Screenshot hochgeladen. OCR erkennt Text, aber keine verlässlichen Tabellenstrukturen – daher ist die Kontrolle verpflichtend.</p>
    <div className="meta-card"><h3>Vorbereitete Prüfliste</h3><p>Eine vorbereitete JSON-Prüfliste enthält OCR-Vorschläge, die du einzeln bestätigen kannst.</p><label className="file-button">Prüfliste auswählen<input type="file" accept="application/json" onChange={readReview} /></label></div>
    {drafts.length>0 && <section className="review"><h3>Prüfung: Vorschlag {draftIndex+1} von {drafts.length}</h3><p className="warning">OCR-Vorschlag: Quelle und alle Felder prüfen. Die Termine wiederholen sich wöchentlich; das angezeigte Datum ist der gewählte Beginn der Wiederholung. Das Foto-Datum steht im Hinweis.</p><label className="file-button">Zugehöriges Bild zum Vergleich öffnen<input type="file" accept="image/*" onChange={e=>{ const f=e.target.files?.[0]; if(f){if(reference)URL.revokeObjectURL(reference);setReference(URL.createObjectURL(f))}}} /></label>{reference && <p><img src={reference} alt="Ausgewählter Original-Screenshot zum Vergleich" style={{maxWidth:'100%',height:'auto'}} /></p>}<EntryEditor entry={drafts[draftIndex]} onChange={entry=>updateDrafts(drafts.map((d,i)=>i===draftIndex?entry:d))}/><div className="import-actions"><button onClick={()=>setDraftIndex(Math.max(0,draftIndex-1))} disabled={draftIndex===0}>Zurück</button><button onClick={()=>setDraftIndex(Math.min(drafts.length-1,draftIndex+1))} disabled={draftIndex===drafts.length-1}>Weiter</button><button className="primary" onClick={acceptDraft}>Diesen Eintrag geprüft übernehmen</button><button onClick={()=>{const next=drafts.filter((_,i)=>i!==draftIndex);updateDrafts(next);setDraftIndex(Math.max(0,Math.min(draftIndex,next.length-1)))}}>Vorschlag verwerfen</button></div></section>}
    <label className="dropzone"><input type="file" accept="image/png,image/jpeg,application/pdf" onChange={fileChange} /><strong>{busy ? 'OCR läuft lokal …' : 'PNG, JPG oder PDF auswählen'}</strong><span>Die Originaldatei wird nicht gespeichert.</span></label>
    <div className="import-actions"><button onClick={() => setRecognized(rows => [...rows, emptyEntry()])}>Zeile manuell hinzufügen</button>{recognized.length > 0 && <button className="primary" onClick={saveRecognized}>Geprüfte {recognized.length} Einträge speichern</button>}</div>
    {recognized.length > 0 && <div className="review"><h3>Prüfansicht</h3><p className="warning">Nicht automatisch übernehmen: korrigiere Datum, Zeiten und alle Felder vor dem Speichern.</p>{recognized.map((e, i) => <EntryEditor key={e.id} entry={e} onChange={next => setRecognized(rows => rows.map((row,j) => j === i ? next : row))} onDelete={() => setRecognized(rows => rows.filter((_,j) => j !== i))} />)}</div>}</>
}

async function localOcr(file: File): Promise<string> {
  const { createWorker } = await import('tesseract.js'); const base = new URL(`${import.meta.env.BASE_URL}ocr/`, document.baseURI).href.replace(/\/$/, ''); const worker = await createWorker('deu', 1, { workerPath: `${base}/worker.min.js`, corePath: base, langPath: base });
  try {
  if (file.type === 'application/pdf') {
    const pdfjs = await import('pdfjs-dist'); const pdfWorker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url'); pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker.default; const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; const page = await pdf.getPage(1); const viewport = page.getViewport({ scale: 2 }); const canvas = document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height; await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise; return (await worker.recognize(canvas)).data.text
  }
  return (await worker.recognize(file)).data.text
  } finally { await worker.terminate() }
}
function parseOcr(text: string): PlanEntry[] {
  const date = today(); const time = text.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*(?:-|–|bis)\s*([01]?\d|2[0-3])[:.]([0-5]\d)\b/g) ?? []
  return (time.length ? time : ['']).map((line, i) => { const parts = line.match(/(\d{1,2})[:.](\d{2}).*?(\d{1,2})[:.](\d{2})/); return { ...emptyEntry(), date, start: parts ? `${parts[1].padStart(2,'0')}:${parts[2]}` : '', end: parts ? `${parts[3].padStart(2,'0')}:${parts[4]}` : '', period: String(i + 1), note: `OCR-Rohtext: ${text.slice(0, 180)}` } })
}

type SettingsProps = {
  data: AppData
  update: (updater: (data: AppData) => AppData) => void
  setNotice: (message: string) => void
}

function Manage({ section, rawData, ...props }: SettingsProps & { rawData: AppData; section: Exclude<SettingsTab, 'appearance' | 'import'> }) {
  if (section === 'backup') return <Backup {...props} data={rawData} />
  if (section === 'teachers') return <Teachers {...props} />
  if (section === 'times') return <PeriodSettings {...props} />
  return <EntrySettings {...props} rawData={rawData} />
}

function Backup({ data, update, setNotice }: SettingsProps) {
  const [backup, setBackup] = useState<{ name: string; data: AppData } | null>(null)

  async function readBackup(file?: File) {
    setBackup(null)
    if (!file) return
    try {
      const incoming = parseBackup(await file.text())
      setBackup({ name: file.name, data: incoming })
    } catch {
      setNotice('Diese Datei ist kein gültiges Untis-Pro-Backup.')
    }
  }

  return <section className="meta-card settings-card">
    <h3>Datensicherung</h3>
    <p>{data.entries.length} Einträge auf diesem Gerät</p>
    {data.lastImport && <p className="muted">{data.lastImport.source} · {new Date(data.lastImport.at).toLocaleString('de-DE')}</p>}
    <div className="manage-actions">
      <label className="file-button">JSON-Backup wählen<input type="file" accept=".json,application/json" onChange={event => {
        void readBackup(event.target.files?.[0])
        event.target.value = ''
      }} /></label>
      <button onClick={() => exportData(data)}>JSON-Backup exportieren</button>
    </div>
    {backup && <div>
      <p>{backup.name} · {backup.data.entries.length} Einträge{data.entries.length > 0 ? ' · Ersetzt die vorhandenen Plandaten' : ''}</p>
      <div className="manage-actions">
        <button className="primary" onClick={() => {
          update(() => backup.data)
          setBackup(null)
          setNotice('Backup wurde lokal importiert.')
        }}>Backup übernehmen</button>
        <button onClick={() => setBackup(null)}>Abbrechen</button>
      </div>
    </div>}
    {!data.entries.length && <button className="text-button" onClick={() => update(current => ({
      ...current, entries: sampleData.entries, teacherNames: { ...sampleData.teacherNames, ...current.teacherNames }
    }))}>Beispieldaten laden</button>}
  </section>
}

function Teachers({ data, update, setNotice }: SettingsProps) {
  const [teacherCode, setTeacherCode] = useState('')
  const [teacherName, setTeacherName] = useState('')
  const codes = [...new Set(data.entries.map(e => teacherCodeKey(e.teacherCode)).filter(Boolean))].sort()
  const names = [...new Set(data.entries.filter(e => e.type === 'Sprechstunde' && e.teacherName).map(e => e.teacherName))].sort((a,b) => a.localeCompare(b,'de'))
  const suggestions = teacherCode ? names.filter(name => normal(name).slice(0,2) === normal(teacherCode).slice(0,2)) : []
  function saveTeacher() {
    if (!teacherCode || !teacherName.trim()) {
      setNotice('Bitte Kürzel und Name angeben.')
      return
    }
    update(current => {
      const teacherNames = Object.fromEntries(Object.entries(current.teacherNames)
        .filter(([code]) => teacherCodeKey(code) !== teacherCode))
      return {
        ...current,
        teacherNames: { ...teacherNames, [teacherCode]: formatTeacherName(teacherName) },
        automaticTeacherCodes: current.automaticTeacherCodes?.filter(code => teacherCodeKey(code) !== teacherCode)
      }
    })
    setNotice('Lehrkraftzuordnung gespeichert.')
  }

  return <section className="meta-card">
    <h3>Lehrkraft-Kürzel zuordnen</h3>
    <p className="muted">Der hier zugeordnete Name gilt für alle Einträge mit diesem Kürzel. Prüfe Namensvorschläge anhand deiner Plandaten.</p>
    <div className="form-grid">
      <Field label="Kürzel"><select value={teacherCode} onChange={e => { setTeacherCode(e.target.value); setTeacherName(data.teacherNames[e.target.value] ?? '') }}><option value="">Kürzel auswählen</option>{codes.map(code => <option key={code}>{code}</option>)}</select></Field>
      <Field label="Name"><input list="teacher-suggestions" value={teacherName} onChange={e => setTeacherName(e.target.value)} placeholder="Nachname, Vorname"/><datalist id="teacher-suggestions">{suggestions.map(name => <option key={name} value={name}/>)}</datalist></Field>
    </div>
    <button onClick={saveTeacher}>Zuordnung bestätigen</button>
  </section>
}

function PeriodSettings({ data, update }: SettingsProps) {
  return <>
    <section className="periods"><h3>Stundenzeiten</h3>{data.periodTimes.map((p,i) => <div key={i} className="period-row"><input value={p.period} aria-label="Stunde" onChange={e => update(d => ({...d, periodTimes: d.periodTimes.map((x,j) => j===i ? {...x, period:e.target.value} : x)}))}/><input type="time" value={p.start} onChange={e => update(d => ({...d, periodTimes: d.periodTimes.map((x,j) => j===i ? {...x, start:e.target.value} : x)}))}/><input type="time" value={p.end} onChange={e => update(d => ({...d, periodTimes: d.periodTimes.map((x,j) => j===i ? {...x, end:e.target.value} : x)}))}/><button className="text-button danger" onClick={() => update(d => ({...d, periodTimes:d.periodTimes.filter((_,j)=>j!==i)}))}>Entfernen</button></div>)}<button onClick={() => update(d => ({...d, periodTimes:[...d.periodTimes,{period:String(d.periodTimes.length+1),start:'08:00',end:'08:45'}]}))}>Stundenzeit hinzufügen</button></section>
  </>
}

function EntrySettings({ data, rawData, update, setNotice }: SettingsProps & { rawData: AppData }) {
  const [draft, setDraft] = useState<PlanEntry | null>(null)
  const [filter, setFilter] = useState('')
  const [week, setWeek] = useState(today)
  const [showArchived, setShowArchived] = useState(false)
  const [limit, setLimit] = useState(30)
  const needle = normal(filter.trim())
  const rooms = useMemo(() => buildRoomDirectory(data.entries, data.roomAliases), [data.entries, data.roomAliases])
  const entries = useMemo(() => data.entries.filter(entry => !!entry.archived === showArchived && (
    !needle || [entry.className, entry.subject, entry.teacherName, entry.teacherCode, entry.type].some(value => normal(value).includes(needle)) || rooms.matches(entry.room, filter)
  )).sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)), [data.entries, filter, needle, rooms, showArchived])
  const weekDates = week ? datesInWeek(week, 7) : []
  const weekEntries = data.entries.filter(entry => !entry.weekly && weekDates.includes(entry.date))
  const rawEntries = useMemo(() => new Map(rawData.entries.map(entry => [entry.id, entry])), [rawData.entries])

  function changeWeek(action: 'archive' | 'delete') {
    if (action === 'delete' && !confirm(`${weekEntries.length} einmalige Einträge dieser Woche endgültig löschen?`)) return
    const belongsToWeek = (entry: PlanEntry) => !entry.weekly && weekDates.includes(entry.date)
    update(current => ({ ...current, entries: action === 'archive'
      ? current.entries.map(entry => belongsToWeek(entry) ? { ...entry, archived: true } : entry)
      : current.entries.filter(entry => !belongsToWeek(entry))
    }))
    setNotice(action === 'archive' ? 'Einmalige Einträge der Woche archiviert.' : 'Einmalige Einträge der Woche gelöscht.')
  }

  function saveEntry(entry: PlanEntry) {
    if (!entry.date || !entry.start || !entry.end || entry.start >= entry.end) {
      setNotice('Bitte prüfe Datum, Beginn und Ende des Eintrags.')
      return
    }
    const prepared = { ...entry, weekday: weekday(entry.date) }
    update(current => ({
      ...current,
      entries: current.entries.some(value => value.id === prepared.id)
        ? current.entries.map(value => value.id === prepared.id ? prepared : value)
        : [...current.entries, prepared]
    }))
    setDraft(null)
    setNotice('Eintrag gespeichert.')
  }

  return <section className="settings-card">
    <div className="overview-actions">
      <Field label="Einträge filtern"><input type="search" value={filter} onChange={event => { setFilter(event.target.value); setLimit(30) }} /></Field>
      <button className="primary" onClick={() => setDraft(emptyEntry())}>Eintrag anlegen</button>
    </div>
    <details className="meta-card"><summary>Alte Wochen verwalten</summary><p className="muted">Diese Aktionen gelten für einmalige Einträge der gewählten Woche. Den wiederkehrenden Wochenplan bearbeitest du in der Liste.</p>
      <Field label="Datum innerhalb der Woche"><input type="date" value={week} onChange={event => setWeek(event.target.value)} /></Field>
      <div className="manage-actions"><button onClick={() => changeWeek('archive')} disabled={!weekEntries.some(entry => !entry.archived)}>Woche archivieren</button><button className="danger" onClick={() => changeWeek('delete')} disabled={!weekEntries.length}>Woche löschen</button></div>
    </details>
    {draft && <section className="review">
      <h3>{data.entries.some(entry => entry.id === draft.id) ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h3>
      <EntryEditor entry={draft} onChange={setDraft} />
      <div className="manage-actions"><button className="primary" onClick={() => saveEntry(draft)}>Speichern</button><button onClick={() => setDraft(null)}>Abbrechen</button></div>
    </section>}
    <h3>Einträge ({entries.length})</h3>
    <label className="check"><input type="checkbox" checked={showArchived} onChange={event => { setShowArchived(event.target.checked); setLimit(30) }} /> Archivierte Einträge anzeigen</label>
    <div className="card-list">{entries.slice(0, limit).map(entry => <div className="manage-entry" key={entry.id}>
      <PlanCard entry={entry} />
      <div><button onClick={() => { setDraft(rawEntries.get(entry.id) ?? entry); window.scrollTo(0, 0) }}>Bearbeiten</button>{showArchived && <button onClick={() => update(current => ({ ...current, entries: current.entries.map(value => value.id === entry.id ? { ...value, archived: false } : value) }))}>Wiederherstellen</button>}<button className="text-button danger" onClick={() => {
        if (confirm('Diesen Eintrag wirklich lokal löschen?')) update(current => ({ ...current, entries: current.entries.filter(value => value.id !== entry.id) }))
      }}>Löschen</button></div>
    </div>)}</div>
    {entries.length > limit && <div className="manage-actions"><button onClick={() => setLimit(limit + 30)}>Weitere Einträge laden</button></div>}
  </section>
}

function PlanCard({ entry }: { entry: PlanEntry }) { return <article className={'plan-card ' + (entry.type === 'Sprechstunde' ? 'office' : '')}><div className="time"><strong>{[entry.start,entry.end].filter(Boolean).join('–')}</strong><span>{entry.date}{entry.period ? ` · ${entry.period}. Std.` : ''}</span></div><div><div className="card-title">{entry.className || (entry.type==='Sprechstunde' ? entry.teacherName : '')} <span className="badge">{entry.type}</span></div>{entry.teacherIdentityUncertain && <p className="muted">Person für diese Sprechstunde nicht zugeordnet</p>}{(entry.subject || entry.room) && <p>{[entry.subject,entry.room].filter(Boolean).join(' · ')}</p>}{subjectExplanation(entry.subject) && <p className="muted">{subjectExplanation(entry.subject)}</p>}{entry.type!=='Sprechstunde' && (entry.teacherName || entry.teacherCode) && <p className="teacher">{entry.teacherName || entry.teacherCode}{entry.teacherName && entry.teacherCode ? ` (${entry.teacherCode})` : ''}{entry.teacherNameIsInferred?' · automatisch zugeordnet':''}</p>}</div></article> }
function Empty({ text }: { text: string }) { return <div className="empty">{text}</div> }
