import routesRaw from '../data/geo/routes.json'
import matrixRaw from '../data/geo/matrix.json'
import trailsRaw from '../data/geo/trails.json'
import coords from '../data/coords.json'
import type { LatLng, Leg, Place, Trip } from '../types'
import { decodePolyline, haversine, trimLine, M_PER_MI } from './geo'

/*
 * Road routing, in order of preference:
 *  1. 'stored'  – real road geometry from OSRM (OpenStreetMap), precomputed for every catalog pair
 *  2. 'live'    – fetched now from the public OSRM server (custom places, edited home address)
 *  3. 'matrix'  – real OSRM distance & time, but the road shape is not stored (drawn as a dashed line)
 *  4. 'straight'– nothing available: straight dotted line, distance as the crow flies, time unknown
 */

const ROUTES = routesRaw as unknown as Record<string, [number, number, string]>
const MATRIX = matrixRaw as { ids: string[]; dist: number[][]; dur: number[][] }
const TRAILS = trailsRaw as unknown as Record<string, [number, string, [number, number]]>
const NODES = { ...coords.drive, ...coords.corridor } as unknown as Record<string, [number, number]>
const MIDX: Record<string, number> = Object.fromEntries(MATRIX.ids.map((id, i) => [id, i]))

const decoded = new Map<string, LatLng[]>()

export interface Endpoint { key: string; node: string | null; ll: LatLng; name: string }

export function endpointFor(place: Place, trip: Trip): Endpoint {
  if (place.id === 'home') {
    const ll: LatLng = [trip.home.lat, trip.home.lon]
    const def = NODES.home
    const node = haversine(ll, def) < 500 ? 'home' : null
    return { key: node ?? `${ll[0].toFixed(5)},${ll[1].toFixed(5)}`, node, ll, name: trip.home.name }
  }
  const node = place.custom ? null : place.node ?? place.id
  const valid = node && NODES[node] ? node : null
  const ll: LatLng = [place.lat, place.lon]
  return { key: valid ?? `${ll[0].toFixed(5)},${ll[1].toFixed(5)}`, node: valid, ll, name: place.name }
}

// ---------- live routing cache (persisted) ----------
type LiveEntry = { d: number; t: number; g: string } | { failed: number }
const LIVE_KEY = 'smokies-live-routes-v1'
let live: Record<string, LiveEntry> = {}
try { live = JSON.parse(localStorage.getItem(LIVE_KEY) || '{}') } catch { live = {} }
const pending = new Set<string>()
const listeners = new Set<() => void>()
let version = 0
export const routingVersion = () => version
export function subscribeRouting(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
const bump = () => { version++; listeners.forEach((f) => f()) }
const persist = () => { try { localStorage.setItem(LIVE_KEY, JSON.stringify(live)) } catch { /* storage unavailable */ } }

export type LiveStatus = 'idle' | 'loading' | 'failed'
export function liveStatus(a: Endpoint, b: Endpoint): LiveStatus {
  const k = `${a.key}>${b.key}`
  if (pending.has(k)) return 'loading'
  const e = live[k]
  if (e && 'failed' in e) return 'failed'
  return 'idle'
}

async function fetchLive(a: Endpoint, b: Endpoint) {
  const k = `${a.key}>${b.key}`
  if (pending.has(k)) return
  pending.add(k); bump()
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 9000)
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${a.ll[1]},${a.ll[0]};${b.ll[1]},${b.ll[0]}?overview=full&geometries=polyline`
    const r = await fetch(url, { signal: ctl.signal })
    const j = await r.json()
    if (j.code !== 'Ok') throw new Error(j.code)
    live[k] = { d: j.routes[0].distance, t: j.routes[0].duration, g: j.routes[0].geometry }
  } catch {
    live[k] = { failed: Date.now() }
  } finally {
    clearTimeout(timer)
    pending.delete(k); persist(); bump()
  }
}

export function retryLive(a: Endpoint, b: Endpoint) {
  delete live[`${a.key}>${b.key}`]
  void fetchLive(a, b)
}

export function getLeg(a: Endpoint, b: Endpoint): Leg {
  if (a.key === b.key) return { from: a.key, to: b.key, distM: 0, durS: 0, coords: [a.ll, b.ll], source: 'same' }
  const k = `${a.key}>${b.key}`
  if (a.node && b.node) {
    const r = ROUTES[`${a.node}>${b.node}`]
    if (r) {
      let c = decoded.get(k)
      if (!c) { c = decodePolyline(r[2]); decoded.set(k, c) }
      return { from: a.key, to: b.key, distM: r[0], durS: r[1], coords: c, source: 'stored' }
    }
    const i = MIDX[a.node], j = MIDX[b.node]
    if (i !== undefined && j !== undefined && MATRIX.dist[i][j]) {
      return { from: a.key, to: b.key, distM: MATRIX.dist[i][j], durS: MATRIX.dur[i][j], coords: [a.ll, b.ll], source: 'matrix' }
    }
  }
  const e = live[k]
  if (e && 'g' in e) {
    let c = decoded.get(k)
    if (!c) { c = decodePolyline(e.g); decoded.set(k, c) }
    return { from: a.key, to: b.key, distM: e.d, durS: e.t, coords: c, source: 'live' }
  }
  if (!e && typeof window !== 'undefined') queueMicrotask(() => void fetchLive(a, b))
  return { from: a.key, to: b.key, distM: haversine(a.ll, b.ll), durS: null, coords: [a.ll, b.ll], source: 'straight' }
}

/** Real trail geometry (OSM) for a hike, trimmed to the published one-way distance. */
export function trailFor(place: Place): { coords: LatLng[]; routedMi: number } | null {
  const id = place.hike?.trailId
  if (!id) return null
  const t = TRAILS[id]
  if (!t || t[0] < 30) return null
  let c = decoded.get('trail:' + id)
  if (!c) {
    c = decodePolyline(t[1])
    const oneWayM = place.hike!.loop ? Infinity : (place.hike!.miRT / 2) * M_PER_MI
    if (Number.isFinite(oneWayM)) c = trimLine(c, oneWayM * 1.03)
    decoded.set('trail:' + id, c)
  }
  return { coords: c, routedMi: t[0] / M_PER_MI }
}

export const SOURCE_LABEL: Record<Leg['source'], string> = {
  stored: 'Road route (OSRM / OpenStreetMap)',
  live: 'Road route (fetched live from OSRM)',
  matrix: 'OSRM distance & time; road shape not stored',
  straight: 'No route data: straight-line distance, time unknown',
  same: 'Same location',
}
