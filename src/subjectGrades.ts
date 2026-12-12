export const gradeWeights = [0.5, 1, 1.5, 2] as const
export type WeightedGrade = { grade: number; weight: number }
export type GradeSubject = { id: string; name: string; grades: WeightedGrade[] }

export function weightedAverage(grades: WeightedGrade[]) {
  const weights = grades.reduce((sum, mark) => sum + mark.weight, 0)
  return weights ? grades.reduce((sum, mark) => sum + mark.grade * mark.weight, 0) / weights : null
}

export function validSubjects(value: unknown): value is GradeSubject[] {
  if (!Array.isArray(value)) return false
  const ids = new Set<string>()
  return value.every(subject => {
    if (!subject || typeof subject.id !== 'string' || !subject.id || ids.has(subject.id) ||
      typeof subject.name !== 'string' || !subject.name.trim() || !Array.isArray(subject.grades)) return false
    ids.add(subject.id)
    return subject.grades.every((mark: WeightedGrade) => mark && Number.isInteger(mark.grade) &&
      mark.grade >= 1 && mark.grade <= 6 && gradeWeights.some(weight => weight === mark.weight))
  })
}
