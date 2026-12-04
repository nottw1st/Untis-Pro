import type { AppData, PlanEntry } from './types'

export const teacherCodeKey = (code: string) => code.trim().toLowerCase()

export const searchKey = (value: string) => value.toLowerCase()
  .replace(/ß/g, 'ss').replace(/ue/g, 'u').replace(/oe/g, 'o').replace(/ae/g, 'a')
  .normalize('NFD').replace(/\p{Diacritic}/gu, '')

const teacherNameKey = (name: string) => searchKey(name.trim())
  .replace(/^(?:frau|herr)\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export type Teacher = { id: string; name: string; code: string }

export function resolveTeacherNames(data: AppData): AppData {
  const teacherNames = Object.fromEntries(Object.entries(data.teacherNames)
    .map(([code, name]) => [teacherCodeKey(code), name.trim()]))
  const automatic = new Set(data.automaticTeacherCodes?.map(teacherCodeKey))
  const entries = data.entries.map(entry => {
    const code = teacherCodeKey(entry.teacherCode)
    if (!code || entry.teacherIdentityUncertain || !Object.hasOwn(teacherNames, code) || !teacherNames[code]) return entry
    return { ...entry, teacherName: teacherNames[code], teacherNameIsInferred: automatic.has(code) }
  })
  return { ...data, teacherNames, entries }
}

export function buildTeacherDirectory(entries: PlanEntry[]) {
  const namesByCode = new Map<string, Map<string, string>>()
  const namesWithoutCode = new Map<string, string>()
  for (const entry of entries) {
    if (entry.archived || entry.teacherIdentityUncertain) continue
    const code = teacherCodeKey(entry.teacherCode)
    const name = entry.teacherName.trim()
    const nameKey = teacherNameKey(name)
    if (!code) {
      if (nameKey) namesWithoutCode.set(nameKey, name)
      continue
    }
    const names = namesByCode.get(code) ?? new Map<string, string>()
    if (nameKey) names.set(nameKey, name)
    namesByCode.set(code, names)
  }

  const teachers: Teacher[] = []
  const idsByName = new Map<string, string[]>()
  for (const [code, names] of namesByCode) {
    const id = `code:${code}`
    const name = names.size === 1 ? [...names.values()][0] : ''
    teachers.push({ id, name, code })
    for (const key of names.keys()) idsByName.set(key, [...(idsByName.get(key) ?? []), id])
  }
  for (const [key, name] of namesWithoutCode) {
    if (!idsByName.has(key)) teachers.push({ id: `name:${key}`, name, code: '' })
  }

  const entryTeacherId = (entry: PlanEntry) => {
    if (entry.teacherIdentityUncertain) return undefined
    const code = teacherCodeKey(entry.teacherCode)
    if (code) return `code:${code}`
    const key = teacherNameKey(entry.teacherName)
    if (!key) return undefined
    const ids = idsByName.get(key)
    return !ids ? `name:${key}` : ids.length === 1 ? ids[0] : undefined
  }

  return { teachers, entryTeacherId }
}

export function teacherMatches(teacher: Teacher, query: string) {
  const raw = query.trim()
  const name = teacherNameKey(raw)
  return !!raw && (teacher.code.includes(teacherCodeKey(raw)) || (!!name && teacherNameKey(teacher.name).includes(name)))
}
