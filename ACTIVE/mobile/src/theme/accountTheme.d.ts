import type { ThemeMode, ThemePalette } from './colors'

export type Choice = { mode?: ThemeMode; palette?: ThemePalette }
type ThemeWrite = Choice & { account: string; initialize?: boolean }

export function themeChoice(value: unknown): Choice
export function syncAccountTheme(options: {
  request: (change?: ThemeWrite) => Promise<unknown>
  apply: (values: Choice) => void
  status: (message: string) => void
  legacy?: Choice
  migrated?: () => void
}): {
  change: (values: Choice) => void
  refresh: () => Promise<void>
  destroy: () => void
}
