import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Platform, useColorScheme } from 'react-native'
import { ResolvedThemeMode, ThemeColors, ThemeMode, ThemePalette, themes } from '../theme/colors'
import { lsGet, lsSet } from '../utils/storage'

const PALETTE_KEY = 'theme_palette'
const MODE_KEY = 'theme_mode'
const defaultMode: ThemeMode = Platform.OS === 'web' ? 'light' : 'system'

interface ThemeContextValue {
  colors: ThemeColors
  palette: ThemePalette
  mode: ThemeMode
  resolvedMode: ResolvedThemeMode
  isDark: boolean
  setPalette: (palette: ThemePalette) => void
  setMode: (mode: ThemeMode) => void
  toggleMode: () => void
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

function isPalette(value: unknown): value is ThemePalette {
  return value === 'classic' || value === 'feminine'
}

function isMode(value: unknown): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark'
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme()
  const [palette, setPaletteState] = useState<ThemePalette>('classic')
  const [mode, setModeState] = useState<ThemeMode>(defaultMode)

  useEffect(() => {
    Promise.all([lsGet<unknown>(PALETTE_KEY, 'classic'), lsGet<unknown>(MODE_KEY, defaultMode)]).then(
      ([savedPalette, savedMode]) => {
        if (isPalette(savedPalette)) setPaletteState(savedPalette)
        if (isMode(savedMode)) setModeState(savedMode)
      },
    )
  }, [])

  const setPalette = (next: ThemePalette) => {
    setPaletteState(next)
    void lsSet(PALETTE_KEY, next).catch(() => {})
  }

  const setMode = (next: ThemeMode) => {
    setModeState(next)
    void lsSet(MODE_KEY, next).catch(() => {})
  }

  const resolvedMode: ResolvedThemeMode = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode
  const colors = themes[palette][resolvedMode]

  // Shared HTML dialogs are attached to document.body, outside the React root.
  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return
    const root = document.documentElement
    for (const [key, value] of Object.entries(colors)) {
      root.style.setProperty(`--iq-${key}`, value)
    }
    root.style.colorScheme = resolvedMode
    root.style.backgroundColor = colors.bg
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.bg)
  }, [colors, resolvedMode])

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors,
      palette,
      mode,
      resolvedMode,
      isDark: resolvedMode === 'dark',
      setPalette,
      setMode,
      toggleMode: () => setMode(resolvedMode === 'dark' ? 'light' : 'dark'),
    }),
    [colors, mode, palette, resolvedMode],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used within ThemeProvider')
  return value
}
