// Replaced with an index.html content hash by copy-site.mjs.
const SHELL = 'smokies-shell-07b6988ce4e9d20d'
const INDEX = new URL('index.html', self.registration.scope).href
const ASSETS = ['index.html', 'manifest.webmanifest', 'icon.svg', 'apple-touch-icon.png'].map((p) => new URL(p, self.registration.scope).href)
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await (await caches.open(SHELL)).addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('smokies-shell-') && key !== SHELL) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  // Cache only this app's entry points; never turn missing downloads into HTML.
  const path = url.origin + url.pathname
  const navigation = event.request.mode === 'navigate' && [self.registration.scope, INDEX].includes(path)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || (!navigation && !ASSETS.includes(path))) return
  event.respondWith((async () => {
    // The HTML is self-contained. Cache first makes mountain startup immediate.
    const saved = await (await caches.open(SHELL)).match(navigation ? INDEX : path)
    if (!saved) return fetch(event.request)
    // Materialize cached bytes before handing them to a new page. This avoids
    // handing WebKit a disk-backed response stream as its last client closes.
    const bytes = await saved.arrayBuffer()
    const headers = new Headers(saved.headers)
    headers.delete('Content-Encoding')
    headers.delete('Content-Length')
    return new Response(bytes, { status: saved.status, statusText: saved.statusText, headers })
  })())
})
