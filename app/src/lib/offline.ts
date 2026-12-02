import { useSyncExternalStore } from 'react'

export const MAP_PACK = {
  path: 'offline/smokies-streets-20261201.pmtiles',
  bytes: 16384857,
  sha256: 'e4d94e09e3ad01eac13608b41f8e6d599073136292c27eb12aee154b6ea8c158',
  bounds: [[35.25, -84.15], [35.95, -82.85]] as [[number, number], [number, number]],
}
export const MAP_CACHE = 'smokies-offline-maps-v1'
export const siteURL = (path: string) => new URL(path, new URL('./', location.href)).href
const listeners = new Set<() => void>()
let state = { online: navigator.onLine, appReady: false, mapReady: false, busy: false, progress: 0, error: '', persistent: false }
function update(patch: Partial<typeof state>) {
  state = { ...state, ...patch }
  listeners.forEach((f) => f())
}
export function useOffline() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => state)
}

export async function savedMap(): Promise<Response | undefined> {
  if (!('caches' in window)) return
  const response = await (await caches.open(MAP_CACHE)).match(siteURL(MAP_PACK.path))
  return response?.headers.get('X-Smokies-SHA256') === MAP_PACK.sha256 ? response : undefined
}

let registration: Promise<ServiceWorkerRegistration> | undefined
export async function prepareApp() {
  if (!('serviceWorker' in navigator) || !('caches' in window)) throw new Error('Offline saving is unavailable in this browser. Open this site in Safari over HTTPS.')
  registration ??= navigator.serviceWorker.register(siteURL('sw.js'), { scope: siteURL('./'), updateViaCache: 'none' }).catch((error) => { registration = undefined; throw error })
  await registration
  // A failed install must never leave the download button waiting forever.
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('The app could not finish saving. Stay online and try again.')), 20000)
    navigator.serviceWorker.ready.then(() => { clearTimeout(timer); resolve() }, (error) => { clearTimeout(timer); reject(error) })
  })
  await checkDownloads()
  if (!state.appReady) throw new Error('The app is not saved yet. Reload while connected and try again.')
}

export async function checkDownloads() {
  try {
    const keys = await caches.keys()
    let appReady = false
    for (const key of keys.filter((k) => k.startsWith('smokies-shell-'))) {
      if (await (await caches.open(key)).match(siteURL('index.html'))) appReady = true
    }
    update({ appReady, mapReady: !!(await savedMap()) })
  } catch { update({ appReady: false, mapReady: false }) }
}

let controller: AbortController | undefined
export function cancelDownload() { controller?.abort() }

export async function downloadOffline() {
  if (state.busy) return
  controller = new AbortController()
  const signal = controller.signal
  update({ busy: true, progress: 0, error: '' })
  try {
    await prepareApp()
    signal.throwIfAborted()
    if (!(await savedMap())) {
      const response = await fetch(siteURL(MAP_PACK.path), { signal, cache: 'no-store' })
      if (!response.ok || !response.body) throw new Error('Street map download failed. Check your connection and try again.')
      const reader = response.body.getReader()
      const chunks: Uint8Array[] = []
      let received = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        received += value.byteLength
        if (received > MAP_PACK.bytes) { await reader.cancel(); throw new Error('Unexpected map file. Reload the site and try again.') }
        chunks.push(value)
        update({ progress: Math.min(99, Math.floor(received / MAP_PACK.bytes * 100)) })
      }
      const blob = new Blob(chunks, { type: 'application/octet-stream' })
      if (blob.size !== MAP_PACK.bytes) throw new Error('The street map download was incomplete. Please try again.')
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), (b) => b.toString(16).padStart(2, '0')).join('')
      if (hash !== MAP_PACK.sha256) throw new Error('The street map failed verification. Please try again.')
      signal.throwIfAborted()
      await (await caches.open(MAP_CACHE)).put(siteURL(MAP_PACK.path), new Response(blob, { headers: { 'Content-Type': 'application/octet-stream', 'X-Smokies-SHA256': hash } }))
    }
    const persistent = await navigator.storage?.persist?.().catch(() => false) ?? false
    await checkDownloads()
    update({ persistent, progress: 100 })
    window.dispatchEvent(new Event('smokies-map-changed'))
  } catch (error) {
    update({ error: signal.aborted ? 'Download canceled. You can try again when ready.' : error instanceof Error ? error.message : 'Could not save offline. Check free storage and try again.' })
    await checkDownloads()
  } finally { controller = undefined; update({ busy: false }) }
}

export async function removeMap() {
  try {
    await caches.delete(MAP_CACHE)
    await checkDownloads()
    window.dispatchEvent(new Event('smokies-map-changed'))
  } catch { update({ error: 'Could not remove the downloaded map.' }) }
}

export function startOffline() {
  const online = () => update({ online: navigator.onLine })
  window.addEventListener('online', online)
  window.addEventListener('offline', online)
  window.addEventListener('focus', () => { void checkDownloads() })
  void checkDownloads()
  void prepareApp().catch(() => { /* The Offline tab explains how to retry. */ })
}
