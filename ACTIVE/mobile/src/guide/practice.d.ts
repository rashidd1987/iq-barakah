export function taskCaption(text: string): string
export function mountPractice(host: HTMLElement, options: {
  step: number
  openTracker: (task: string) => void
  journey: () => Promise<unknown>
  skill: 'I' | 'II' | 'III'
  request: (entry?: unknown) => Promise<unknown>
}): { setChecked(tasks: string[]): void; refresh(): Promise<void>; destroy(): void }
