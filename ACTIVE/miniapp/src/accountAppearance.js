// Embedded after the same palettes and sync controller used by the PWA.
function initAccountAppearance() {
  const panel = document.getElementById('theme-panel')
  const toggle = document.getElementById('theme-toggle')
  const message = document.getElementById('theme-status')
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const connected = tg?.initData && trackerOwner() && !U.previewMode
  const cacheKey = connected ? 'theme_' + trackerOwner() : 'local_theme'
  let choice = {palette: 'classic', mode: 'light', ...themeChoice(lsGet(cacheKey))}
  let resolved
  let previous
  const status = text => {
    message.textContent = text || (connected ? 'Оформление общее для Telegram и PWA.' : 'Оформление только на этом устройстве.')
  }
  function apply(change) {
    choice = {...choice, ...change}
    resolved = choice.mode === 'system' ? (media.matches ? 'dark' : 'light') : choice.mode
    for (const input of panel.querySelectorAll('input')) input.checked = choice[input.name] === input.value
    const colors = accountThemes[choice.palette][resolved]
    if (colors === previous) return
    previous = colors
    const root = document.documentElement
    for (const [key, value] of Object.entries(colors)) root.style.setProperty('--iq-' + key, value)
    root.style.colorScheme = resolved
    document.querySelector('meta[name="theme-color"]').content = colors.bg
    toggle.textContent = resolved === 'dark' ? '☀︎' : '◐'
    toggle.setAttribute('aria-label', resolved === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему')
    if (tg?.isVersionAtLeast?.('6.9')) {
      try { tg.setHeaderColor(colors.bg); tg.setBackgroundColor(colors.bg) } catch { /* Older Telegram */ }
    }
    if (current === 'wheel') drawWheel()
  }
  function update(change) {
    apply(change)
    try { lsSet(cacheKey, choice) } catch { /* Private browsing */ }
  }
  apply({})
  status('')
  const sync = connected && syncAccountTheme({
    request: async change => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 15000)
      try { return await trackerRequest('/mobile/theme', change, controller.signal) }
      finally { clearTimeout(timer) }
    },
    apply: update, status,
  })
  const choose = change => sync ? sync.change(change) : update(change)
  toggle.onclick = () => choose({mode: resolved === 'dark' ? 'light' : 'dark'})
  document.getElementById('ava').onclick = () => {
    panel.showModal()
    if (sync) void sync.refresh()
  }
  panel.onchange = event => choose({[event.target.name]: event.target.value})
  const followSystem = () => apply({})
  if (media.addEventListener) media.addEventListener('change', followSystem)
  else media.addListener(followSystem)
}
