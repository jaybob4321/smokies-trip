import { useMemo } from 'react'
import { useTrip } from '../state/store'
import { budgetFor, usd } from '../lib/budget'
import { Badge, Button, Est, Section } from '../components/ui'
import { fmtDate, fmtDur } from '../lib/time'
import { getPlace, lodgingOptions, nightlyCost } from '../lib/schedule'

interface Scenario { id: string; name: string; why: string; nights: string[] }

function buildScenarios(nNights: number, current: string[]): Scenario[] {
  const all = (id: string) => Array(nNights).fill(id)
  const split = (a: string, b: string, lastN = 1) => Array.from({ length: nNights }, (_, i) => (i >= nNights - lastN ? b : a))
  const camp = Array.from({ length: nNights }, (_, i) => (i === nNights - 1 ? 'camp-smokemont' : i < Math.ceil((nNights - 1) / 2) ? 'camp-cades' : 'camp-elkmont'))
  return [
    { id: 'current', name: 'Your current plan', why: 'What the itinerary uses now.', nights: current },
    { id: 'camp', name: 'Car camp: Cades Cove → Elkmont → Smokemont', why: 'Sleep in the car near each day\'s sights: sunrise on the Cades Cove Loop, central Elkmont for Newfound Gap, NC side for the last night.', nights: camp },
    { id: 'camp-dc', name: 'Car camp, last night at Deep Creek', why: 'Wake up at the Deep Creek waterfalls before the drive home. Seasonal (spring–fall).', nights: Array.from({ length: nNights }, (_, i) => (i === nNights - 1 ? 'camp-deepcreek' : camp[i])) },
    { id: 'camp-elk', name: 'Car camp: Elkmont every night', why: 'Never move camp. Central, but Cades Cove sunrise means a 40-min pre-dawn drive and NC days mean backtracking.', nights: all('camp-elkmont') },
    { id: 'camp-cades', name: 'Car camp: Cades Cove every night', why: 'Open year-round. Far west corner of the park, so every other area is a longer drive.', nights: all('camp-cades') },
    { id: 'one-pf', name: 'For comparison: Pigeon Forge motel', why: 'Real bed and shower, about $60–80/night more than camping.', nights: all('lodge-pf') },
    { id: 'pf-bry', name: 'For comparison: motels, Pigeon Forge → Bryson City', why: 'The motel version of moving to the NC side for the last night.', nights: split('lodge-pf', 'lodge-bry') },
  ]
}


