import { types, type AppData } from './types'
import { validCalendar } from './calendar'
import { validSubjects } from './subjectGrades'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function strings(value: Record<string, unknown>, fields: string[]) {
  return fields.every(field => typeof value[field] === 'string')
}

export function parseBackup(text: string): AppData {
  const data: unknown = JSON.parse(text)
  if (!isRecord(data) || data.schemaVersion !== 1 || !Array.isArray(data.entries) ||
      !isRecord(data.teacherNames) || !Object.values(data.teacherNames).every(name => typeof name === 'string') ||
      !Array.isArray(data.periodTimes)) {
    throw new Error('Ungültiges Backup')
  }
  if (data.schoolYear !== undefined && !validCalendar(data.schoolYear)) throw new Error('Invalid schoolYear')
  if (data.gradeSubjects !== undefined && !validSubjects(data.gradeSubjects)) throw new Error('Invalid gradeSubjects')
  const fields = ['id', 'date', 'start', 'end', 'period', 'className', 'subject', 'teacherCode', 'teacherName', 'room', 'type']
  const validEntries = data.entries.every(entry => isRecord(entry) && strings(entry, fields) &&
    types.some(type => type === entry.type) &&
    (entry.weekday === undefined || typeof entry.weekday === 'string') &&
    (entry.intervalWeeks === undefined || entry.intervalWeeks === 1 || entry.intervalWeeks === 2))
  const validTimes = data.periodTimes.every(period => isRecord(period) && strings(period, ['period', 'start', 'end']))
  const validAutomatic = data.automaticTeacherCodes === undefined ||
    (Array.isArray(data.automaticTeacherCodes) && data.automaticTeacherCodes.every(code => typeof code === 'string'))
  const validRooms = data.roomAliases === undefined || (isRecord(data.roomAliases) &&
    Object.entries(data.roomAliases).every(([room, aliases]) => room.trim() && Array.isArray(aliases) &&
      aliases.every(alias => typeof alias === 'string' && alias.trim())))
  const validImport = data.lastImport === undefined || (isRecord(data.lastImport) && strings(data.lastImport, ['source', 'at']))
  if (!validEntries || !validTimes || !validAutomatic || !validRooms || !validImport) throw new Error('Ungültige Plandaten')
  return data as unknown as AppData
}
