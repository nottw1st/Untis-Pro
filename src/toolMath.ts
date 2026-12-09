import type { PlanEntry } from './types'

export function freeFor(directory: {rooms:string[]; keyOf:(room:string)=>string}, day:PlanEntry[], start:string, end:string) {
  // Adjacent lessons may share an endpoint without overlapping.
  const busy = new Set(day.filter(e => e.start < end && e.end > start).map(e => directory.keyOf(e.room)))
  return directory.rooms.filter(room => !busy.has(directory.keyOf(room)))
}

export function progress(start:string, end:string, today:string) {
  // ISO calendar dates in UTC avoid daylight-saving shifts. Include the last day.
  const first = Date.parse(start)
  const total = (Date.parse(end)-first)/86400000+1
  if (!(total > 0)) return null
  const done = Math.max(0, Math.min(total,(Date.parse(today)-first)/86400000))
  return {total,done,left:total-done,percent:Math.floor(done*1000/total)/10}
}
