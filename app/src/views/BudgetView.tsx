import { useTrip } from '../state/store'
import { Badge, Button, Est, Field, Icon, Meter, Section, Warnings } from '../components/ui'
import { usd } from '../lib/budget'
import { fmtDate } from '../lib/time'
import { uid } from '../data/sampleTrip'
import type { Settings } from '../types'
import type { Warning } from '../lib/schedule'

const LINE_COLORS: Record<string, string> = { gas: '#c4622d', lodging: '#3f6fa8', food: '#a0632b', activities: '#8c5aa8', parking: '#2f8f9d', gear: '#5b6b75', other: '#6a7f2c', reserve: '#7d8a84' }

export function BudgetView() {
  const { trip, budget, scheds, update } = useTrip()
  const s = trip.settings
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => update((t) => { t.settings[k] = v })
  const num = (v: string, min = 0) => Math.max(min, Number(v) || 0)

  const tips: Warning[] = []
  const lodging = budget.lines.find((l) => l.key === 'lodging')!.amount
  const paid = budget.lines.find((l) => l.key === 'activities')!.amount
  if (budget.over) tips.push({ level: 'bad', text: `Over budget by ${usd(-budget.remaining)}.` })
  if (lodging > 0.45 * s.budget) tips.push({ level: 'info', text: 'Lodging is the biggest lever. Compare options on the Lodging tab: Pigeon Forge motels and park campgrounds ($30/night) are the cheapest.' })
  if (paid > 0) tips.push({ level: 'info', text: `${usd(paid)} goes to paid attractions. The park's best sights are free; drop one paid stop to save.` })
  if (budget.lines.find((l) => l.key === 'food')!.amount > 35 * trip.days.length * s.travelers) tips.push({ level: 'info', text: 'Food runs above $35/day. Swap a restaurant meal for a picnic from the grocery run.' })
  if (s.parkingTag !== 'have' && budget.parkDays >= 3) tips.push({ level: 'info', text: 'The weekly parking tag ($15) beats daily tags ($5 each) for 3+ park days.' })

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-3">
        <Big k="Total budget" v={usd(s.budget)} />
        <Big k="Planned expenses" v={usd(budget.planned)} est />
        <Big k={budget.over ? 'Over budget' : 'Remaining'} v={usd(Math.abs(budget.remaining))} tone={budget.over ? 'bad' : 'ok'} />
      </div>
      <Meter value={budget.planned} max={s.budget} over={budget.over} />
      <Warnings items={tips} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Section eyebrow="Itemized" title="Where the money goes">
          {/* stacked bar */}
          <div className="mb-4 flex h-4 w-full overflow-hidden rounded-full bg-sunk">
            {budget.lines.filter((l) => l.amount > 0).map((l) => (
              <div key={l.key} title={`${l.label}: ${usd(l.amount)}`} style={{ width: `${(l.amount / Math.max(budget.planned, s.budget)) * 100}%`, background: LINE_COLORS[l.key] }} />
            ))}
          </div>
          <ul className="flex flex-col divide-y divide-line">
            {budget.lines.map((l) => (
              <li key={l.key} className="py-2">
                <details>
                  <summary className="flex cursor-pointer list-none items-center gap-3">
                    <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: LINE_COLORS[l.key] }} />
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold">{l.label}</span>
                      <span className="block text-[12px] text-muted">{l.note}</span>
                    </span>
                    <span className="font-display text-lg font-semibold tnum">{usd(l.amount)}</span>
                  </summary>
                  {l.items.length > 0 && (
                    <ul className="mt-2 flex flex-col gap-0.5 pl-6 text-[13px]">
                      {l.items.map((it, i) => <li key={i} className="flex justify-between gap-3"><span className="min-w-0 truncate text-muted">{it.label}</span><span className="tnum">{usd(it.amount, 2)}</span></li>)}
                    </ul>
                  )}
                </details>
              </li>
            ))}
            <li className="flex items-center justify-between py-2 font-semibold"><span>Total planned</span><span className="font-display text-xl tnum">{usd(budget.planned)}</span></li>
          </ul>
        </Section>

        <Section eyebrow="Assumptions" title="Spending controls">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Total budget ($)" htmlFor="b-budget"><input id="b-budget" type="number" min={0} step={10} value={s.budget} onChange={(e) => set('budget', num(e.target.value))} /></Field>
            <Field label="Travelers" htmlFor="b-trav" hint="Meals & tickets scale"><input id="b-trav" type="number" min={1} max={8} value={s.travelers} onChange={(e) => set('travelers', num(e.target.value, 1))} /></Field>
            <Field label="Gas price ($/gal)" htmlFor="b-gas" hint="Estimate — check GasBuddy"><input id="b-gas" type="number" min={0} step={0.05} value={s.gasPrice} onChange={(e) => set('gasPrice', num(e.target.value))} /></Field>
            <Field label="Drive-time adjustment (%)" htmlFor="b-adj" hint="Applied to routed times"><input id="b-adj" type="number" min={-30} max={50} step={5} value={s.driveAdjustPct} onChange={(e) => set('driveAdjustPct', Math.max(-30, Math.min(50, Number(e.target.value) || 0)))} /></Field>
            <Field label="MPG highway" htmlFor="b-mpgh" hint="2019 Rogue Sport FWD: EPA 32"><input id="b-mpgh" type="number" min={10} max={60} value={s.mpgHighway} onChange={(e) => set('mpgHighway', num(e.target.value, 10))} /></Field>
            <Field label="MPG mountains" htmlFor="b-mpgm" hint="Climbs & stop-and-go"><input id="b-mpgm" type="number" min={10} max={60} value={s.mpgMountain} onChange={(e) => set('mpgMountain', num(e.target.value, 10))} /></Field>
            <Field label="Lodging tax (%)" htmlFor="b-tax"><input id="b-tax" type="number" min={0} max={25} value={s.lodgingTaxPct} onChange={(e) => set('lodgingTaxPct', num(e.target.value))} /></Field>
            <Field label="Emergency reserve ($)" htmlFor="b-res"><input id="b-res" type="number" min={0} step={10} value={s.emergencyReserve} onChange={(e) => set('emergencyReserve', num(e.target.value))} /></Field>
            <Field label="Snacks per day / person ($)" htmlFor="b-snack"><input id="b-snack" type="number" min={0} value={s.snacksPerDay} onChange={(e) => set('snacksPerDay', num(e.target.value))} /></Field>
            <Field label="Park parking tag" htmlFor="b-tag">
              <select id="b-tag" value={s.parkingTag} onChange={(e) => set('parkingTag', e.target.value as Settings['parkingTag'])}>
                <option value="auto">Cheapest option</option><option value="daily">Daily ($5/day)</option><option value="weekly">Weekly ($15)</option><option value="annual">Annual ($40)</option><option value="have">Already have one</option>
              </select>
            </Field>
            <label className="col-span-2 flex items-center gap-2 text-[14px]"><input id="b-gear" type="checkbox" checked={s.gearInBudget !== false} onChange={(e) => set('gearInBudget', e.target.checked)} />Count gear I'm buying (from the Checklist) in this budget</label>
            <label className="col-span-2 flex items-center gap-2 text-[14px]"><input id="b-season" type="checkbox" checked={s.seasonalPricing} onChange={(e) => set('seasonalPricing', e.target.checked)} />Adjust lodging for season & weekends (Oct +35%, summer +20%, Fri/Sat +20%)</label>
          </div>
          <div className="mt-4">
            <div className="mb-1 text-[13px] font-semibold text-muted">Other expenses</div>
            <ul className="flex flex-col gap-2">
              {s.extras.map((x, i) => (
                <li key={x.id} className="flex gap-2">
                  <label className="sr-only" htmlFor={`x-l-${x.id}`}>Expense name</label>
                  <input id={`x-l-${x.id}`} className="min-w-0 flex-1" value={x.label} onChange={(e) => update((t) => { t.settings.extras[i].label = e.target.value })} />
                  <label className="sr-only" htmlFor={`x-a-${x.id}`}>Amount</label>
                  <input id={`x-a-${x.id}`} className="w-20" type="number" min={0} value={x.amount} onChange={(e) => update((t) => { t.settings.extras[i].amount = num(e.target.value) })} />
                  <Button size="sm" variant="danger" aria-label={`Remove ${x.label}`} onClick={() => update((t) => { t.settings.extras.splice(i, 1) })}>{Icon.trash()}</Button>
                </li>
              ))}
            </ul>
            <Button size="sm" className="mt-2" onClick={() => update((t) => { t.settings.extras.push({ id: uid('x'), label: 'Souvenirs', amount: 20 }) })}>{Icon.plus()}Add expense</Button>
          </div>
        </Section>
      </div>

      <Section eyebrow="Per day" title="Daily spending estimate">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[14px] tnum">
            <thead><tr className="text-left text-[12px] uppercase tracking-wide text-muted">
              <th className="py-1.5 pr-3 font-semibold">Day</th><th className="pr-3 text-right font-semibold">Gas</th><th className="pr-3 text-right font-semibold">Lodging</th><th className="pr-3 text-right font-semibold">Food</th><th className="pr-3 text-right font-semibold">Tickets</th><th className="pr-3 text-right font-semibold">Parking</th><th className="text-right font-semibold">Total</th>
            </tr></thead>
            <tbody>
              {scheds.map((d) => {
                const tot = d.costs.gas + d.costs.lodging + d.costs.food + d.costs.activities + d.costs.parking
                return (
                  <tr key={d.day.id} className="border-t border-line">
                    <td className="py-1.5 pr-3"><span className="font-semibold">Day {d.index + 1}</span> <span className="text-muted">{fmtDate(d.date)}</span></td>
                    <td className="pr-3 text-right">{usd(d.costs.gas)}</td><td className="pr-3 text-right">{usd(d.costs.lodging)}</td><td className="pr-3 text-right">{usd(d.costs.food)}</td>
                    <td className="pr-3 text-right">{usd(d.costs.activities)}</td><td className="pr-3 text-right">{usd(d.costs.parking)}</td><td className="text-right font-semibold">{usd(tot)}</td>
                  </tr>
                )
              })}
              <tr className="border-t border-line text-muted"><td className="py-1.5 pr-3" colSpan={6}>Trip-wide: park tag, other expenses, emergency reserve</td><td className="text-right">{usd(budget.tag.amount + s.extras.reduce((a, x) => a + x.amount, 0) + s.emergencyReserve)}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-[12px]"><Badge>All figures are estimates<Est /></Badge><Badge tone="haze">Updates live as you edit the plan</Badge></div>
      </Section>
    </div>
  )
}

function Big({ k, v, tone, est }: { k: string; v: string; tone?: 'ok' | 'bad'; est?: boolean }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-3">
      <div className="eyebrow">{k}{est && <Est />}</div>
      <div className={`font-display text-4xl font-bold tnum ${tone === 'bad' ? 'text-bad' : tone === 'ok' ? 'text-ok' : ''}`}>{v}</div>
    </div>
  )
}
