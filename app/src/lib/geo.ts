import type { LatLng } from '../types'

export function decodePolyline(str: string, precision = 5): LatLng[] {
  let index = 0, lat = 0, lng = 0
  const out: LatLng[] = []
  const f = Math.pow(10, precision)
  while (index < str.length) {
    let b: number, shift = 0, result = 0
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5 } while (b >= 0x20)
    lat += result & 1 ? ~(result >> 1) : result >> 1
    shift = 0; result = 0
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5 } while (b >= 0x20)
    lng += result & 1 ? ~(result >> 1) : result >> 1
    out.push([lat / f, lng / f])
  }
  return out
}

const R = 6371008.8
export function haversine(a: LatLng, b: LatLng): number {
  const toR = Math.PI / 180
  const dLat = (b[0] - a[0]) * toR, dLon = (b[1] - a[1]) * toR
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

export function cumulative(coords: LatLng[]): number[] {
  const c = [0]
  for (let i = 1; i < coords.length; i++) c.push(c[i - 1] + haversine(coords[i - 1], coords[i]))
  return c
}

/** position at distance d along the line */
export function pointAt(coords: LatLng[], cum: number[], d: number): { pos: LatLng; idx: number } {
  if (coords.length === 0) return { pos: [0, 0], idx: 0 }
  if (d <= 0 || coords.length === 1) return { pos: coords[0], idx: 0 }
  const total = cum[cum.length - 1]
  if (d >= total) return { pos: coords[coords.length - 1], idx: coords.length - 1 }
  let lo = 0, hi = cum.length - 1
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= d) lo = mid; else hi = mid }
  const seg = cum[hi] - cum[lo] || 1
  const t = (d - cum[lo]) / seg
  const a = coords[lo], b = coords[hi]
  return { pos: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], idx: lo }
}

/** trim a line to at most maxM metres */
export function trimLine(coords: LatLng[], maxM: number): LatLng[] {
  const cum = cumulative(coords)
  if (cum[cum.length - 1] <= maxM) return coords
  const out: LatLng[] = []
  for (let i = 0; i < coords.length; i++) {
    if (cum[i] <= maxM) out.push(coords[i])
    else { out.push(pointAt(coords, cum, maxM).pos); break }
  }
  return out
}

export function bearing(a: LatLng, b: LatLng): number {
  const toR = Math.PI / 180
  const y = Math.sin((b[1] - a[1]) * toR) * Math.cos(b[0] * toR)
  const x = Math.cos(a[0] * toR) * Math.sin(b[0] * toR) - Math.sin(a[0] * toR) * Math.cos(b[0] * toR) * Math.cos((b[1] - a[1]) * toR)
  return (Math.atan2(y, x) * 180) / Math.PI
}

export const M_PER_MI = 1609.344
export const mi = (m: number) => m / M_PER_MI
