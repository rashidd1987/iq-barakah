const BASE = '/pwa/'
const CACHE_PREFIX = 'iq-barakah-native-web-' + BASE
const CACHE_NAME = CACHE_PREFIX + 'v7-practice-review-20261217'
const APP_SHELL = [BASE, BASE + 'manifest.webmanifest', BASE + 'icon.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) =>
    cache.addAll(APP_SHELL.map(path => new Request(path, { cache: 'no-cache' })))))
  self.skipWaiting()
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
  if (request.mode === 'navigate') {
    // Revalidate the entry page, even if the HTTP cache still considers it fresh.
    let response
    try {
      response = await fetch(request, { cache: 'no-cache' })
    } catch (error) {
      const shell = await cached(BASE)
      if (shell) return shell
      throw error
    }
    if (response.status >= 500) return (await cached(BASE)) || response
    if (url.pathname === BASE && response.ok && !response.redirected &&
        response.headers.get('content-type')?.includes('text/html')) store(BASE, response)
    return response
  }
  if (url.searchParams.has('__iqb_retry')) return fetch(request, { cache: 'no-store' })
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
    write = caches.open(CACHE_NAME).then(cache => cache.put(key, copy)).catch(() => {})
  })
  event.waitUntil(result.then(() => write, () => {}))
  event.respondWith(result)
})
