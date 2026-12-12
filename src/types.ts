export type EntryType = 'Unterricht' | 'Vertretung' | 'Entfall' | 'Sprechstunde' | 'Sonstige Belegung'

export interface PlanEntry {
  id: string
  date: string
  weekday?: string
  start: string
  end: string
  period: string
  className: string
  subject: string
  teacherCode: string
  teacherName: string
  teacherNameIsInferred?: boolean
  teacherIdentityUncertain?: boolean
  room: string
  type: EntryType
  archived?: boolean
  weekly?: boolean
  intervalWeeks?: number
  note?: string
}

export interface AppData {
  gradeSubjects?: import('./subjectGrades').GradeSubject[]
  schoolYear?: import('./calendar').Calendar
  entries: PlanEntry[]
  teacherNames: Record<string, string>
  automaticTeacherCodes?: string[]
  roomAliases?: Record<string, string[]>
  periodTimes: { period: string; start: string; end: string }[]
  lastImport?: { source: string; at: string }
  schemaVersion: 1
}

export const types: EntryType[] = ['Unterricht', 'Vertretung', 'Entfall', 'Sprechstunde', 'Sonstige Belegung']

export const emptyEntry = (): PlanEntry => ({
  id: globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(36).slice(2)}`, date: new Date().toLocaleDateString('sv-SE'), start: '08:00', end: '08:45', period: '1',
  className: '', subject: '', teacherCode: '', teacherName: '', room: '', type: 'Unterricht'
})
