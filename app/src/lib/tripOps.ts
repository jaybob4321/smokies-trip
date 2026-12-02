import type { Day, Stop, Trip } from '../types'
import { makeStop, uid } from '../data/sampleTrip'

export type Target = number | 'unscheduled'

const listOf = (t: Trip, target: Target): Stop[] => (target === 'unscheduled' ? t.unscheduled : t.days[target].stops)

export function addStop(t: Trip, target: Target, placeId: string, at?: number) {
  const pl = t.customPlaces.find((p) => p.id === placeId)
  const stop = pl ? { uid: uid(), placeId, durationMin: pl.durationMin, cost: pl.cost } : makeStop(placeId)
  const list = listOf(t, target)
  list.splice(at ?? list.length, 0, stop)
  return stop.uid
}

export function findStop(t: Trip, stopUid: string): { target: Target; index: number } | null {
  for (let d = 0; d < t.days.length; d++) {
    const i = t.days[d].stops.findIndex((s) => s.uid === stopUid)
    if (i >= 0) return { target: d, index: i }
  }
  const i = t.unscheduled.findIndex((s) => s.uid === stopUid)
  return i >= 0 ? { target: 'unscheduled', index: i } : null
}

export function removeStop(t: Trip, stopUid: string) {
  const f = findStop(t, stopUid)
  if (f) listOf(t, f.target).splice(f.index, 1)
}

export function moveStop(t: Trip, stopUid: string, to: Target, toIndex?: number) {
  const f = findStop(t, stopUid)
  if (!f) return
  const [s] = listOf(t, f.target).splice(f.index, 1)
  const dest = listOf(t, to)
  const idx = toIndex === undefined ? dest.length : Math.max(0, Math.min(dest.length, toIndex))
  dest.splice(idx, 0, s)
}

export function shiftStop(t: Trip, stopUid: string, delta: number) {
  const f = findStop(t, stopUid)
  if (!f) return
  const list = listOf(t, f.target)
  const j = f.index + delta
  if (j < 0 || j >= list.length) return
  ;[list[f.index], list[j]] = [list[j], list[f.index]]
}

/** Grow or shrink the trip. New days are "flex days" inserted before the drive home;
 *  removed days send their stops to the Unscheduled ideas list (nothing is lost). */
export function setDayCount(t: Trip, n: number) {
  n = Math.max(2, Math.min(14, Math.round(n)))
  while (t.days.length < n) {
    const insertAt = t.days.length - 1
    const prevLodging = t.days[insertAt - 1]?.lodgingId ?? 'lodge-pf'
    const d: Day = { id: uid('d'), title: 'Flex day', departTime: t.settings.defaultDepart, stops: [], lodgingId: prevLodging === 'home' ? 'lodge-pf' : prevLodging, notes: 'Add activities from Explore or the Unscheduled ideas list.' }
    t.days.splice(insertAt, 0, d)
  }
  while (t.days.length > n) {
    const removeAt = t.days.length - 2
    const [d] = t.days.splice(removeAt, 1)
    t.unscheduled.push(...d.stops)
  }
  t.days[t.days.length - 1].lodgingId = 'home'
}
