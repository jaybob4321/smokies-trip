import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Trip } from '../types'
import { sampleTrip, septemberTiming } from '../data/sampleTrip'
import { computeBudget, type Budget } from '../lib/budget'
import { scheduleTrip, type DaySched } from '../lib/schedule'
import { routingVersion, subscribeRouting } from '../lib/routing'

const KEY = 'smokies-trip-v7'
const V6_KEY = 'smokies-trip-v6'
const V5_KEY = 'smokies-trip-v5'
const V4_KEY = 'smokies-trip-v4'
const V3_KEY = 'smokies-trip-v3'
const PREV_KEY = 'smokies-trip-v2'
const OLD_KEY = 'smokies-trip-v1'
const SNAP_KEY = 'smokies-trip-snapshots-v1'

export interface Snapshot { id: string; label: string; savedAt: string; trip: Trip }

function safeGet(key: string): string | null { try { return localStorage.getItem(key) } catch { return null } }
function safeSet(key: string, val: string): boolean { try { localStorage.setItem(key, val); return true } catch { return false } }

export function validateTrip(x: unknown): x is Trip {
  const t = x as Trip
  return !!t && t.version === 1 && Array.isArray(t.days) && typeof t.startDate === 'string' && !!t.settings && Array.isArray(t.checklist)
}

const RESERVE_TEXT = 'Reserve all 7 campsite nights on Recreation.gov (Cades Cove ×2, Elkmont ×2, Smokemont ×3)'

function patchChecklist(list: Trip['checklist'], fresh: Trip): Trip['checklist'] {
  if (!list.some((c) => c.kind)) {
    const done = new Set(list.filter((c) => c.done).map((c) => c.text))
    return fresh.checklist.map((c) => ({ ...c, done: done.has(c.text) }))
  }
  const byText = new Map(fresh.checklist.filter((c) => c.link).map((c) => [c.text, c]))
  return list.map((c) => {
    if (c.text.startsWith('Reserve all 4 campsites') || c.text.startsWith('Reserve all 6 campsite nights')) return { ...c, text: RESERVE_TEXT }
    const f = byText.get(c.text)
    return f && !c.link ? { ...c, link: f.link, linkLabel: f.linkLabel, note: f.note, price: f.price } : c
  })
}

function loadInitial(): { trip: Trip; restored: boolean; previous?: Trip; previousKey?: string; previousLabel?: string } {
  const fresh = sampleTrip()
  const raw = safeGet(KEY)
  if (raw) {
    try {
      const t = JSON.parse(raw)
      if (validateTrip(t)) return { trip: { ...fresh, ...t, checklist: patchChecklist(t.checklist, fresh), settings: { ...fresh.settings, ...t.settings } }, restored: true }
    } catch { /* corrupted: fall back */ }
  }
  // Keep the complete saved trip and all personal choices. Only replace the old,
  // unconfirmed April placeholder; explicitly chosen dates are left alone.
  const v6 = safeGet(V6_KEY)
  if (v6) {
    try {
      const t = JSON.parse(v6)
      if (validateTrip(t)) {
        const useSeptember = !t.datesConfirmed && t.startDate === '2027-04-19'
        const trip: Trip = { ...fresh, ...t, checklist: patchChecklist(t.checklist, fresh), settings: { ...fresh.settings, ...t.settings },
          ...(useSeptember ? { startDate: fresh.startDate, datesConfirmed: true, days: septemberTiming(t.days) } : {}) }
        return { trip, restored: true, previous: t, previousKey: V6_KEY, previousLabel: 'Before September 2027 date selection' }
      }
    } catch { /* corrupted: try earlier versions */ }
  }
  // Upgrade any saved 7-day plan to the 8-day itinerary. The person's own choices (checklist, settings, rates,
  // home, custom stops, confirmed dates, extra ideas) carry over; the old plan is kept under Saved versions.
  for (const [key, label] of [[V5_KEY, '7-day plan (before the 8-day update)'], [V4_KEY, '7-day plan (before the 8-day update)'], [V3_KEY, '7-day plan (before the 8-day update)']] as const) {
    const saved = safeGet(key)
    if (!saved) continue
    try {
      const t = JSON.parse(saved) as Trip
      if (!validateTrip(t)) continue
      const planned = new Set([...fresh.days.flatMap((d) => d.stops), ...fresh.unscheduled].map((x) => x.placeId))
      const trip: Trip = {
        ...fresh,
        name: t.name, destination: t.destination, home: t.home, customPlaces: t.customPlaces ?? [], rates: t.rates,
        checklist: patchChecklist(t.checklist, fresh),
        settings: { ...fresh.settings, ...t.settings },
        unscheduled: [...fresh.unscheduled, ...t.unscheduled.filter((x) => !planned.has(x.placeId))],
        ...(t.datesConfirmed ? { startDate: t.startDate, datesConfirmed: true } : {}),
      }
      return { trip, restored: true, previous: t, previousKey: key, previousLabel: label }
    } catch { /* ignore */ }
  }
  // Upgrade from the 5-day plan: switch to the new 7-day itinerary, keep the person's own choices.
  const prev = safeGet(PREV_KEY)
  if (prev) {
    try {
      const t = JSON.parse(prev)
      if (validateTrip(t)) {
        const trip: Trip = {
          ...fresh,
          name: t.name, destination: t.destination, home: t.home, customPlaces: t.customPlaces ?? [], rates: t.rates,
          checklist: patchChecklist(t.checklist, fresh),
          settings: { ...fresh.settings, ...t.settings, gearInBudget: false },
          ...(t.datesConfirmed ? { startDate: t.startDate, datesConfirmed: true } : {}),
        }
        return { trip, restored: true, previous: t, previousKey: PREV_KEY, previousLabel: '5-day plan (before the 7-day update)' }
      }
    } catch { /* ignore */ }
  }
  return { trip: fresh, restored: false }
}

