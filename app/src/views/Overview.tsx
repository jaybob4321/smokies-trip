import { useEffect, useState } from 'react'
import { useTrip } from '../state/store'
import { MapPanel, DAY_COLORS } from '../components/MapPanel'
import { Badge, Button, Est, Meter, Section, Warnings } from '../components/ui'
import { usd } from '../lib/budget'
import { addDays, fmtClock, fmtDate, fmtDur, monthOf } from '../lib/time'
import { CLIMATE, SEASON_NOTES } from '../data/climate'
import { forecastFor, codeLabel, type ForecastResult } from '../lib/weather'

export function Overview({ go }: { go: (view: string) => void }) {
  const { trip, scheds, budget, setSelectedDay } = useTrip()
  const end = addDays(trip.startDate, trip.days.length - 1)
  const driveMin = scheds.reduce((a, d) => a + d.driveMin, 0)
  const hikeMi = scheds.reduce((a, d) => a + d.hikeMiles, 0)
  const stops = scheds.reduce((a, d) => a + d.stops.length, 0)
  const freeStops = scheds.reduce((a, d) => a + d.stops.filter((s) => s.stop.cost === 0 && !s.place.meal).length, 0)
  const issues = scheds.flatMap((d) => [...d.warnings.filter((w) => w.level !== 'info').map((w) => ({ ...w, text: `Day ${d.index + 1}: ${w.text}` })),
    ...d.stops.flatMap((s) => s.warnings.filter((w) => w.level === 'bad').map((w) => ({ ...w, text: `Day ${d.index + 1}, ${s.place.name}: ${w.text}` })))])

  useEffect(() => { setSelectedDay('all') }, [setSelectedDay])

  return (
    <div className="flex flex-col gap-5">
      {/* hero */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="eyebrow">Trip 2 of 3 · NYC → <span className="text-ink">Mountain Trip</span> → Japan</div>
          <h1 className="font-display text-4xl font-bold leading-none sm:text-5xl">{trip.name}</h1>
          <p className="mt-2 text-lg text-muted">{trip.destination} · {fmtDate(trip.startDate, { month: 'short', day: 'numeric' })} – {fmtDate(end, { month: 'short', day: 'numeric', year: 'numeric' })} · {trip.days.length} days, {trip.days.length - 1} nights</p>
          {!trip.datesConfirmed && (
            <p className="mt-2 inline-flex flex-wrap items-center gap-2 rounded bg-warn/10 px-2 py-1 text-[13px] text-warn">
              Placeholder dates. Seasonal closures, prices and sunsets update when you set real ones.
              <button className="font-semibold underline" onClick={() => go('controls')}>Set dates</button>
            </p>
          )}
        </div>
        <div className="w-full max-w-sm rounded-lg border border-line bg-surface p-4">
          <div className="flex items-baseline justify-between">
            <span className="eyebrow">Planned spend<Est /></span>
            <span className="text-[13px] text-muted tnum">of {usd(trip.settings.budget)}</span>
          </div>
          <div className={`font-display text-4xl font-bold tnum ${budget.over ? 'text-bad' : ''}`}>{usd(budget.planned)}</div>
          <Meter value={budget.planned} max={trip.settings.budget} over={budget.over} />
          <div className={`mt-1 text-[13px] font-semibold tnum ${budget.over ? 'text-bad' : 'text-ok'}`}>{budget.over ? `${usd(-budget.remaining)} over budget` : `${usd(budget.remaining)} left`} (incl. {usd(trip.settings.emergencyReserve)} reserve)</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile k="Behind the wheel" v={fmtDur(driveMin)} sub={`${Math.round(budget.totalMiles).toLocaleString()} mi · ~${budget.gallons.toFixed(0)} gal`} />
        <Tile k="On foot" v={`${hikeMi.toFixed(1)} mi`} sub="trail distances (published)" />
        <Tile k="Stops planned" v={String(stops)} sub={`${freeStops} free sights`} />
        <Tile k="Park parking tag" v={usd(budget.tag.amount)} sub={budget.tag.label} />
      </div>

      {budget.over && <Warnings items={[{ level: 'bad', text: `The plan is ${usd(-budget.remaining)} over your ${usd(trip.settings.budget)} budget. See Budget for ways to trim.` }]} />}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <MapPanel height={460} />
        <div className="flex min-w-0 flex-col gap-3">
          {scheds.map((d) => (
            <button key={d.day.id} onClick={() => { setSelectedDay(d.index); go('plan') }}
              className="group flex items-stretch gap-3 rounded-lg border border-line bg-surface p-3 text-left hover:border-haze">
              <span className="sign grid w-11 shrink-0 place-items-center rounded-md text-xl text-white" style={{ background: DAY_COLORS[d.index % DAY_COLORS.length] }}>{d.index + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] text-muted">{fmtDate(d.date)} · leave {fmtClock(d.departLocal)}</span>
                <span className="block font-semibold leading-snug group-hover:text-haze">{d.day.title}</span>
                <span className="block truncate text-[13px] text-muted">{d.stops.length} stops · {fmtDur(d.driveMin)} driving · {d.endPlace.id === 'home' ? 'home' : d.endPlace.name.replace(/ \(example\)/, '')}</span>
              </span>
              <span className="flex flex-col items-end justify-between">
                <span className="font-semibold tnum">{usd(d.costs.gas + d.costs.lodging + d.costs.food + d.costs.activities + d.costs.parking)}</span>
                {d.warnings.some((w) => w.level === 'bad') || d.stops.some((s) => s.warnings.some((w) => w.level === 'bad'))
                  ? <Badge tone="bad">Check</Badge> : d.warnings.some((w) => w.level === 'warn') ? <Badge tone="warn">Long day</Badge> : <Badge tone="ok">OK</Badge>}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Weather />
        <Section eyebrow="Things to sort out" title={issues.length ? `${issues.length} item${issues.length > 1 ? 's' : ''} need attention` : 'No blocking issues'}>
          {issues.length ? <Warnings items={issues.slice(0, 8)} /> : <p className="text-muted">No closures or timing problems found for these dates. Still check NPS road status the week you leave.</p>}
          <p className="mt-3 text-[13px] text-muted">{SEASON_NOTES[monthOf(trip.startDate)]}</p>
        </Section>
      </div>

      <Section eyebrow="Honesty notes" title="What's real data and what's an estimate">
        <ul className="grid gap-2 text-[14px] sm:grid-cols-2">
          <li><b>Road routes, distances and drive times:</b> computed by OSRM from OpenStreetMap road data (bundled Nov 2026). OSRM drives at about 80% of posted speed limits, so long interstate legs often run faster in practice; tune with "Drive-time adjustment" in Budget.</li>
          <li><b>Trail lines:</b> real OpenStreetMap trails. <b>Trail distances</b> are published NPS / trail-guide figures.</li>
          <li><b>Prices</b> (gas, lodging, meals, tickets): planning estimates, marked <Est />. Nothing has been booked or verified.</li>
          <li><b>Overnights:</b> you sleep in your car on reserved NPS campsites (about $30/night, estimate). Motel entries remain only for comparison and are examples, not specific businesses.</li>
          <li><b>Closures:</b> based on the park's usual seasonal pattern. Confirm on nps.gov/grsm before you go.</li>
          <li><b>Weather:</b> live forecast only within 16 days of the trip; otherwise NPS climate averages.</li>
        </ul>
      </Section>
    </div>
  )
}

function Tile({ k, v, sub }: { k: string; v: string; sub: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-surface px-4 py-3">
      <div className="eyebrow">{k}</div>
      <div className="font-display text-2xl font-semibold tnum">{v}</div>
      <div className="truncate text-[12px] text-muted">{sub}</div>
    </div>
  )
}

function Weather() {
  const { trip } = useTrip()
  const [fc, setFc] = useState<ForecastResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [nonce, setNonce] = useState(0)
  useEffect(() => {
    let live = true
    setLoading(true)
    forecastFor(trip.startDate, trip.days.length).then((r) => { if (live) { setFc(r); setLoading(false) } })
    return () => { live = false }
  }, [trip.startDate, trip.days.length, nonce])
  const m = monthOf(trip.startDate)
  const c = CLIMATE[m - 1]
  return (
    <Section eyebrow="Weather" title={fc?.status === 'ok' ? 'Forecast for your dates' : `Typical ${c.month} weather`}>
      {loading && <div className="animate-pulse text-muted">Checking the forecast…</div>}
      {!loading && fc?.status === 'ok' && (
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] tnum">
            <thead><tr className="text-left text-muted"><th className="py-1 pr-2 font-semibold">Day</th><th className="pr-2 font-semibold">Gatlinburg</th><th className="pr-2 font-semibold">Newfound Gap</th><th className="font-semibold">Rain</th></tr></thead>
            <tbody>
              {fc.town.map((t, i) => (
                <tr key={t.date} className="border-t border-line">
                  <td className="py-1 pr-2">{fmtDate(t.date)}</td>
                  <td className="pr-2">{Math.round(t.hi)}° / {Math.round(t.lo)}° · {codeLabel(t.code)}</td>
                  <td className="pr-2">{fc.crest[i] ? `${Math.round(fc.crest[i].hi)}° / ${Math.round(fc.crest[i].lo)}°` : '—'}</td>
                  <td>{t.pop ?? '—'}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12px] text-muted">{fc.saved ? 'Saved forecast — unable to refresh; may be out of date. ' : ''}Open-Meteo forecast, fetched {new Date(fc.fetchedAt!).toLocaleString()}.</p>
        </div>
      )}
      {!loading && fc?.status !== 'ok' && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md bg-sunk p-3">
              <div className="text-[12px] font-semibold text-muted">Gatlinburg · 1,460 ft</div>
              <div className="font-display text-2xl font-semibold tnum">{c.high[0]}° / {c.low[0]}°F</div>
              <div className="text-[12px] text-muted">~{c.precip[0]} in rain in {c.month}</div>
            </div>
            <div className="rounded-md bg-sunk p-3">
              <div className="text-[12px] font-semibold text-muted">Mt. LeConte · 6,590 ft</div>
              <div className="font-display text-2xl font-semibold tnum">{c.high[1]}° / {c.low[1]}°F</div>
              <div className="text-[12px] text-muted">~{c.precip[1]} in rain in {c.month}</div>
            </div>
          </div>
          <p className="text-[13px] text-muted">
            {fc?.status === 'error'
              ? <>The forecast service could not be reached ({fc.message}). Showing NPS monthly averages. <Button size="sm" variant="quiet" onClick={() => setNonce((n) => n + 1)}>Try again</Button></>
              : 'A live forecast appears here once the trip is within 16 days. Values are NPS monthly averages (approximate). Pack layers: the crest runs 10–20°F colder than town.'}
          </p>
        </div>
      )}
    </Section>
  )
}
