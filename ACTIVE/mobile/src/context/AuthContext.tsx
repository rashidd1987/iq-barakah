import React, { createContext, useContext, useEffect, useState } from 'react'
import { LoginStatus, loginWithTelegramWebApp, resumePendingTelegramLogin } from '../utils/auth'
import { api, clearToken, getToken } from '../utils/api'
import { onSessionExpired } from '../utils/session'
import { lsGet, lsSet } from '../utils/storage'

// Bumped from "seen_diagnostic" so every device re-runs the new onboarding once,
// regardless of whatever flag value an older build already persisted.
const SEEN_DIAGNOSTIC_KEY = 'seen_diagnostic_v2'
const WAIT_HINT = 'iq_activation_wait'

// This tab remembers only which screen to show, never proof of access.
function restoredLoginStatus(): LoginStatus | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage?.getItem(WAIT_HINT) === '1') return 'not_active'
  } catch { /* Private browsing can restrict session storage. */ }
  return null
}

export type OnboardingStage = 'diagnostic' | 'vision' | 'done'

interface AuthContextValue {
  isLoggedIn: boolean
  isLoading: boolean
  loginStatus: LoginStatus | null
  setLoginStatus: (status: LoginStatus | null) => void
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
  const [loginStatus, setLoginStatus] = useState<LoginStatus | null>(restoredLoginStatus)
  const [onboarding, setOnboarding] = useState<OnboardingStage | null>(null)

  useEffect(() => {
    let alive = true
    let recovering = false
    let revision = 0
    const report = (status: LoginStatus) => {
      if (alive) setLoginStatus(status)
    }
    const unsubscribe = onSessionExpired(() => {
      if (!alive || recovering) return
      recovering = true
      revision += 1
      setIsLoggedIn(false)
      setIsLoading(true)
      // Mini Apps can recover using signed Telegram data; ordinary browser
      // links return to the login screen without requiring cache clearing.
      void loginWithTelegramWebApp(report).catch(() => false).then((restored) => {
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
          const loggedViaWebApp = await resumePendingTelegramLogin(report) || await loginWithTelegramWebApp(report)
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
      void resumePendingTelegramLogin(report).then(restored => {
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
    setLoginStatus(null)
    lsGet(SEEN_DIAGNOSTIC_KEY, false).then((seen) => setOnboarding(seen ? 'done' : 'diagnostic'))
  }, [isLoggedIn])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      if (loginStatus === 'not_active' && !isLoggedIn) window.sessionStorage?.setItem(WAIT_HINT, '1')
      else window.sessionStorage?.removeItem(WAIT_HINT)
    } catch { /* The hint is optional. */ }
  }, [loginStatus, isLoggedIn])

  // On Safari the bot may return to a restored tab before confirmation arrives.
  // The auth module coalesces requests and skips an already active foreground poll.
  useEffect(() => {
    if (typeof window === 'undefined' || isLoggedIn || isLoading || loginStatus !== 'waiting_confirmation') return
    let alive = true
    const timer = setInterval(() => {
      void resumePendingTelegramLogin(setLoginStatus).then(ok => {
        if (ok && alive) setIsLoggedIn(true)
      }).catch(() => { if (alive) setLoginStatus('error') })
    }, 2000)
    return () => { alive = false; clearInterval(timer) }
  }, [isLoggedIn, isLoading, loginStatus])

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
      value={{ isLoggedIn, isLoading, loginStatus, setLoginStatus, onboarding, markLoggedIn, logout, advanceOnboarding, resetOnboarding }}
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
