import type { Lesson } from './learningGuide'

export interface GuideEntryProps {
  lesson: Lesson | null
  introductory: boolean
  openLesson: () => void
  openList: () => void
}

// The native app doesn't have a DOM. Metro uses GuideEntry.web for the PWA.
export default function GuideEntry(_props: GuideEntryProps) { return null }
