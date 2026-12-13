import { ApiError, api, setToken } from './api'

const BOT_USERNAME = process.env.EXPO_PUBLIC_BOT_USERNAME || 'iqbaraka_bot'
const PENDING_SESSION_KEY = 'iq_mobile_tg_pending'
const TELEGRAM_SDK_TIMEOUT_MS = 4_000
const TELEGRAM_AUTH_TIMEOUT_MS = 8_000

export type LoginStatus = 'opening_telegram' | 'waiting_confirmation' | 'success' | 'timeout' | 'not_active' | 'registration_required' | 'expired' | 'error'

interface LoginOptions {
  onStatus?: (status: LoginStatus) => void
  timeoutMs?: number
  pollIntervalMs?: number
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp
    }
  }
}

interface TelegramWebApp {
  initData?: string
  ready?: () => void
  expand?: () => void
}

async function ensureTelegramWebApp(): Promise<TelegramWebApp | null> {
  if (window.Telegram?.WebApp) return window.Telegram.WebApp
  if (document.querySelector('script[data-telegram-web-app]')) {
    await waitForTelegramSdk(TELEGRAM_SDK_TIMEOUT_MS)
    return window.Telegram?.WebApp ?? null
  }

  await new Promise<void>((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://telegram.org/js/telegram-web-app.js'
    script.async = true
    script.dataset.telegramWebApp = 'true'
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timeout)
      script.onload = null
      script.onerror = null
      resolve()
    }
    const timeout = window.setTimeout(finish, TELEGRAM_SDK_TIMEOUT_MS)
    script.onload = finish
    script.onerror = finish
    document.head.appendChild(script)
  })
  return window.Telegram?.WebApp ?? null
}

function waitForTelegramSdk(timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs
  return new Promise((resolve) => {
    const check = () => {
      if (window.Telegram?.WebApp || Date.now() >= deadline) {
        resolve()
        return
      }
      window.setTimeout(check, 50)
    }
    check()
  })
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeout: number | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timeout = window.setTimeout(
          () => reject(new Error('Telegram authentication timed out')),
          timeoutMs,
        )
      }),
    ])
  } finally {
    if (timeout !== undefined) window.clearTimeout(timeout)
  }
}

// A missing account and a missing login session both use HTTP 404.
function rejection(error: ApiError, webApp = false): LoginStatus {
  if (error.status === 403) return 'not_active'
  if (error.status === 404 && (webApp || error.code === 'registration_required')) return 'registration_required'
  if (error.status === 404 || error.status === 410) return 'expired'
  return 'error'
}

let pollingSession: string | null = null

export async function loginWithTelegramWebApp(onStatus?: LoginOptions['onStatus']): Promise<boolean> {
  const webApp = await ensureTelegramWebApp()
  const initData = webApp?.initData
  if (!initData) return false

  try {
    webApp?.ready?.()
    webApp?.expand?.()
    const result = await withTimeout(
      api.telegramWebAppAuth(initData),
      TELEGRAM_AUTH_TIMEOUT_MS,
    )
    await setToken(result.access_token)
    return true
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status)) onStatus?.(rejection(error, true))
    return false
  }
}

export async function loginWithTelegram(options: LoginOptions = {}): Promise<boolean> {
  const { onStatus, timeoutMs = 10 * 60 * 1000, pollIntervalMs = 2000 } = options
  const { session_id } = await api.tgInit()
  window.localStorage.setItem(PENDING_SESSION_KEY, session_id)

  onStatus?.('opening_telegram')
  const telegramWindow = window.open(
    `https://t.me/${BOT_USERNAME}?start=pwa_${encodeURIComponent(session_id)}`,
    '_blank',
  )
  onStatus?.('waiting_confirmation')
  if (!telegramWindow) {
    window.location.assign(`https://t.me/${BOT_USERNAME}?start=pwa_${encodeURIComponent(session_id)}`)
    return false
  }

  pollingSession = session_id
  const deadline = Date.now() + timeoutMs

  return new Promise<boolean>((resolve) => {
    let settled = false
    let inFlight = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const finish = (result: boolean) => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      document.removeEventListener('visibilitychange', checkWhenVisible)
      if (pollingSession === session_id) pollingSession = null
      if (window.localStorage.getItem(PENDING_SESSION_KEY) === session_id) {
        window.localStorage.removeItem(PENDING_SESSION_KEY)
      }
      resolve(result)
    }

    const checkOnce = async () => {
      if (settled || inFlight) return
      if (window.localStorage.getItem(PENDING_SESSION_KEY) !== session_id) return finish(false)
      inFlight = true
      if (timer) clearTimeout(timer)
      try {
        const result = await withTimeout(api.tgCheck(session_id), TELEGRAM_AUTH_TIMEOUT_MS)
        if (window.localStorage.getItem(PENDING_SESSION_KEY) !== session_id) return finish(false)
        if (result.status === 'ok' && result.access_token) {
          await setToken(result.access_token)
          onStatus?.('success')
          finish(true)
          return
        }
      } catch (error) {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          if (window.localStorage.getItem(PENDING_SESSION_KEY) === session_id) onStatus?.(rejection(error))
          finish(false)
          return
        }
        // Temporary network/server errors may be retried within the deadline.
      } finally {
        inFlight = false
      }
      if (Date.now() >= deadline) {
        onStatus?.('timeout')
        finish(false)
        return
      }
      timer = setTimeout(checkOnce, pollIntervalMs)
    }

    const checkWhenVisible = () => {
      if (document.visibilityState === 'visible') void checkOnce()
    }

    document.addEventListener('visibilitychange', checkWhenVisible)
    void checkOnce()
  })
}

// Safari may navigate away or restore the login page from its back/forward cache.
let pendingRecovery: { id: string; request: Promise<boolean> } | null = null
export function resumePendingTelegramLogin(onStatus?: LoginOptions['onStatus']): Promise<boolean> {
  const session = window.localStorage.getItem(PENDING_SESSION_KEY)
  if (!session || session === pollingSession) return Promise.resolve(false)
  if (pendingRecovery?.id === session) return pendingRecovery.request
  const current = () => window.localStorage.getItem(PENDING_SESSION_KEY) === session
  const request = (async () => {
    try {
      const result = await withTimeout(api.tgCheck(session), TELEGRAM_AUTH_TIMEOUT_MS)
      if (!current()) return false
      if (result.status !== 'ok' || !result.access_token) {
        onStatus?.('waiting_confirmation')
        return false
      }
      await setToken(result.access_token)
      window.localStorage.removeItem(PENDING_SESSION_KEY)
      return true
    } catch (error) {
      if (current() && error instanceof ApiError && [403,404,410].includes(error.status)) {
        window.localStorage.removeItem(PENDING_SESSION_KEY)
        onStatus?.(rejection(error))
      }
      return false
    }
  })().finally(() => {
    if (pendingRecovery?.id === session) pendingRecovery = null
  })
  pendingRecovery = { id: session, request }
  return request
}
