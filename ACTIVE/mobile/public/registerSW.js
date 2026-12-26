(() => {
  const base = '/pwa/'
  const version = '__IQB_RELEASE__'
  if ('serviceWorker' in navigator) {
    const register = () => navigator.serviceWorker
      .register('/pwa/sw-native-v2.js?v=__IQB_RELEASE__', { scope: base, updateViaCache: 'none' })
      .catch(() => {})
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }

  // Restoring a suspended window can skip navigation entirely. Never reload
  // over an interaction, an unfinished test or a return from Telegram login.
  let touched = false
  let checking = false
  let offered = false
  for (const name of ['pointerdown', 'keydown', 'input']) {
    document.addEventListener(name, () => { touched = true }, { capture: true, once: true })
  }
  async function checkRelease() {
    if (checking || offered || document.hidden || navigator.onLine === false) return
    checking = true
    try {
      const response = await fetch(base + '?__iqb_check=' + Date.now(), { cache: 'no-store' })
      if (!response.ok || response.redirected || !response.headers.get('content-type')?.includes('text/html')) return
      const next = (await response.text()).match(/<meta name="iq-release" content="([a-f0-9]{20})">/)?.[1]
      if (!next || next === version || document.hidden) return
      offered = true
      if (!touched && !location.search && !location.hash && location.pathname === base) {
        location.reload()
        return
      }
      const button = document.createElement('button')
      button.textContent = 'Обновить приложение'
      button.type = 'button'
      button.style.cssText = 'position:fixed;top:calc(8px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:99998;padding:12px 18px;border:0;border-radius:14px;background:#104c3c;color:#fff;font:600 15px system-ui;white-space:nowrap'
      button.onclick = () => location.reload()
      document.body.appendChild(button)
    } catch {
      // An unavailable network must leave the offline session usable.
    } finally {
      checking = false
    }
  }
  window.addEventListener('pageshow', event => { if (event.persisted) checkRelease() })
  window.addEventListener('online', checkRelease)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (navigator.standalone || window.matchMedia('(display-mode: standalone)').matches)) checkRelease()
  })
})()
