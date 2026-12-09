import { t } from './language'
import type { PlanEntry } from './types'

export const roomKey = (value: string) => value.toLowerCase().replace(/^\s*(?:raum|room)\s+/, '')
  .replace(/[.\s-]/g, '').replace(/^(?:turnhalle|gym)(\d+)$/, 'th$1')

export function roomLabel(room: string) {
  const hall = /^th(\d+)$/i.exec(roomKey(room))
  return hall && !/turnhalle/i.test(room) ? `${room} ${t("· Turnhalle")} ${hall[1]}` : room
}

export function roomMatches(room: string, query: string, exact = false) {
  const needle = roomKey(query)
  if (!needle || !room.trim()) return false
  const key = roomKey(room)
  if (exact) return key === needle
  const hall = /^th(\d+)$/.exec(key)
  return key.includes(needle) || !!hall && ('gym'+hall[1]).startsWith(needle) || !!hall && `turnhalle${hall[1]}`.startsWith(needle)
}

export function buildRoomDirectory(entries: PlanEntry[], aliases: Record<string, string[]> = {}) {
  const namesByKey = new Map<string, string>()
  const keysByAlias = new Map<string, string>()
  for (const [room, alternatives] of Object.entries(aliases)) {
    const key = roomKey(room)
    if (!key) continue
    namesByKey.set(key, room)
    for (const alternative of alternatives) keysByAlias.set(roomKey(alternative), key)
  }
  const keyOf = (room: string) => {
    const key = roomKey(room)
    return namesByKey.has(key) ? key : keysByAlias.get(key) ?? key
  }
  const activeRooms = new Map<string, string>()
  for (const entry of entries) {
    const key = keyOf(entry.room)
    if (!entry.archived && key && !activeRooms.has(key)) activeRooms.set(key, namesByKey.get(key) ?? entry.room.trim())
  }
  const rooms = [...activeRooms.values()].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }))
  return {
    rooms,
    keyOf,
    matches(room: string, query: string, exact = false) {
      const key = keyOf(room)
      const queryKey = keyOf(query)
      if (!key || !queryKey) return false
      if (exact) return key === queryKey
      const name = namesByKey.get(key)
      return key === queryKey || roomMatches(name ?? room, query) ||
        !!name && aliases[name].some(alias => roomMatches(alias, query))
    }
  }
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

export function indexRoomBookings(entries: PlanEntry[], keyOf: (room: string) => string) {
  const bookings = new Map<string, PlanEntry[]>()
  for (const entry of entries) {
    const key = keyOf(entry.room)
    if (!key || entry.archived || entry.type === 'Entfall') continue
    const group = bookings.get(key)
    if (group) group.push(entry)
    else bookings.set(key, [entry])
  }
  return bookings
}
