export type TravellerProps = {
  step: number
  kind: 'lesson' | 'wrong' | 'retry' | 'error' | 'saved'
  task?: string
  current?: boolean
  answer?: string
  graduated?: boolean
}
export function renderTraveller(host: HTMLElement, sprite: string, state: TravellerProps): void