interface Ctx {
  trip: Trip
  update: (fn: (t: Trip) => void) => void
  replace: (t: Trip) => void
  scheds: DaySched[]
  budget: Budget
  saveState: 'saved' | 'unsaved' | 'unavailable'
  restored: boolean
  selectedDay: number | 'all'
  setSelectedDay: (d: number | 'all') => void
  focusStop: string | null
  setFocusStop: (uid: string | null) => void
  snapshots: Snapshot[]
  saveSnapshot: (label: string) => void
  deleteSnapshot: (id: string) => void
}

const TripCtx = createContext<Ctx | null>(null)

export function TripProvider({ children }: { children: ReactNode }) {
  const init = useRef(loadInitial())
  const [trip, setTrip] = useState<Trip>(init.current.trip)
  const [saveState, setSaveState] = useState<Ctx['saveState']>(init.current.previous ? 'unsaved' : 'saved')
  const [selectedDay, setSelectedDayRaw] = useState<number | 'all'>(0)
  const [focusStop, setFocusStop] = useState<string | null>(null)
  const [snapshots, setSnapshots] = useState<Snapshot[]>(() => {
    let list: Snapshot[] = []
    try { list = JSON.parse(safeGet(SNAP_KEY) || '[]') } catch { list = [] }
    // The plan switched from motels to car camping. Keep any earlier saved plan as a restorable version.
    const old = safeGet(OLD_KEY)
    if (old) {
      try {
        const t = JSON.parse(old)
        if (validateTrip(t)) { list = [{ id: 'v1', label: 'Earlier motel plan', savedAt: new Date().toISOString(), trip: t }, ...list]; safeSet(SNAP_KEY, JSON.stringify(list)) }
      } catch { /* ignore */ }
      try { localStorage.removeItem(OLD_KEY) } catch { /* ignore */ }
    }
    const { previous, previousKey, previousLabel } = init.current
    if (previous && previousKey) {
      const id = previousKey.replace('smokies-trip-', '')
      list = [{ id, label: previousLabel ?? 'Earlier plan', savedAt: new Date().toISOString(), trip: previous }, ...list.filter((x) => x.id !== id)]
      safeSet(SNAP_KEY, JSON.stringify(list))
      try { localStorage.removeItem(previousKey) } catch { /* ignore */ }
    }
    return list
  })
  const rv = useSyncExternalStore(subscribeRouting, routingVersion)

  const update = useCallback((fn: (t: Trip) => void) => {
    setTrip((prev) => { const next = structuredClone(prev); fn(next); return next })
    setSaveState('unsaved')
  }, [])
  const replace = useCallback((t: Trip) => { setTrip(t); setSaveState('unsaved'); setSelectedDayRaw(0) }, [])

  useEffect(() => {
    if (saveState !== 'unsaved') return
    const h = setTimeout(() => setSaveState(safeSet(KEY, JSON.stringify(trip)) ? 'saved' : 'unavailable'), 400)
    return () => clearTimeout(h)
  }, [trip, saveState])

  const setSelectedDay = useCallback((d: number | 'all') => { setSelectedDayRaw(d); setFocusStop(null) }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const scheds = useMemo(() => scheduleTrip(trip), [trip, rv])
  const budget = useMemo(() => computeBudget(trip, scheds), [trip, scheds])

  const saveSnapshot = useCallback((label: string) => {
    setSnapshots((prev) => {
      const next = [{ id: Date.now().toString(36), label: label || 'Saved version', savedAt: new Date().toISOString(), trip }, ...prev].slice(0, 12)
      safeSet(SNAP_KEY, JSON.stringify(next))
      return next
    })
  }, [trip])
  const deleteSnapshot = useCallback((id: string) => {
    setSnapshots((prev) => { const next = prev.filter((s) => s.id !== id); safeSet(SNAP_KEY, JSON.stringify(next)); return next })
  }, [])

  const sel = typeof selectedDay === 'number' && selectedDay >= trip.days.length ? trip.days.length - 1 : selectedDay

  const value: Ctx = { trip, update, replace, scheds, budget, saveState, restored: init.current.restored, selectedDay: sel, setSelectedDay, focusStop, setFocusStop, snapshots, saveSnapshot, deleteSnapshot }
  return <TripCtx.Provider value={value}>{children}</TripCtx.Provider>
}

export function useTrip(): Ctx {
  const c = useContext(TripCtx)
  if (!c) throw new Error('TripProvider missing')
  return c
}
