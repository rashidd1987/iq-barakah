import linen from './linen.json'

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

const classicDark: ThemeColors = {
  accent: '#a5d7bf',
  step: '#e6c587',
  track: '#393b35',
  panel: '#292c29',
  g1: '#15362d',
  g2: '#1c5b49',
  g3: '#316950',
  gpale: '#253a32',
  gsoft: '#345244',
  gold: '#d9b370',
  gold2: '#ead3a9',
  goldpale: '#3e3526',
  bg: '#181b1a',
  card: '#222624',
  cardRaised: '#292d2b',
  text: '#f6f3eb',
  sub: '#d1d3ca',
  muted: '#b3bab3',
  border: '#424742',
  completed: '#a5d7bf',
  incomplete: '#b3bab3',
  successSoft: '#253a32',
  danger: '#f4a99e',
  dangerSoft: '#432b28',
  onPrimary: '#fffefa',
  overlay: 'rgba(246,243,235,0.08)',
  shadow: '#000000',
}

const feminineLight: ThemeColors = {
  accent: '#7B5365',
  step: '#845821',
  track: '#F1E6DD',
  panel: '#F5EBE7',
  g1: '#3D2835',
  g2: '#7B5365',
  g3: '#9A6878',
  gpale: '#F5E9EB',
  gsoft: '#ECDADC',
  gold: '#9C742D',
  gold2: '#D9BC7C',
  goldpale: '#FBF1DD',
  bg: '#FAF6F0',
  card: '#FFFDFC',
  cardRaised: '#FFFFFF',
  text: '#3D2835',
  sub: '#74636A',
  muted: '#775F68',
  border: '#EBDADD',
  completed: '#74866A',
  incomplete: '#A77482',
  successSoft: '#ECF2E9',
  danger: '#A64B5B',
  dangerSoft: '#F8E8EC',
  onPrimary: '#FFF9F5',
  overlay: 'rgba(185,122,133,0.09)',
  shadow: '#3D2835',
}

const feminineDark: ThemeColors = {
  accent: '#E5B5C9',
  step: '#EAC689',
  track: '#493440',
  panel: '#32242D',
  g1: '#241720',
  g2: '#593A49',
  g3: '#744C5D',
  gpale: '#2B2029',
  gsoft: '#392A35',
  gold: '#C6A15B',
  gold2: '#D8B873',
  goldpale: '#483723',
  bg: '#160F17',
  card: '#1D151D',
  cardRaised: '#241A23',
  text: '#F7EFE7',
  sub: '#C1AFB5',
  muted: '#BAA4AF',
  border: 'rgba(198,161,91,0.17)',
  completed: '#71815F',
  incomplete: '#A96E80',
  successSoft: '#252C21',
  danger: '#D98798',
  dangerSoft: '#321C25',
  onPrimary: '#FFF8F3',
  overlay: 'rgba(185,122,133,0.10)',
  shadow: '#000000',
}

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
