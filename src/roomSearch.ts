const roomKey = (value: string) => value.toLowerCase().replace(/^\s*raum\s+/, '').replace(/[.\s-]/g, '')

export function roomLabel(room: string) {
  const hall = /^th(\d+)$/i.exec(roomKey(room))
  return hall ? `${room} · Turnhalle ${hall[1]}` : room
}

export function roomMatches(room: string, query: string, exact = false) {
  const needle = roomKey(query)
  if (!needle || !room.trim()) return false
  const key = roomKey(room)
  if (exact) return key === needle
  const hall = /^th(\d+)$/.exec(key)
  return key.includes(needle) || !!hall && `turnhalle${hall[1]}`.startsWith(needle)
}
