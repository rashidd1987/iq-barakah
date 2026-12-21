import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Platform, useColorScheme } from 'react-native'
import { ResolvedThemeMode, ThemeColors, ThemeMode, ThemePalette, themes } from '../theme/colors'
import { lsGet, lsSet } from '../utils/storage'
import { api } from '../utils/api'
import { useAuth } from './AuthContext'
import { themeChoice, syncAccountTheme, type Choice } from '../theme/accountTheme'

const PALETTE_KEY = 'theme_palette'
const MODE_KEY = 'theme_mode'
const defaultMode: ThemeMode = Platform.OS === 'web' ? 'light' : 'system'

interface ThemeContextValue {
  colors: ThemeColors
  palette: ThemePalette
  mode: ThemeMode
  resolvedMode: ResolvedThemeMode
  isDark: boolean
  themeStatus: string
  setPalette: (palette: ThemePalette) => void
  setMode: (mode: ThemeMode) => void
  toggleMode: () => void
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

function previousChoice(): Choice {
  try {
    return themeChoice({
      mode: JSON.parse(window.localStorage.getItem('iq_' + MODE_KEY) || 'null'),
      palette: JSON.parse(window.localStorage.getItem('iq_' + PALETTE_KEY) || 'null'),
    })
  } catch { return {} }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme()
  const [palette, setPaletteState] = useState<ThemePalette>('classic')
  const [mode, setModeState] = useState<ThemeMode>(defaultMode)

  const { isLoggedIn, isLoading } = useAuth()
  const sync = useRef<ReturnType<typeof syncAccountTheme> | null>(null)
  const [themeStatus, setThemeStatus] = useState('')

  function apply({ mode, palette }: Choice) {
    if (mode) setModeState(mode)
    if (palette) setPaletteState(palette)
  }

  useEffect(() => {
    if (Platform.OS === 'web') return
    void Promise.all([lsGet(PALETTE_KEY, 'classic'), lsGet(MODE_KEY, defaultMode)])
      .then(([palette, mode]) => apply(themeChoice({palette, mode})))
  }, [])

  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || isLoading) return
    if (!isLoggedIn) {
      apply({palette: 'classic', mode: defaultMode})
      setThemeStatus('')
      return
    }
    const legacy = previousChoice()
    apply(legacy)
    const remote = syncAccountTheme({
      request: change => change ? api.post('/mobile/theme', change) : api.get('/mobile/theme'),
      apply, status: setThemeStatus, legacy,
      migrated() {
        try {
          window.localStorage.removeItem('iq_' + MODE_KEY)
          window.localStorage.removeItem('iq_' + PALETTE_KEY)
        } catch { /* Private browsing */ }
      },
    })
    sync.current = remote
    return () => { remote.destroy(); sync.current = null }
  }, [isLoggedIn, isLoading])

  const setPalette = (next: ThemePalette) => {
    if (sync.current) return sync.current.change({palette: next})
    setPaletteState(next)
    if (Platform.OS !== 'web') void lsSet(PALETTE_KEY, next).catch(() => {})
  }

  const setMode = (next: ThemeMode) => {
    if (sync.current) return sync.current.change({mode: next})
    setModeState(next)
    if (Platform.OS !== 'web') void lsSet(MODE_KEY, next).catch(() => {})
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
      themeStatus,
      palette,
      mode,
      resolvedMode,
      isDark: resolvedMode === 'dark',
      setPalette,
      setMode,
      toggleMode: () => setMode(resolvedMode === 'dark' ? 'light' : 'dark'),
    }),
    [colors, mode, palette, resolvedMode, themeStatus],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used within ThemeProvider')
  return value
}
