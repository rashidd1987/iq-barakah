import linen from './linen.json'
import variants from './variants.json'

export type ThemePalette = 'classic' | 'feminine'
export type ThemeMode = 'system' | 'light' | 'dark'
export type ResolvedThemeMode = 'light' | 'dark'

export interface ThemeColors {
  accent: string
  step: string
  track: string
  panel: string
  g1: string
  g2: string
  g3: string
  gpale: string
  gsoft: string
  gold: string
  gold2: string
  goldpale: string
  bg: string
  card: string
  cardRaised: string
  text: string
  sub: string
  muted: string
  border: string
  completed: string
  incomplete: string
  successSoft: string
  danger: string
  dangerSoft: string
  onPrimary: string
  overlay: string
  shadow: string
}

const { classicDark, feminineLight, feminineDark } = variants

export const themes: Record<ThemePalette, Record<ResolvedThemeMode, ThemeColors>> = {
  classic: { light: linen, dark: classicDark },
  feminine: { light: feminineLight, dark: feminineDark },
}

export const radius = {
  card: 18,
  button: 14,
}

export const makeShadow = (colors: ThemeColors) => ({
  card: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: colors.shadow === '#000000' ? 0.24 : 0.04,
    shadowRadius: 10,
    elevation: 3,
  },
})
