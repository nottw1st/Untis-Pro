import type { AppData, PlanEntry } from './types'

export const teacherCodeKey = (code: string) => code.trim().toLowerCase()

export const searchKey = (value: string) => value.toLowerCase()
  .replace(/ß/g, 'ss').replace(/ue/g, 'u').replace(/oe/g, 'o').replace(/ae/g, 'a')
  .normalize('NFD').replace(/\p{Diacritic}/gu, '')

const teacherNameKey = (name: string) => searchKey(name.trim())
  .replace(/^(?:frau|herr)\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function formatTeacherName(value: string) {
  const name = value.trim().replace(/^(?:frau|herr)\s+/i, '').replace(/\s+/g, ' ')
  if (name.includes(',')) return name.split(',').map(part => part.trim()).filter(Boolean).join(', ')
  const parts = name.split(' ')
  if (parts.length < 2) return name
  let surname = parts.length - 1
  while (surname > 1 && /^(?:von|van|de|del|der|den|zu|zur|zum|da|di|du|la|le)$/i.test(parts[surname - 1])) surname--
  return `${parts.slice(surname).join(' ')}, ${parts.slice(0, surname).join(' ')}`
}

export type Teacher = { id: string; name: string; code: string }

export function resolveTeacherNames(data: AppData): AppData {
  const teacherNames = Object.fromEntries(Object.entries(data.teacherNames)
    .map(([code, name]) => [teacherCodeKey(code), formatTeacherName(name)]))
  const automatic = new Set(data.automaticTeacherCodes?.map(teacherCodeKey))
  const entries = data.entries.map(entry => {
    const code = teacherCodeKey(entry.teacherCode)
    if (!code || entry.teacherIdentityUncertain || !Object.hasOwn(teacherNames, code) || !teacherNames[code]) {
      const teacherName = formatTeacherName(entry.teacherName)
      return teacherName === entry.teacherName ? entry : { ...entry, teacherName }
    }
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
    const nameKey = teacherNameKey(formatTeacherName(name))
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
    for (const [key, fullName] of names) {
      const surnameKey = teacherNameKey(formatTeacherName(fullName).split(',')[0])
      for (const alias of new Set([key, surnameKey])) {
        const ids = idsByName.get(alias) ?? []
        if (!ids.includes(id)) idsByName.set(alias, [...ids, id])
      }
    }
  }
  for (const [key, name] of namesWithoutCode) {
    if (!idsByName.has(key)) teachers.push({ id: `name:${key}`, name, code: '' })
  }

  const entryTeacherId = (entry: PlanEntry) => {
    if (entry.teacherIdentityUncertain) return undefined
    const code = teacherCodeKey(entry.teacherCode)
    if (code) return `code:${code}`
    const key = teacherNameKey(formatTeacherName(entry.teacherName))
    if (!key) return undefined
    const ids = idsByName.get(key)
    return !ids ? `name:${key}` : ids.length === 1 ? ids[0] : undefined
  }

  return { teachers, entryTeacherId }
}

export function teacherMatches(teacher: Teacher, query: string) {
  const raw = query.trim()
  const name = teacherNameKey(raw)
  const displayName = formatTeacherName(teacher.name)
  const reversed = displayName.split(', ').reverse().join(' ')
  return !!raw && (teacher.code.includes(teacherCodeKey(raw)) || (!!name &&
    [displayName, reversed].some(value => ` ${teacherNameKey(value)}`.includes(` ${name}`))))
}
