import { useState, type DragEvent } from 'react'
import { useTrip } from '../state/store'
import type { DaySched, SchedStop } from '../lib/schedule'
import { getPlace, lodgingOptions } from '../lib/schedule'
import { CATEGORY_LABELS } from '../data/places'
import { fmtClock, fmtDate, fmtDur } from '../lib/time'
import { mi } from '../lib/geo'
import { SOURCE_LABEL, liveStatus, retryLive } from '../lib/routing'
import { usd } from '../lib/budget'
import { addStop, moveStop, removeStop, shiftStop } from '../lib/tripOps'
import { Badge, Button, Est, Icon, Warnings, cx } from './ui'
import { PlaceDetails, PlaceLibrary } from './PlaceLibrary'
import { Modal } from './Modal'
import type { Leg } from '../types'
import { gDirections } from '../lib/gmaps'

const CAT_COLOR: Record<string, string> = { hike: 'bg-moss', food: 'bg-[#a0632b]', roadstop: 'bg-[#5b6b75]', paid: 'bg-[#8c5aa8]' }

export function DayPanel({ d }: { d: DaySched }) {
  const { trip, update, setFocusStop, focusStop } = useTrip()
  const [adding, setAdding] = useState(false)
  const [dragUid, setDragUid] = useState<string | null>(null)
  const [overIdx, setOverIdx] = useState<number | null>(null)
  const lodgings = lodgingOptions(trip)
  const dayCost = d.costs.gas + d.costs.lodging + d.costs.food + d.costs.activities + d.costs.parking
  const di = d.index

  const onDrop = (e: DragEvent, idx: number) => {
    e.preventDefault()
    const uidDragged = dragUid ?? e.dataTransfer.getData('text/plain')
    if (uidDragged) update((t) => {
      const cur = t.days[di].stops.findIndex((s) => s.uid === uidDragged)
      moveStop(t, uidDragged, di, cur >= 0 && cur < idx ? idx - 1 : idx)
    })
    setDragUid(null); setOverIdx(null)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* header */}
      <div className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="eyebrow">Day {di + 1} · {fmtDate(d.date, { weekday: 'long', month: 'long', day: 'numeric' })}{!trip.datesConfirmed && ' · placeholder date'}</div>
            <label className="sr-only" htmlFor={`title-${d.day.id}`}>Day title</label>
            <input id={`title-${d.day.id}`} value={d.day.title} onChange={(e) => update((t) => { t.days[di].title = e.target.value })}
              className="mt-0.5 w-full border-transparent bg-transparent px-0 font-display text-2xl font-semibold leading-tight hover:border-line focus:border-line" />
          </div>
          <div className="text-right">
            <div className="eyebrow">Day spend</div>
            <div className="font-display text-2xl font-semibold tnum">{usd(dayCost)}<Est /></div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
          <Stat k="Driving" v={`${d.hasUnknownDrive ? '≥ ' : ''}${fmtDur(d.driveMin)}`} sub={`${d.driveMiles.toFixed(0)} mi`} />
          <Stat k="On foot" v={d.hikeMiles ? `${d.hikeMiles.toFixed(1)} mi` : '—'} sub="published trail figures" />
          <Stat k="Sunrise / sunset" v={`${fmtClock(d.sunrise)} / ${fmtClock(d.sunset)}`} sub={d.endPlace.area === 'Home' ? 'at start' : 'in the Smokies (ET)'} />
          <Stat k="Back at" v={`${d.endRough ? '~' : ''}${fmtClock(d.endArrive)}`} sub={d.endPlace.id === 'home' ? 'home' : 'overnight stop'} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label className="text-[13px] font-semibold text-muted" htmlFor={`dep-${d.day.id}`}>Depart {d.startPlace.id === 'home' ? 'home' : d.startPlace.name.replace(/ \(example\)/, '')} at</label>
            <input id={`dep-${d.day.id}`} type="time" value={d.day.departTime} onChange={(e) => update((t) => { t.days[di].departTime = e.target.value || '07:00' })} />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label className="text-[13px] font-semibold text-muted" htmlFor={`lodge-${d.day.id}`}>Overnight</label>
            <select id={`lodge-${d.day.id}`} value={d.day.lodgingId} onChange={(e) => update((t) => { t.days[di].lodgingId = e.target.value })}>
              <option value="home">Home ({trip.home.name})</option>
              {lodgings.map((l) => <option key={l.id} value={l.id}>{l.name} — ~{usd(l.lodging!.nightly)}/night</option>)}
            </select>
          </div>
        </div>
        <Warnings items={d.warnings} />
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <a className="rounded-md border border-line px-2.5 py-1 font-semibold text-haze hover:bg-sunk" target="_blank" rel="noreferrer"
            href={gDirections(d.startEp.ll, d.endEp.ll, d.stops.map((x) => x.ep.ll))}>Open Day {di + 1} in Google Maps ↗</a>
          {d.stops.length > 9 && <span className="text-[12px] text-muted">Google Maps takes the first 9 stops; use each stop's Directions link for the rest.</span>}
        </div>
        <DayTimeline d={d} />
      </div>

      {/* chronological list */}
      <ol className="flex flex-col">
        <TimeRow time={fmtClock(d.departLocal)} icon={d.startPlace.id === 'home' ? 'home' : 'bed'}>
          <div className="font-semibold">Leave {d.startPlace.id === 'home' ? `home (${trip.home.name})` : d.startPlace.name}</div>
        </TimeRow>
        {d.stops.map((s, i) => (
          <li key={s.stop.uid}
            onDragOver={(e) => { e.preventDefault(); setOverIdx(i) }}
            onDrop={(e) => onDrop(e, i)}
            className={cx(overIdx === i && dragUid && 'rounded-md outline outline-2 outline-haze/60')}>
            <LegRow leg={s.legIn} driveMin={s.driveMin} zoneNote={s.zoneNote} fromEp={i === 0 ? d.startEp : d.stops[i - 1].ep} toEp={s.ep} />
            <StopCard s={s} d={d} active={focusStop === s.stop.uid} onFocus={() => setFocusStop(s.stop.uid)}
              onDragStart={(e) => { setDragUid(s.stop.uid); e.dataTransfer.setData('text/plain', s.stop.uid); e.dataTransfer.effectAllowed = 'move' }}
              onDragEnd={() => { setDragUid(null); setOverIdx(null) }} />
          </li>
        ))}
        <li onDragOver={(e) => { e.preventDefault(); setOverIdx(d.stops.length) }} onDrop={(e) => onDrop(e, d.stops.length)}
          className={cx(overIdx === d.stops.length && dragUid && 'rounded-md outline outline-2 outline-haze/60')}>
          <LegRow leg={d.endLeg} driveMin={d.endDriveMin} zoneNote={d.endZoneNote} fromEp={d.stops.length ? d.stops[d.stops.length - 1].ep : d.startEp} toEp={d.endEp} />
          <TimeRow time={`${d.endRough ? '~' : ''}${fmtClock(d.endArrive)}`} icon={d.endPlace.id === 'home' ? 'home' : 'bed'}>
            <div className="font-semibold">{d.endPlace.id === 'home' ? 'Arrive home' : `Check in: ${d.endPlace.name}`}</div>
            {d.endPlace.lodging && <div className="text-[13px] text-muted">{d.endPlace.lodging.kind} · {usd(d.costs.lodging)} incl. tax<Est /> · {d.endPlace.lodging.booking}</div>}
          </TimeRow>
        </li>
      </ol>

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => setAdding(true)}>{Icon.plus()}Add activity to Day {di + 1}</Button>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[13px] font-semibold text-muted" htmlFor={`notes-${d.day.id}`}>Notes for this day</label>
        <textarea id={`notes-${d.day.id}`} rows={2} value={d.day.notes} onChange={(e) => update((t) => { t.days[di].notes = e.target.value })} placeholder="Reminders, reservations, who drives…" />
      </div>

      <Unscheduled dayIndex={di} />

      {adding && (
        <Modal title={`Add to Day ${di + 1}`} onClose={() => setAdding(false)}>
          <PlaceLibrary compact addLabel="Add" onAdd={(id) => { let u = ''; update((t) => { u = addStop(t, di, id) }); setAdding(false); setTimeout(() => setFocusStop(u), 0) }} />
        </Modal>
      )}
    </div>
  )
}

