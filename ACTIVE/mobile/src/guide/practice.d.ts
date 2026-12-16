export function mountPractice(host: HTMLElement, options: {
  step: number
  skill: 'I' | 'II' | 'III'
  sprite: string
  backdrop: string
  request: (entry?: unknown) => Promise<unknown>
}): { refresh(): Promise<void>; destroy(): void }
