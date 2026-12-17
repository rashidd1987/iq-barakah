export function mountPractice(host: HTMLElement, options: {
  step: number
  completed: number
  journey: () => Promise<unknown>
  skill: 'I' | 'II' | 'III'
  request: (entry?: unknown) => Promise<unknown>
}): { refresh(): Promise<void>; destroy(): void }