function Stat({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <div className="min-w-0 rounded-md bg-sunk px-3 py-2">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{k}</div>
      <div className="font-display text-lg font-semibold leading-tight tnum">{v}</div>
      {sub && <div className="truncate text-[11px] text-muted">{sub}</div>}
    </div>
  )
}

function TimeRow({ time, icon, children }: { time: string; icon: 'home' | 'bed'; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-line bg-surface px-3 py-2">
      <div className="w-[72px] shrink-0 pt-0.5 text-right font-mono text-[13px] font-semibold tnum">{time}</div>
      <div className="grid h-7 w-7 shrink-0 place-items-center rounded bg-ink text-surface">{icon === 'bed' ? Icon.bed() : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11 12 4l9 7M5 10v10h14V10" /></svg>}</div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

function LegRow({ leg, driveMin, zoneNote, fromEp, toEp }: { leg: Leg; driveMin: number | null; zoneNote?: string; fromEp: Parameters<typeof liveStatus>[0]; toEp: Parameters<typeof liveStatus>[1] }) {
  if (leg.source === 'same') return <div className="ml-[84px] border-l-2 border-dotted border-line py-1 pl-4 text-[12px] text-muted">Same spot — no driving</div>
  const st = leg.source === 'straight' ? liveStatus(fromEp, toEp) : 'idle'
  return (
    <div className="ml-[84px] flex flex-wrap items-center gap-x-2 gap-y-0.5 border-l-2 border-haze/50 py-1.5 pl-4 text-[13px] text-muted">
      <span className="text-haze">{Icon.car()}</span>
      {leg.source === 'straight'
        ? <span className="text-warn">~{mi(leg.distM).toFixed(1)} mi straight-line · drive time unknown</span>
        : <span className="tnum">{mi(leg.distM).toFixed(1)} mi · {fmtDur(driveMin)}</span>}
      <span className="text-[11px]">({SOURCE_LABEL[leg.source]})</span>
      {leg.source === 'straight' && st === 'loading' && <span className="text-[11px]">Looking up a road route…</span>}
      {leg.source === 'straight' && st === 'failed' && <button className="text-[11px] text-haze underline" onClick={() => retryLive(fromEp, toEp)}>Routing service unreachable — retry</button>}
      {zoneNote && <Badge tone="ember">{zoneNote}</Badge>}
    </div>
  )
}

function StopCard({ s, d, active, onFocus, onDragStart, onDragEnd }: { s: SchedStop; d: DaySched; active: boolean; onFocus: () => void; onDragStart: (e: DragEvent) => void; onDragEnd: () => void }) {
  const { trip, update } = useTrip()
  const [open, setOpen] = useState(false)
  const p = s.place
  const bad = s.warnings.filter((w) => w.level !== 'info')
  const dot = CAT_COLOR[p.category] ?? 'bg-haze'
  const di = d.index
  return (
    <div className={cx('rounded-md border bg-surface transition-colors', active ? 'border-ember/70 shadow-[0_0_0_1px_rgb(var(--ember)/0.4)]' : 'border-line')}>
      <div className="flex items-start gap-3 px-3 py-2">
        <div className="w-[72px] shrink-0 pt-0.5 text-right font-mono text-[13px] tnum">
          <div className="font-semibold">{s.rough ? '~' : ''}{fmtClock(s.arrive)}</div>
          <div className="text-[11px] text-muted">to {fmtClock(s.depart)}</div>
        </div>
        <button draggable onDragStart={onDragStart} onDragEnd={onDragEnd} onClick={onFocus}
          className={cx('sign grid h-7 w-7 shrink-0 cursor-grab place-items-center rounded-full text-[13px] text-white active:cursor-grabbing', dot)}
          title="Drag to reorder · click to show on map" aria-label={`Stop ${s.index + 1}: show on map`}>{s.index + 1}</button>
        <div className="min-w-0 flex-1">
          <button className="text-left font-semibold leading-snug hover:text-haze" onClick={() => { setOpen(!open); onFocus() }} aria-expanded={open}>{p.name}</button>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge>{CATEGORY_LABELS[p.category]}</Badge>
            <Badge>{fmtDur(s.stop.durationMin)}</Badge>
            <Badge tone={s.stop.cost ? 'warn' : 'ok'}>{s.stop.cost ? `${usd(s.stop.cost * trip.settings.travelers)}` : 'Free'}{s.stop.cost ? <Est /> : null}</Badge>
            {p.hike && <Badge tone="moss">{p.hike.miRT} mi · {p.hike.difficulty}</Badge>}
            {p.hiddenGem && <Badge tone="haze">Hidden gem</Badge>}
            {p.inPark && <Badge title="Great Smoky Mountains parking tag required">Park tag</Badge>}
            {bad.map((w, i) => <Badge key={i} tone={w.level === 'bad' ? 'bad' : 'warn'}>{w.level === 'bad' ? 'Closed/blocked?' : 'Check timing'}</Badge>)}
          </div>
          {s.stop.note && !open && <p className="mt-1 text-[13px] text-muted">{s.stop.note}</p>}
        </div>
        <div className="flex shrink-0 flex-col gap-0.5">
          <Button size="sm" variant="quiet" aria-label="Move up" title="Move earlier" disabled={s.index === 0} onClick={() => update((t) => shiftStop(t, s.stop.uid, -1))}>{Icon.up()}</Button>
          <Button size="sm" variant="quiet" aria-label="Move down" title="Move later" disabled={s.index === d.stops.length - 1} onClick={() => update((t) => shiftStop(t, s.stop.uid, 1))}>{Icon.down()}</Button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line">
          <div className="px-3 pt-3"><Warnings items={s.warnings} compact /></div>
          <PlaceDetails p={p} />
          {s.trail && <p className="px-3 pb-2 text-[12px] text-muted">Map line: real OpenStreetMap trail from the trailhead{p.hike?.loop ? '' : ', trimmed to the published one-way distance'}.</p>}
          <div className="flex flex-wrap gap-2 px-3 pb-3 text-[13px]">
            <a className="rounded-md border border-line px-2.5 py-1 font-semibold text-haze hover:bg-sunk" target="_blank" rel="noreferrer" href={gDirections(null, s.ep.ll)}>Directions ↗</a>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-line px-3 py-3 sm:grid-cols-4">
            <div className="flex min-w-0 flex-col gap-1">
              <label className="text-[12px] font-semibold text-muted" htmlFor={`dur-${s.stop.uid}`}>Time here (min)</label>
              <input id={`dur-${s.stop.uid}`} type="number" min={0} step={5} value={s.stop.durationMin} onChange={(e) => update((t) => { const st = t.days[di].stops.find((x) => x.uid === s.stop.uid); if (st) st.durationMin = Math.max(0, Number(e.target.value) || 0) })} />
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <label className="text-[12px] font-semibold text-muted" htmlFor={`cost-${s.stop.uid}`}>Cost / person ($)</label>
              <input id={`cost-${s.stop.uid}`} type="number" min={0} step={1} value={s.stop.cost} onChange={(e) => update((t) => { const st = t.days[di].stops.find((x) => x.uid === s.stop.uid); if (st) st.cost = Math.max(0, Number(e.target.value) || 0) })} />
            </div>
            <div className="col-span-2 flex min-w-0 flex-col gap-1">
              <label className="text-[12px] font-semibold text-muted" htmlFor={`move-${s.stop.uid}`}>Reschedule to</label>
              <select id={`move-${s.stop.uid}`} value={di} onChange={(e) => { const v = e.target.value; update((t) => moveStop(t, s.stop.uid, v === 'u' ? 'unscheduled' : Number(v))) }}>
                {trip.days.map((dd, j) => <option key={dd.id} value={j}>Day {j + 1}: {dd.title}</option>)}
                <option value="u">Unscheduled ideas</option>
              </select>
            </div>
            <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:col-span-3">
              <label className="text-[12px] font-semibold text-muted" htmlFor={`note-${s.stop.uid}`}>Note</label>
              <input id={`note-${s.stop.uid}`} value={s.stop.note ?? ''} onChange={(e) => update((t) => { const st = t.days[di].stops.find((x) => x.uid === s.stop.uid); if (st) st.note = e.target.value })} placeholder="e.g. arrive before 8 am" />
            </div>
            <div className="col-span-2 flex items-end justify-end sm:col-span-1">
              <Button size="sm" variant="danger" onClick={() => update((t) => removeStop(t, s.stop.uid))}>{Icon.trash()}Remove</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Unscheduled({ dayIndex }: { dayIndex: number }) {
  const { trip, update } = useTrip()
  if (!trip.unscheduled.length) return null
  return (
    <div className="rounded-lg border border-dashed border-line p-3">
      <div className="eyebrow mb-2">Unscheduled ideas</div>
      <ul className="flex flex-col gap-1.5">
        {trip.unscheduled.map((s) => {
          const p = getPlace(s.placeId, trip)
          return (
            <li key={s.uid} className="flex flex-wrap items-center gap-2 text-[14px]">
              <span className="min-w-0 flex-1 font-semibold">{p.name}</span>
              <Badge>{fmtDur(s.durationMin)}</Badge>
              <Button size="sm" onClick={() => update((t) => moveStop(t, s.uid, dayIndex))}>{Icon.plus()}Day {dayIndex + 1}</Button>
              <Button size="sm" variant="danger" aria-label={`Delete ${p.name}`} onClick={() => update((t) => removeStop(t, s.uid))}>{Icon.trash()}</Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Horizontal chronological bar for the day: drive blocks, stops, sunset marker. */
export function DayTimeline({ d }: { d: DaySched }) {
  const { setFocusStop } = useTrip()
  const start = d.departLocal
  const end = Math.max(d.endArrive, start + 60)
  const span = end - start
  const x = (t: number) => ((t - start) / span) * 100
  const blocks: { l: number; w: number; cls: string; title: string; uid?: string }[] = []
  let prevEnd = start
  d.stops.forEach((s) => {
    if (s.arrive > prevEnd) blocks.push({ l: x(prevEnd), w: x(s.arrive) - x(prevEnd), cls: 'bg-haze/35', title: `Drive ${fmtDur(s.arrive - prevEnd)}` })
    blocks.push({ l: x(s.arrive), w: Math.max(0.6, x(s.depart) - x(s.arrive)), cls: CAT_COLOR[s.place.category] ?? 'bg-haze', title: `${s.place.name} · ${fmtClock(s.arrive)}–${fmtClock(s.depart)}`, uid: s.stop.uid })
    prevEnd = s.depart
  })
  if (d.endArrive > prevEnd) blocks.push({ l: x(prevEnd), w: x(d.endArrive) - x(prevEnd), cls: 'bg-haze/35', title: `Drive ${fmtDur(d.endArrive - prevEnd)}` })
  const hours: number[] = []
  for (let h = Math.ceil(start / 60) * 60; h <= end; h += 120) hours.push(h)
  const sunsetIn = d.sunset > start && d.sunset < end
  return (
    <div className="pt-1">
      <div className="relative h-7 overflow-hidden rounded bg-sunk">
        {blocks.map((b, i) => (
          <button key={i} title={b.title} onClick={() => b.uid && setFocusStop(b.uid)} aria-label={b.title}
            className={cx('absolute top-1 bottom-1 rounded-sm', b.cls, !b.uid && 'pointer-events-none')} style={{ left: b.l + '%', width: b.w + '%' }} />
        ))}
        {sunsetIn && <div className="absolute inset-y-0 w-0.5 bg-ember" style={{ left: x(d.sunset) + '%' }} title={`Sunset ${fmtClock(d.sunset)}`} />}
      </div>
      <div className="relative mt-1 h-4 text-[11px] text-muted tnum">
        {hours.map((h) => <span key={h} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: x(h) + '%' }}>{fmtClock(h).replace(':00', '')}</span>)}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
        <span className="flex items-center gap-1"><i className="inline-block h-2 w-3 rounded-sm bg-haze/35" />Driving</span>
        <span className="flex items-center gap-1"><i className="inline-block h-2 w-3 rounded-sm bg-moss" />Hike</span>
        <span className="flex items-center gap-1"><i className="inline-block h-2 w-3 rounded-sm bg-haze" />Sightseeing</span>
        <span className="flex items-center gap-1"><i className="inline-block h-2 w-3 rounded-sm bg-[#a0632b]" />Food</span>
        {sunsetIn && <span className="flex items-center gap-1"><i className="inline-block h-2 w-0.5 bg-ember" />Sunset</span>}
      </div>
    </div>
  )
}
