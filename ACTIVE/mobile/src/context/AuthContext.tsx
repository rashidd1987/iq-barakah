import React, { createContext, useContext, useEffect, useState } from 'react'
import { loginWithTelegramWebApp, resumePendingTelegramLogin } from '../utils/auth'
import { api, clearToken, getToken } from '../utils/api'
import { onSessionExpired } from '../utils/session'
import { lsGet, lsSet } from '../utils/storage'

// Bumped from "seen_diagnostic" so every device re-runs the new onboarding once,
// regardless of whatever flag value an older build already persisted.
const SEEN_DIAGNOSTIC_KEY = 'seen_diagnostic_v2'

export type OnboardingStage = 'diagnostic' | 'vision' | 'done'

interface AuthContextValue {
  isLoggedIn: boolean
  isLoading: boolean
  onboarding: OnboardingStage | null
  markLoggedIn: () => void
  logout: () => Promise<void>
  advanceOnboarding: (stage: OnboardingStage) => void
  resetOnboarding: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [onboarding, setOnboarding] = useState<OnboardingStage | null>(null)

  useEffect(() => {
    let alive = true
    let recovering = false
    let revision = 0
    const unsubscribe = onSessionExpired(() => {
      if (!alive || recovering) return
      recovering = true
      revision += 1
      setIsLoggedIn(false)
      setIsLoading(true)
      // Mini Apps can recover using signed Telegram data; ordinary browser
      // links return to the login screen without requiring cache clearing.
      void loginWithTelegramWebApp().catch(() => false).then((restored) => {
        if (alive) {
          setIsLoggedIn(restored)
          setIsLoading(false)
        }
      }).finally(() => { recovering = false })
    })
    async function bootstrapAuth() {
      const initialRevision = revision
      try {
        let token = await getToken()
        if (!token) {
          const loggedViaWebApp = await resumePendingTelegramLogin() || await loginWithTelegramWebApp()
          if (loggedViaWebApp) token = await getToken()
        }
        if (token) await api.profile()
        if (alive && revision === initialRevision) setIsLoggedIn(!!token)
      } catch {
        if (alive && revision === initialRevision) setIsLoggedIn(false)
      } finally {
        if (alive && revision === initialRevision) setIsLoading(false)
      }
    }
    const resume = () => {
      const initialRevision = revision
      void resumePendingTelegramLogin().then(restored => {
        if (restored && alive && revision === initialRevision) setIsLoggedIn(true)
      })
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('pageshow', resume)
      window.addEventListener('focus', resume)
    }
    void bootstrapAuth()
    return () => {
      alive = false; unsubscribe()
      if (typeof window !== 'undefined' && window.removeEventListener) {
        window.removeEventListener('pageshow', resume)
        window.removeEventListener('focus', resume)
      }
    }
  }, [])

  useEffect(() => {
    if (!isLoggedIn) {
      setOnboarding(null)
      return
    }
    lsGet(SEEN_DIAGNOSTIC_KEY, false).then((seen) => setOnboarding(seen ? 'done' : 'diagnostic'))
  }, [isLoggedIn])

  const markLoggedIn = () => setIsLoggedIn(true)

  const logout = async () => {
    await clearToken()
    setIsLoggedIn(false)
  }

  const advanceOnboarding = (stage: OnboardingStage) => {
    if (stage === 'done') lsSet(SEEN_DIAGNOSTIC_KEY, true)
    setOnboarding(stage)
  }

  // Lets Profile offer "пройти диагностику заново" without forcing a full logout.
  const resetOnboarding = () => {
    lsSet(SEEN_DIAGNOSTIC_KEY, false)
    setOnboarding('diagnostic')
  }

  return (
    <AuthContext.Provider
      value={{ isLoggedIn, isLoading, onboarding, markLoggedIn, logout, advanceOnboarding, resetOnboarding }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
