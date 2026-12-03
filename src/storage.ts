import type { AppData } from './types'
const KEY = 'schulplan-lokal.v1'
export const sampleData: AppData = {
  schemaVersion: 1,
  teacherNames: { MUE: 'Frau Müller', KRN: 'Herr Kern', SCL: 'Frau Scholl' },
  periodTimes: [
    { period: '1', start: '08:00', end: '08:45' }, { period: '2', start: '08:50', end: '09:35' },
    { period: '3', start: '09:55', end: '10:40' }, { period: '4', start: '10:45', end: '11:30' },
    { period: '5', start: '11:45', end: '12:30' }, { period: '6', start: '12:35', end: '13:20' }
  ],
  lastImport: { source: 'Beispieldaten', at: new Date().toISOString() },
  entries: [
    { id: 'sample-1', date: '2026-12-03', weekday: 'Donnerstag', start: '08:00', end: '08:45', period: '1', className: '7b', subject: 'Mathematik', teacherCode: 'MUE', teacherName: 'Frau Müller', room: 'B2.14', type: 'Unterricht' },
    { id: 'sample-2', date: '2026-12-03', weekday: 'Donnerstag', start: '08:50', end: '09:35', period: '2', className: '9a', subject: 'Deutsch', teacherCode: 'KRN', teacherName: 'Herr Kern', room: 'A1.08', type: 'Unterricht' },
    { id: 'sample-3', date: '2026-12-03', weekday: 'Donnerstag', start: '09:55', end: '10:40', period: '3', className: '7b', subject: 'Mathematik', teacherCode: 'MUE', teacherName: 'Frau Müller', room: 'B2.14', type: 'Sprechstunde', note: 'Nur nach Termin' },
    { id: 'sample-4', date: '2026-12-04', weekday: 'Freitag', start: '08:00', end: '08:45', period: '1', className: '11 GK', subject: 'Biologie', teacherCode: 'SCL', teacherName: 'Frau Scholl', room: 'C0.03', type: 'Vertretung' }
  ]
}

export function loadData(): AppData {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return JSON.parse(saved) as AppData
  } catch {
    // Start with an empty plan if browser storage cannot be read.
  }
  return { schemaVersion: 1, entries: [], teacherNames: {}, periodTimes: sampleData.periodTimes }
}

export function saveData(data: AppData) { localStorage.setItem(KEY, JSON.stringify(data)) }
export function exportData(data: AppData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = `schulplan-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
  URL.revokeObjectURL(url)
}
