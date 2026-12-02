import { useSyncExternalStore } from 'react'
import maps from '../data/offline-maps.json'
import guides from '../data/offline-guides.json'

export interface OfflineAsset { id: string; title: string; path: string; bytes: number; sha256: string }
export interface MapPack extends OfflineAsset { bounds: [[number, number], [number, number]]; maxZoom: number; description: string }
export const MAP_PACKS = maps as MapPack[]
export const MAP_PACK = MAP_PACKS[0]
export const GUIDES = guides
export const ASSETS: OfflineAsset[] = [...MAP_PACKS, ...GUIDES]
// Keep the original cache so existing park downloads are reused.
export const MAP_CACHE = 'smokies-offline-maps-v1'
export const siteURL = (path: string) => new URL(path, new URL('./', location.href)).href
const listeners = new Set<() => void>()
let state = { online: navigator.onLine, appReady: false, mapReady: false, savedIds: [] as string[], busy: false, progress: 0, downloading: '', error: '', persistent: false }
function update(patch: Partial<typeof state>) {
  state = { ...state, ...patch }
  listeners.forEach((f) => f())
}
export function useOffline() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => state)
}

export async function savedAsset(asset: OfflineAsset): Promise<Response | undefined> {
  if (!('caches' in window)) return
  const response = await (await caches.open(MAP_CACHE)).match(siteURL(asset.path))
  return response?.headers.get('X-Smokies-SHA256') === asset.sha256 ? response : undefined
}
export const savedMap = () => savedAsset(MAP_PACK)

let registration: Promise<ServiceWorkerRegistration> | undefined
export async function prepareApp() {
  if (!('serviceWorker' in navigator) || !('caches' in window)) throw new Error('Offline saving is unavailable in this browser. Open this site in Safari over HTTPS.')
  registration ??= navigator.serviceWorker.register(siteURL('sw.js'), { scope: siteURL('./'), updateViaCache: 'none' }).catch((error) => { registration = undefined; throw error })
  await registration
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
    const savedIds: string[] = []
    for (const asset of ASSETS) if (await savedAsset(asset)) savedIds.push(asset.id)
    const persistent = await navigator.storage?.persisted?.().catch(() => false) ?? false
    update({ appReady, savedIds, mapReady: savedIds.includes('park'), persistent })
  } catch { update({ appReady: false, mapReady: false, savedIds: [] }) }
}

let controller: AbortController | undefined
export function cancelDownload() { controller?.abort() }

export async function downloadOffline(ids = ASSETS.map((a) => a.id)) {
  if (state.busy) return
  controller = new AbortController()
  const signal = controller.signal
  update({ busy: true, progress: 0, downloading: 'Saving planner', error: '' })
  try {
    await prepareApp()
    signal.throwIfAborted()
    const missing: OfflineAsset[] = []
    for (const asset of ASSETS.filter((a) => ids.includes(a.id))) if (!(await savedAsset(asset))) missing.push(asset)
    const total = missing.reduce((n, a) => n + a.bytes, 0)
    let completed = 0
    for (const asset of missing) {
      update({ downloading: asset.title })
      const response = await fetch(siteURL(asset.path), { signal, cache: 'no-store' })
      if (!response.ok || !response.body) throw new Error(`${asset.title} download failed. Check your connection and try again.`)
      const reader = response.body.getReader()
      const chunks: Uint8Array[] = []
      let received = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        received += value.byteLength
        if (received > asset.bytes) { await reader.cancel(); throw new Error('Unexpected download file. Reload the site and try again.') }
        chunks.push(value)
        update({ progress: Math.min(99, Math.floor((completed + received) / total * 100)) })
      }
      const type = asset.path.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream'
      const blob = new Blob(chunks, { type })
      if (blob.size !== asset.bytes) throw new Error(`${asset.title} download was incomplete. Please try again.`)
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), (b) => b.toString(16).padStart(2, '0')).join('')
      if (hash !== asset.sha256) throw new Error(`${asset.title} failed verification. Please try again.`)
      signal.throwIfAborted()
      await (await caches.open(MAP_CACHE)).put(siteURL(asset.path), new Response(blob, { headers: { 'Content-Type': type, 'X-Smokies-SHA256': hash } }))
      completed += asset.bytes
      // Each verified file survives cancellation or failure of a later file.
      await checkDownloads()
    }
    await navigator.storage?.persist?.().catch(() => false)
    await checkDownloads()
    update({ progress: 100, downloading: '' })
  } catch (error) {
    update({ error: signal.aborted ? 'Download canceled. Completed files are kept; download again to resume.' : error instanceof Error ? error.message : 'Could not save offline. Check free storage and try again.' })
    await checkDownloads()
  } finally { controller = undefined; update({ busy: false }) }
}

export async function removeAsset(asset: OfflineAsset) {
  try {
    await (await caches.open(MAP_CACHE)).delete(siteURL(asset.path))
    await checkDownloads()
  } catch { update({ error: 'Could not remove the downloaded file.' }) }
}

export function startOffline() {
  const online = () => update({ online: navigator.onLine })
  window.addEventListener('online', online)
  window.addEventListener('offline', online)
  window.addEventListener('focus', () => { void checkDownloads() })
  void checkDownloads()
  void prepareApp().catch(() => { /* The Offline tab explains how to retry. */ })
}
