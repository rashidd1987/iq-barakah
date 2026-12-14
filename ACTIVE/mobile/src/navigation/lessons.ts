import { TOTAL_STEPS, weekToLevelIndex } from '../data/weeks'
import type { LessonsStackParamList } from './types'

export function lessonParams(globalWeek: number): LessonsStackParamList['LessonDetail'] {
  if (!Number.isInteger(globalWeek) || globalWeek < 1 || globalWeek > TOTAL_STEPS) {
    throw new RangeError('Invalid lesson number')
  }
  const { level, levelWeekIndex } = weekToLevelIndex(globalWeek)
  return { level, week: levelWeekIndex, globalWeek }
}

// Keep LessonsList under the detail even when the tab hasn't been mounted yet.
export function lessonRoute(params: LessonsStackParamList['LessonDetail']) {
  return { screen: 'LessonDetail', initial: false, params } as const
}

export function listRoute() {
  return { screen: 'LessonsList', pop: true } as const
}

// A link can select the introductory lesson only. Normal login, onboarding
// and the server's access checks still run before any lesson is displayed.
export function firstLessonLink(search: string) {
  const steps = new URLSearchParams(search).getAll('step')
  return steps.length === 1 && steps[0] === '1' ? lessonRoute(lessonParams(1)) : undefined
}
