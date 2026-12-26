const BASE = '/pwa/'
const CACHE_PREFIX = 'iq-barakah-native-web-' + BASE
const CACHE_NAME = CACHE_PREFIX + '__IQB_RELEASE__'
const APP_SHELL = [
  BASE, BASE + 'manifest.webmanifest', BASE + 'icon.png',
  BASE + 'registerSW.js?v=__IQB_RELEASE__', '__IQB_MAIN__',
]

self.addEventListener('install', (event) => {
  // Keep the previous worker and its offline copy if this release is incomplete.
  event.waitUntil(caches.open(CACHE_NAME)
    .then(async cache => {
      await cache.addAll(APP_SHELL.map(path => new Request(path, { cache: 'no-store' })))
      const shell = await cache.match(BASE)
      if (!shell || !(await shell.text()).includes('name="iq-release" content="__IQB_RELEASE__"')) {
        throw new Error('PWA release is still uploading')
      }
    })
    .then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  // Preview and the live PWA share an origin with other applications.
  event.waitUntil(Promise.all([
    self.clients.claim(),
    caches.keys().then((keys) => Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)))),
  ]))
})

async function cached(key) {
  try { return await (await caches.open(CACHE_NAME)).match(key) }
  catch { return undefined }
}

async function respond(request, url, store) {
  if (request.mode === 'navigate' || url.pathname === BASE || url.pathname === BASE + 'index.html') {
    // Revalidate the entry page, even if the HTTP cache still considers it fresh.
    let response
    try {
      response = await fetch(request, { cache: 'no-store' })
    } catch (error) {
      const shell = await cached(BASE)
      if (shell) return shell
      throw error
    }
    if (response.status >= 500) return (await cached(BASE)) || response
    // A newer index must never replace the installed offline copy until
    // its own worker has cached the matching bundle.
    if (url.pathname === BASE && !url.search && response.ok && !response.redirected &&
        response.headers.get('content-type')?.includes('text/html')) store(BASE, response)
    return response
  }
  if (url.searchParams.has('__iqb_retry')) return fetch(request, { cache: 'no-store' })
  // Only versioned assets can be reused without a network check. Old worker
  // registrations, the manifest and other stable URLs must not get stuck.
  const path = url.pathname.slice(BASE.length)
  const immutable = /^(?:_expo\/static\/js\/web\/index-|launch-)[a-f0-9]+\.js$/.test(path)
    || path.startsWith('assets/') || (path === 'registerSW.js' && url.search === '?v=__IQB_RELEASE__')
  if (!immutable) {
    try { return await fetch(request, {cache: 'no-store'}) }
    catch (error) {
      const fallback = await cached(request)
      if (fallback) return fallback
      throw error
    }
  }
  const hit = await cached(request)
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok) store(request, response)
  return response
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return

  // Cache writes must neither hold up delivery nor fail a valid network response.
  let write
  const result = respond(event.request, url, (key, response) => {
    const copy = response.clone()
    write = caches.open(CACHE_NAME).then(async cache => {
      if (key === BASE && !(await copy.clone().text()).includes('name="iq-release" content="__IQB_RELEASE__"')) return
      await cache.put(key, copy)
    }).catch(() => {})
  })
  event.waitUntil(result.then(() => write, () => {}))
  event.respondWith(result)
})
