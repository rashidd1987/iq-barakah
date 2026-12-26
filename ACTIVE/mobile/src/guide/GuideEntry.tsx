import type { Lesson } from './learningGuide'
import type { LessonHelpProps } from './lessonHelp'

// Navigation registers this tab on the web only.
export function GuideTab() { return null }

export function LessonHelp(_props: LessonHelpProps) { return null }

export interface PracticeProps {
  checkedTasks: string[]
  step: number
  completed: number
  skill: 'I' | 'II' | 'III'
}

export function PracticeEntry(_props: PracticeProps) { return null }

export interface GuideEntryProps {
  lesson: Lesson | null
  introductory: boolean
  openLesson: () => void
  openList: () => void
}

// The native app doesn't have a DOM. Metro uses GuideEntry.web for the PWA.
export default function GuideEntry(_props: GuideEntryProps) { return null }
