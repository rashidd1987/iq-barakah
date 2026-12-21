// Both clients use this queue. Never submit the other field from a stale view.
export function themeChoice(value) {
  const choice = {}
  if (value?.palette === 'classic' || value?.palette === 'feminine') choice.palette = value.palette
  if (['light', 'dark', 'system'].includes(value?.mode)) choice.mode = value.mode
  return choice
}

export function syncAccountTheme({ request, apply, status, legacy, migrated }) {
  let current = null
  let pending = {}
  let busy = false
  let stopped = false
  let firstRead = true
  const has = obj => Object.keys(obj).length !== 0

  function accept(result) {
    if (!result?.account || (current && result.account !== current.account) ||
        !Number.isInteger(result.revision) || result.revision < (current?.revision ?? 0) ||
        Object.keys(themeChoice(result)).length !== 2) throw Error('Invalid theme response')
    current = result
  }

  async function refresh() {
    if (stopped || busy) return
    busy = true
    let sending = {}
    try {
      if (!current || !has(pending)) {
        const data = await request()
        if (stopped) return
        accept(data)
        // Only the PWA has a pre-sync preference. The server ignores this
        // insert if another device already made an explicit choice.
        if (firstRead && !current.revision && has(themeChoice(legacy))) {
          const imported = await request({account: current.account, ...themeChoice(legacy), initialize: true})
          if (stopped) return
          accept(imported)
        }
        if (firstRead) migrated?.()
        firstRead = false
      }
      while (has(pending)) {
        sending = pending
        pending = {}
        const saved = await request({account: current.account, ...sending})
        if (stopped) return
        accept(saved)
        sending = {}
      }
      apply(themeChoice(current))
      status('')
    } catch {
      if (stopped) return
      pending = {...sending, ...pending}
      status(has(pending) ? 'Не сохранено. Повторим при подключении.' : 'Нет связи с настройками аккаунта.')
    } finally {
      busy = false
    }
  }

  const resume = () => { if (!document.hidden) void refresh() }
  const events = ['focus', 'pageshow', 'online']
  for (const event of events) window.addEventListener(event, resume)
  document.addEventListener('visibilitychange', resume)
  // Covers two windows that stay visible without a focus change.
  const timer = window.setInterval(resume, 20000)
  void refresh()
  return {
    change(input) {
      if (stopped) return
      const choice = themeChoice(input)
      if (!has(choice)) return
      apply(choice)
      Object.assign(pending, choice)
      status('Сохранение…')
      void refresh()
    },
    refresh,
    destroy() {
      stopped = true
      window.clearInterval(timer)
      for (const event of events) window.removeEventListener(event, resume)
      document.removeEventListener('visibilitychange', resume)
    },
  }
}
