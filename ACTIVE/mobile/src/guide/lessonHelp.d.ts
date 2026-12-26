export type LessonHelpProps = {
  step: number
  kind: 'lesson' | 'wrong' | 'retry' | 'error' | 'saved'
  mini?: boolean
  task?: string
  current?: boolean
  answer?: string
  graduated?: boolean
}
export function lessonMessage(state: LessonHelpProps): {
  text: string
  hint?: string
  task?: string
  answer?: string
} | null
export function renderLessonHelp(host: HTMLElement, state: LessonHelpProps): void
export function mainTaskIndex(step: number, skill?: string | null): number
export function quizOrders(questions: {opts: string[]; correct: number}[]): number[][]