export function LodgingView() {
  const { trip, update, budget, scheds } = useTrip()
  const nNights = trip.days.length - 1
  const current = trip.days.slice(0, nNights).map((d) => d.lodgingId)
  const rows = useMemo(() => {
    const sc = buildScenarios(nNights, current)
    return sc.map((s) => {
      const override = [...s.nights, 'home']
      const { budget: b, scheds: ss } = budgetFor(trip, override)
      const lodging = b.lines.find((l) => l.key === 'lodging')!.amount
      const gas = b.lines.find((l) => l.key === 'gas')!.amount
      const drive = ss.reduce((a, d) => a + d.driveMin, 0)
      const closed = ss.filter((d) => d.endPlace.lodging?.openMonths && d.warnings.some((w) => w.level === 'bad' && w.text.includes(d.endPlace.name))).length
      return { s, lodging, gas, drive, total: b.planned, miles: b.totalMiles, closed, moves: new Set(s.nights).size - 1 }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip])
  const base = rows[0]
  const cheapest = rows.reduce((a, r) => (r.total < a.total ? r : a), rows[0])
  const leastDrive = rows.reduce((a, r) => (r.drive < a.drive ? r : a), rows[0])
  const lodgings = lodgingOptions(trip)

  return (
    <div className="flex flex-col gap-5">
      <Section eyebrow="Car camping: one base vs. moving" title="Compare where to camp"
        actions={<span className="text-[13px] text-muted">Every option re-routes the whole trip with real drive distances.</span>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[14px] tnum">
            <thead>
              <tr className="text-left text-[12px] uppercase tracking-wide text-muted">
                <th className="py-1.5 pr-3 font-semibold">Strategy</th>
                <th className="pr-3 text-right font-semibold">Lodging<Est /></th>
                <th className="pr-3 text-right font-semibold">Gas<Est /></th>
                <th className="pr-3 text-right font-semibold">Driving</th>
                <th className="pr-3 text-right font-semibold">Trip total</th>
                <th className="pr-3 text-right font-semibold">vs. now</th>
                <th className="font-semibold" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const delta = r.total - base.total
                const isCurrent = r.s.id !== 'current' && r.s.nights.join() === current.join()
                return (
                  <tr key={r.s.id} className={`border-t border-line align-top ${r.s.id === 'current' ? 'bg-sunk/60' : ''}`}>
                    <td className="py-2 pr-3">
                      <div className="font-semibold">{r.s.name}</div>
                      <div className="max-w-[360px] text-[12px] text-muted">{r.s.why}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {r === cheapest && <Badge tone="ok">Lowest cost</Badge>}
                        {r === leastDrive && <Badge tone="haze">Least driving</Badge>}
                        {r.moves > 0 && <Badge>{r.moves} move{r.moves > 1 ? 's' : ''}</Badge>}
                        {r.closed > 0 && <Badge tone="bad">Closed on these dates</Badge>}
                        {r.total > trip.settings.budget && <Badge tone="bad">Over budget</Badge>}
                      </div>
                    </td>
                    <td className="pr-3 pt-2 text-right">{usd(r.lodging)}</td>
                    <td className="pr-3 pt-2 text-right">{usd(r.gas)}</td>
                    <td className="pr-3 pt-2 text-right">{fmtDur(r.drive)}<div className="text-[11px] text-muted">{Math.round(r.miles)} mi</div></td>
                    <td className="pr-3 pt-2 text-right font-semibold">{usd(r.total)}</td>
                    <td className={`pr-3 pt-2 text-right ${delta < -0.5 ? 'text-ok' : delta > 0.5 ? 'text-bad' : 'text-muted'}`}>{r.s.id === 'current' ? '—' : `${delta > 0 ? '+' : ''}${usd(delta)}`}</td>
                    <td className="pt-1.5 text-right">
                      {r.s.id !== 'current' && (isCurrent ? <Badge tone="ok">In use</Badge> :
                        <Button size="sm" onClick={() => update((t) => { r.s.nights.forEach((id, i) => { t.days[i].lodgingId = id }) })}>Use this</Button>)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[13px] text-muted">"Trip total" is the full planned budget (gas, lodging, food, parking, reserve). Drive time includes your itinerary's stops in their current order. Room rates are estimates for example properties; replace them with real quotes.</p>
      </Section>

      <Section eyebrow="Night by night" title="Where you sleep">
        <ul className="flex flex-col divide-y divide-line">
          {scheds.slice(0, nNights).map((d) => (
            <li key={d.day.id} className="flex flex-wrap items-center gap-3 py-2">
              <div className="w-28 shrink-0"><div className="font-semibold">Night {d.index + 1}</div><div className="text-[12px] text-muted">{fmtDate(d.date)}</div></div>
              <label className="sr-only" htmlFor={`ln-${d.day.id}`}>Lodging for night {d.index + 1}</label>
              <select id={`ln-${d.day.id}`} className="min-w-0 flex-1" value={d.day.lodgingId} onChange={(e) => update((t) => { t.days[d.index].lodgingId = e.target.value })}>
                {lodgings.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
              <div className="w-24 text-right font-semibold tnum">{usd(d.costs.lodging)}<Est /></div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[13px] text-muted">Total lodging: {usd(budget.lines.find((l) => l.key === 'lodging')!.amount)} incl. {trip.settings.lodgingTaxPct}% tax on rooms.</p>
      </Section>

      <Section eyebrow="Rates" title="Lodging options and assumed prices">
        <div className="mb-3 text-[13px] text-muted">Edit a nightly rate after you get a real quote; the budget and comparison update immediately.</div>
        <ul className="grid gap-2 md:grid-cols-2">
          {lodgings.map((l) => (
            <li key={l.id} className="flex flex-col gap-1 rounded-md border border-line p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><div className="font-semibold leading-snug">{l.name}</div><div className="text-[12px] text-muted">{l.lodging!.kind} · {l.area} · {l.lodging!.booking}</div></div>
                <RateInput id={l.id} />
              </div>
              <p className="text-[13px]">{l.summary}</p>
              {l.lodging!.openMonths && <Badge tone="warn">Seasonal: open {monthsRange(l.lodging!.openMonths)}</Badge>}
              <div className="text-[12px] text-muted">First night on your dates: {usd(nightlyCost(l, trip.startDate, trip))} incl. tax/season</div>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

function RateInput({ id }: { id: string }) {
  const { trip, update } = useTrip()
  const val = getPlace(id, trip).lodging?.nightly ?? 0
  const edited = trip.rates?.[id] !== undefined
  return (
    <div className="flex shrink-0 items-center gap-1">
      <label className="text-[12px] text-muted" htmlFor={`rate-${id}`}>$/night{edited ? ' (yours)' : ''}</label>
      <input id={`rate-${id}`} type="number" min={0} className="w-20" value={val}
        onChange={(e) => { const v = Math.max(0, Number(e.target.value) || 0); update((t) => { t.rates = { ...(t.rates ?? {}), [id]: v } }) }} />
    </div>
  )
}

const MN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function monthsRange(ms: number[]) { return `${MN[ms[0]]}–${MN[ms[ms.length - 1]]}` }
