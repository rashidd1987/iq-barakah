export type Lesson = { step: number; title: string }
export function mountLearningGuide(host: HTMLElement, options: {
  platform: 'miniapp' | 'pwa'
  sprite: string
  backdrop: string
  getLesson: () => Lesson | null
  openLesson: () => void
  openList: () => void
}): { offer(): void; destroy(): void }
