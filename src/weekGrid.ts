import type { PlanEntry } from './types'

export const minutes = (time:string) => /^\d{2}:\d{2}$/.test(time) ? Number(time.slice(0,2))*60+Number(time.slice(3,5)) : NaN
export const formatMinutes = (m:number) => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`

export function timeBounds(entries:PlanEntry[], fallback:{start:string,end:string}[]) {
  const valid=entries.filter(e=>Number.isFinite(minutes(e.start)) && Number.isFinite(minutes(e.end)) && minutes(e.end)>minutes(e.start))
  const source=valid.length ? valid : fallback.filter(e=>Number.isFinite(minutes(e.start)) && Number.isFinite(minutes(e.end)) && minutes(e.end)>minutes(e.start))
  if (!source.length) return null
  const start=Math.floor(Math.min(...source.map(e=>minutes(e.start)))/15)*15
  const end=Math.ceil(Math.max(...source.map(e=>minutes(e.end)))/15)*15
  const ticks=new Set<number>([start,end])
  for (const e of source) { const a=minutes(e.start), b=minutes(e.end); ticks.add(a); ticks.add(b); for(let t=a+45;t<b;t+=45) ticks.add(t) }
  return {start,end,ticks:[...ticks].filter(t=>t>=start&&t<=end).sort((a,b)=>a-b)}
}

export type PlacedEntry = {entry:PlanEntry, lane:number, lanes:number}
export function layoutDay(entries:PlanEntry[]):PlacedEntry[] {
  const valid=entries.filter(e=>Number.isFinite(minutes(e.start)) && Number.isFinite(minutes(e.end)) && minutes(e.end)>minutes(e.start)).sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end))
  const output:PlacedEntry[]=[]; let group:PlanEntry[]=[]; let groupEnd=-1
  const flush=()=>{if(!group.length)return;const ends:number[]=[];const placed=group.map(entry=>{let lane=ends.findIndex(end=>end<=minutes(entry.start));if(lane<0)lane=ends.length;ends[lane]=minutes(entry.end);return {entry,lane,lanes:0}});for(const item of placed)item.lanes=ends.length;output.push(...placed);group=[];groupEnd=-1}
  for(const entry of valid){const start=minutes(entry.start),end=minutes(entry.end);if(group.length && start>=groupEnd)flush();group.push(entry);groupEnd=Math.max(groupEnd,end)}flush();return output
}

export function mergeShared(entries:PlanEntry[]):PlanEntry[] {
  const seen=new Map<string,PlanEntry>()
  for(const e of entries){
    const key=e.teacherCode && e.subject ? [e.date,e.start,e.end,e.teacherCode.toLowerCase(),e.subject.toLowerCase(),e.room.toLowerCase(),e.type].join('|') : e.id
    const old=seen.get(key)
    if(!old)seen.set(key,{...e})
    else {const classes=new Set([...(old.className ? old.className.split(', ') : []), ...(e.className ? [e.className] : [])]);old.className=[...classes].join(', ')}
  }
  return [...seen.values()]
}
