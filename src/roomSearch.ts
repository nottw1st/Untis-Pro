import type { PlanEntry } from './types'

export const roomKey = (value: string) => value.toLowerCase().replace(/^\s*raum\s+/, '')
  .replace(/[.\s-]/g, '').replace(/^turnhalle(\d+)$/, 'th$1')

export function roomLabel(room: string) {
  const hall = /^th(\d+)$/i.exec(roomKey(room))
  return hall && !/turnhalle/i.test(room) ? `${room} · Turnhalle ${hall[1]}` : room
}

export function roomMatches(room: string, query: string, exact = false) {
  const needle = roomKey(query)
  if (!needle || !room.trim()) return false
  const key = roomKey(room)
  if (exact) return key === needle
  const hall = /^th(\d+)$/.exec(key)
  return key.includes(needle) || !!hall && `turnhalle${hall[1]}`.startsWith(needle)
}

export function listRooms(entries: PlanEntry[]) {
  const rooms = new Map<string, string>()
  for (const entry of entries) {
    const key = roomKey(entry.room)
    if (!entry.archived && key && !rooms.has(key)) rooms.set(key, entry.room.trim())
  }
  return [...rooms.values()].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }))
}

export type RoomStatus = 'frei' | 'besetzt' | 'unklar'

export function roomStatus(bookings: PlanEntry[]): RoomStatus {
  const conflict = bookings.some((entry, index) => bookings.slice(index + 1).some(other => {
    const code = entry.teacherCode.trim().toLowerCase()
    const sharedLesson = code && code === other.teacherCode.trim().toLowerCase() &&
      entry.subject.toLowerCase() === other.subject.toLowerCase() && entry.start === other.start && entry.end === other.end
    return entry.id !== other.id && !sharedLesson && entry.start < other.end && other.start < entry.end
  }))
  if (conflict) return 'unklar'
  return bookings.length ? 'besetzt' : 'frei'
}

export function indexRoomBookings(entries: PlanEntry[]) {
  const bookings = new Map<string, PlanEntry[]>()
  for (const entry of entries) {
    const key = roomKey(entry.room)
    if (!key || entry.archived || entry.type === 'Entfall') continue
    const group = bookings.get(key)
    if (group) group.push(entry)
    else bookings.set(key, [entry])
  }
  return bookings
}
