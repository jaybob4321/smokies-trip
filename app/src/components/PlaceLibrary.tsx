import { useMemo, useState } from 'react'
import { PLACES, PREF_LABELS, CATEGORY_LABELS } from '../data/places'
import type { Place, Trip, Difficulty } from '../types'
import { useTrip } from '../state/store'
import { monthOf, fmtDur } from '../lib/time'
import { usd } from '../lib/budget'
import { Badge, Button, Est, Icon, cx } from './ui'

const DIFF: Record<Difficulty, number> = { Easy: 0, Moderate: 1, Strenuous: 2 }

export function scorePlace(p: Place, trip: Trip): number {
  const s = trip.settings
  let score = 0
  for (const t of p.tags) if (s.prefs.includes(t)) score += 2
  if (p.hiddenGem) score += 1.2
  if (p.category === 'hike') score += (s.hikeBias - 50) / 20
  if (p.category === 'scenic' || p.category === 'overlook') score += (50 - s.hikeBias) / 20
  if (p.hike && DIFF[p.hike.difficulty] > DIFF[s.maxDifficulty]) score -= 5
  if (p.seasonal?.closedMonths?.includes(monthOf(trip.startDate))) score -= 4
  if (p.category === 'paid' && !s.prefs.includes('paid')) score -= 1.5
  if (p.cost === 0) score += 0.5
  return score
}

const allPlaces = (trip: Trip) => [...PLACES, ...trip.customPlaces].filter((p) => p.category !== 'home' && p.category !== 'lodging')

export function PlaceLibrary({ onAdd, addLabel = 'Add', compact }: { onAdd: (placeId: string) => void; addLabel?: string; compact?: boolean }) {
  const { trip } = useTrip()
  const [q, setQ] = useState('')
  const [area, setArea] = useState('all')
  const [cat, setCat] = useState('all')
  const [freeOnly, setFreeOnly] = useState(false)
  const [gems, setGems] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const month = monthOf(trip.startDate)
  const used = useMemo(() => new Set(trip.days.flatMap((d) => d.stops.map((s) => s.placeId))), [trip.days])

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return allPlaces(trip)
      .filter((p) => (area === 'all' || p.area === area) && (cat === 'all' || p.category === cat) && (!freeOnly || p.cost === 0) && (!gems || p.hiddenGem))
      .filter((p) => !ql || (p.name + ' ' + p.summary + ' ' + p.tags.join(' ')).toLowerCase().includes(ql))
      .map((p) => ({ p, score: scorePlace(p, trip) }))
      .sort((a, b) => b.score - a.score)
  }, [trip, q, area, cat, freeOnly, gems])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="lib-q">Search activities</label>
        <input id="lib-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search waterfalls, elk, sunset…" className="min-w-[160px] flex-1" />
        <label className="sr-only" htmlFor="lib-area">Area</label>
        <select id="lib-area" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="all">All areas</option>
          {['Tennessee side', 'Townsend & Cades Cove', 'North Carolina side', 'En route'].map((a) => <option key={a}>{a}</option>)}
        </select>
        <label className="sr-only" htmlFor="lib-cat">Type</label>
        <select id="lib-cat" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">All types</option>
          {['hike', 'overlook', 'scenic', 'history', 'visitor', 'food', 'town', 'paid', 'roadstop'].map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-4 text-[13px]">
        <label className="flex items-center gap-1.5"><input id="lib-free" type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} />Free only</label>
        <label className="flex items-center gap-1.5"><input id="lib-gems" type="checkbox" checked={gems} onChange={(e) => setGems(e.target.checked)} />Hidden gems / less crowded</label>
        <span className="text-muted">Sorted by your preferences ({trip.settings.prefs.map((p) => PREF_LABELS[p]).join(', ') || 'none set'})</span>
      </div>
      <ul className={cx('grid gap-2', compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2')}>
        {list.map(({ p }) => {
          const closed = p.seasonal?.closedMonths?.includes(month)
          const isOpen = open === p.id
          return (
            <li key={p.id} className="rounded-md border border-line bg-surface">
              <div className="flex items-start gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <button className="text-left font-semibold leading-snug hover:text-haze" onClick={() => setOpen(isOpen ? null : p.id)} aria-expanded={isOpen}>{p.name}</button>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge>{CATEGORY_LABELS[p.category]}</Badge>
                    <Badge tone={p.cost ? 'warn' : 'ok'}>{p.cost ? usd(p.cost) : 'Free'}{p.cost ? <Est /> : null}</Badge>
                    <Badge>{fmtDur(p.durationMin)}</Badge>
                    {p.hike && <Badge tone="moss">{p.hike.miRT} mi · {p.hike.difficulty}</Badge>}
                    {p.hiddenGem && <Badge tone="haze">Hidden gem</Badge>}
                    {closed && <Badge tone="bad">Likely closed this month</Badge>}
                    {used.has(p.id) && <Badge tone="ember">In itinerary</Badge>}
                  </div>
                  <p className="mt-1 text-[13px] text-muted">{p.summary}</p>
                </div>
                <Button size="sm" variant="primary" onClick={() => onAdd(p.id)} aria-label={`${addLabel}: ${p.name}`}>{Icon.plus()}{addLabel}</Button>
              </div>
              {isOpen && <PlaceDetails p={p} />}
            </li>
          )
        })}
      </ul>
      {!list.length && <p className="text-muted">No matches. Clear a filter or try another word.</p>}
    </div>
  )
}

export function PlaceDetails({ p }: { p: Place }) {
  return (
    <div className="grid gap-x-6 gap-y-2 border-t border-line px-3 py-3 text-[13px] sm:grid-cols-2">
      <p className="sm:col-span-2">{p.details}</p>
      {p.hike && <Row k="Trail">{p.hike.miRT} mi round trip{p.hike.gainFt ? `, ~${p.hike.gainFt} ft gain` : ''} · {p.hike.difficulty}<span className="text-muted"> ({p.hike.source})</span></Row>}
      <Row k="Cost">{p.cost ? `${usd(p.cost)} per person — estimate${p.costNote ? `, ${p.costNote}` : ''}` : 'Free'}</Row>
      <Row k="Parking">{p.parking}{p.parkingCost ? ` (budgeted ${usd(p.parkingCost)})` : ''}</Row>
      <Row k="Accessibility">{p.accessibility}</Row>
      <Row k="Reservations">{p.reservations}</Row>
      {p.seasonal && <Row k="Season">{p.seasonal.note}</Row>}
      {p.bestTime && <Row k="Best time">{p.bestTime}</Row>}
      {p.safety && <Row k="Safety"><ul className="list-disc pl-4">{p.safety.map((s, i) => <li key={i}>{s}</li>)}</ul></Row>}
      {p.example && <Row k="Note"><span className="text-warn">Example entry — pick a specific business and verify prices and hours.</span></Row>}
      {p.link && <Row k="More"><a className="text-haze underline" href={p.link} target="_blank" rel="noreferrer">{p.link.replace(/^https?:\/\//, '')}</a></Row>}
    </div>
  )
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{k}</div>
      <div>{children}</div>
    </div>
  )
}
