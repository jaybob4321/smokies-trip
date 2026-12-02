import { useState } from 'react'
import { useTrip } from '../state/store'
import { Badge, Button, Est, Icon, Meter, Section, cx } from '../components/ui'
import { uid, CHECKLIST_GROUPS } from '../data/sampleTrip'
import { usd, gearToBuy } from '../lib/budget'
import { copyText } from '../lib/download'
import type { ChecklistItem, GearStatus } from '../types'

const STATUS: { id: GearStatus; label: string; tone: string }[] = [
  { id: 'have', label: 'Have', tone: 'bg-ok text-surface' },
  { id: 'borrow', label: 'Borrow', tone: 'bg-haze text-surface' },
  { id: 'buy', label: 'Buy', tone: 'bg-ember text-surface' },
  { id: 'skip', label: 'Skip', tone: 'bg-muted text-surface' },
]
const walmart = (q: string) => `https://www.walmart.com/search?q=${encodeURIComponent(q)}`
const amazon = (q: string) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}`

type Filter = 'all' | 'buy' | 'borrow' | 'have' | 'task'

export function ChecklistView() {
  const { trip, update, scheds, budget } = useTrip()
  const [filter, setFilter] = useState<Filter>('all')
  const [msg, setMsg] = useState('')
  const gear = trip.checklist.filter((c) => c.kind === 'gear')
  const buy = gearToBuy(trip)
  const borrow = gear.filter((c) => c.status === 'borrow')
  const have = gear.filter((c) => c.status === 'have')
  const buyTotal = buy.reduce((a, c) => a + (c.price ?? 0), 0)
  const borrowValue = borrow.reduce((a, c) => a + (c.price ?? 0), 0)
  const done = trip.checklist.filter((c) => c.done && c.status !== 'skip').length
  const total = trip.checklist.filter((c) => c.status !== 'skip').length
  const groups = [...CHECKLIST_GROUPS, ...new Set(trip.checklist.map((c) => c.group).filter((g) => !CHECKLIST_GROUPS.includes(g)))]
  const lodgingNights = scheds.filter((d) => d.endPlace.lodging).map((d) => `Night ${d.index + 1}: ${d.endPlace.name} — ${d.endPlace.lodging!.booking}`)

  const copyList = (kind: 'buy' | 'borrow') => {
    const list = kind === 'buy' ? buy : borrow
    const text = kind === 'buy'
      ? `Mountain Trip shopping list (estimated ${usd(buyTotal)}):\n` + list.map((c) => `- ${c.text} — ~${usd(c.price ?? 0)}`).join('\n')
      : `Mountain Trip — things to borrow:\n` + list.map((c) => `- ${c.text}${c.from ? ` (from ${c.from})` : ''}`).join('\n')
    void copyText(text).then((ok) => setMsg(ok ? `${kind === 'buy' ? 'Shopping' : 'Borrow'} list copied.` : 'Copy is blocked here. Use Print & export instead.'))
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile k="To buy" v={usd(buyTotal)} sub={`${buy.length} items · typical prices`} tone="text-ember" est />
        <Tile k="To borrow" v={String(borrow.length)} sub={`saves ~${usd(borrowValue)} vs buying`} tone="text-haze" />
        <Tile k="Already have" v={String(have.length)} sub="gear items" tone="text-ok" />
        <div className="min-w-0 rounded-lg border border-line bg-surface px-4 py-3">
          <div className="eyebrow">Packed & done</div>
          <div className="font-display text-2xl font-semibold tnum">{done} / {total}</div>
          <Meter value={done} max={total} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-3">
        <span className="text-[13px] font-semibold text-muted">Show</span>
        {(['all', 'buy', 'borrow', 'have', 'task'] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
            className={cx('rounded-full border px-3 py-0.5 text-[13px] font-semibold', filter === f ? 'border-ink bg-ink text-surface' : 'border-line text-muted hover:text-ink')}>
            {f === 'all' ? 'Everything' : f === 'task' ? 'To-dos' : f === 'buy' ? `Buy (${buy.length})` : f === 'borrow' ? `Borrow (${borrow.length})` : `Have (${have.length})`}
          </button>
        ))}
        <span className="ml-auto flex flex-wrap gap-2">
          <Button size="sm" onClick={() => copyList('buy')}>Copy shopping list</Button>
          <Button size="sm" onClick={() => copyList('borrow')}>Copy borrow list</Button>
        </span>
        {msg && <span role="status" className="w-full text-[13px] font-semibold text-ok">{msg}</span>}
      </div>

      <p className="text-[13px] text-muted">
        Prices are typical budget-store prices I estimated, not live quotes. Store links open a Walmart or Amazon search for that item so you can compare current prices.
        {trip.settings.gearInBudget !== false
          ? <> The <b>{usd(buyTotal)}</b> to buy is counted in your budget ({usd(budget.planned)} of {usd(trip.settings.budget)} planned).</>
          : <> Gear purchases are not counted in your budget (change this on the Budget tab).</>}
      </p>

      {filter === 'all' && (
        <Section eyebrow="Generated from your itinerary" title="Bookings this plan needs">
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[14px]">
            {lodgingNights.map((t, i) => <li key={i}>{t}</li>)}
            <li>Park parking tag for {scheds.filter((d) => d.inPark).length} park days</li>
          </ul>
        </Section>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-2">
        {groups.map((g) => <Group key={g} group={g} filter={filter} />)}
      </div>
      <div className="flex gap-2">
        <Button variant="quiet" onClick={() => update((t) => { t.checklist.forEach((c) => { c.done = false }) })}>Uncheck everything</Button>
      </div>
    </div>
  )
}

function Tile({ k, v, sub, tone, est }: { k: string; v: string; sub: string; tone: string; est?: boolean }) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-surface px-4 py-3">
      <div className="eyebrow">{k}{est && <Est />}</div>
      <div className={cx('font-display text-2xl font-semibold tnum', tone)}>{v}</div>
      <div className="truncate text-[12px] text-muted">{sub}</div>
    </div>
  )
}

function Group({ group, filter }: { group: string; filter: Filter }) {
  const { trip, update } = useTrip()
  const [text, setText] = useState('')
  const all = trip.checklist.filter((c) => c.group === group)
  const [kind, setKind] = useState<'task' | GearStatus>(() => (all.some((c) => c.kind === 'gear') ? 'buy' : 'task'))
  const [price, setPrice] = useState('')
  const items = all.filter((c) => filter === 'all' || (filter === 'task' ? c.kind !== 'gear' : c.kind === 'gear' && c.status === filter))
  if (!items.length && filter !== 'all') return null
  const isGearGroup = all.some((c) => c.kind === 'gear')
  const groupBuy = all.filter((c) => c.kind === 'gear' && c.status === 'buy').reduce((a, c) => a + (c.price ?? 0), 0)
  const add = () => {
    if (!text.trim()) return
    const it: ChecklistItem = kind === 'task'
      ? { id: uid('c'), group, text: text.trim(), done: false, kind: 'task' }
      : { id: uid('c'), group, text: text.trim(), done: false, kind: 'gear', status: kind, price: Math.max(0, Number(price) || 0), from: '', query: text.trim() }
    update((t) => { t.checklist.push(it) }); setText(''); setPrice('')
  }
  return (
    <Section title={group} actions={
      <span className="flex items-center gap-2 text-[13px] text-muted tnum">
        {groupBuy > 0 && <Badge tone="ember">Buy {usd(groupBuy)}</Badge>}
        {all.filter((i) => i.done).length}/{all.filter((i) => i.status !== 'skip').length}
      </span>}>
      <ul className="flex flex-col divide-y divide-line">
        {items.map((c) => <Row key={c.id} c={c} />)}
      </ul>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
        <label className="sr-only" htmlFor={`add-${group}`}>New item in {group}</label>
        <input id={`add-${group}`} className="min-w-[140px] flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add an item" />
        <label className="sr-only" htmlFor={`addk-${group}`}>Type</label>
        <select id={`addk-${group}`} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          {isGearGroup ? STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>) : null}
          <option value="task">To-do</option>
        </select>
        {kind === 'buy' && <><label className="sr-only" htmlFor={`addp-${group}`}>Price</label><input id={`addp-${group}`} className="w-20" type="number" min={0} placeholder="$" value={price} onChange={(e) => setPrice(e.target.value)} /></>}
        <Button type="submit" size="sm">{Icon.plus()}Add</Button>
      </form>
    </Section>
  )
}

function Row({ c }: { c: ChecklistItem }) {
  const { update } = useTrip()
  const set = (fn: (x: ChecklistItem) => void) => update((t) => { const x = t.checklist.find((y) => y.id === c.id); if (x) fn(x) })
  const skipped = c.status === 'skip'
  return (
    <li className={cx('flex flex-col gap-1.5 py-2', skipped && 'opacity-60')}>
      <div className="flex items-start gap-2">
        <input id={`ck-${c.id}`} type="checkbox" className="mt-1" checked={c.done} disabled={skipped} onChange={(e) => set((x) => { x.done = e.target.checked })}
          title={c.kind === 'gear' ? 'Packed' : 'Done'} />
        <div className="min-w-0 flex-1">
          <label htmlFor={`ck-${c.id}`} className={cx('text-[14px] font-semibold leading-snug', c.done && 'text-muted line-through')}>{c.text}</label>
          {c.optional && <span className="ml-1.5"><Badge>Optional</Badge></span>}
          {c.note && <div className="text-[12px] text-muted">{c.note}</div>}
          {c.link && <a className="text-[12px] font-semibold text-haze underline" href={c.link} target="_blank" rel="noreferrer">{c.linkLabel ?? 'View product'} ↗</a>}
        </div>
        <button className="shrink-0 text-muted opacity-60 hover:text-bad hover:opacity-100" aria-label={`Delete ${c.text}`} onClick={() => update((t) => { t.checklist = t.checklist.filter((y) => y.id !== c.id) })}>{Icon.trash()}</button>
      </div>
      {c.kind === 'gear' && (
        <div className="flex flex-wrap items-center gap-2 pl-6">
          <div className="inline-flex overflow-hidden rounded-md border border-line" role="group" aria-label={`Status for ${c.text}`}>
            {STATUS.map((s) => (
              <button key={s.id} aria-pressed={c.status === s.id} onClick={() => set((x) => { x.status = s.id })}
                className={cx('px-2 py-0.5 text-[12px] font-semibold', c.status === s.id ? s.tone : 'bg-surface text-muted hover:bg-sunk')}>{s.label}</button>
            ))}
          </div>
          {(c.status === 'buy' || c.status === 'borrow') && (
            <label className="flex items-center gap-1 text-[12px] text-muted" htmlFor={`pr-${c.id}`}>
              {c.status === 'buy' ? 'Price' : 'Value'} $
              <input id={`pr-${c.id}`} type="number" min={0} className="w-16 py-0.5 text-[13px]" value={c.price ?? 0} onChange={(e) => set((x) => { x.price = Math.max(0, Number(e.target.value) || 0) })} />
              <Est />
            </label>
          )}
          {c.status === 'borrow' && (
            <>
              <label className="sr-only" htmlFor={`from-${c.id}`}>Borrow from</label>
              <input id={`from-${c.id}`} className="w-36 py-0.5 text-[13px]" value={c.from ?? ''} onChange={(e) => set((x) => { x.from = e.target.value })} placeholder="Borrow from…" />
            </>
          )}
          {c.status === 'buy' && c.query && (
            <span className="flex gap-2 text-[12px] font-semibold">
              <a className="text-haze underline" href={walmart(c.query)} target="_blank" rel="noreferrer">Walmart</a>
              <a className="text-haze underline" href={amazon(c.query)} target="_blank" rel="noreferrer">Amazon</a>
            </span>
          )}
          {c.status === 'have' && (c.price ?? 0) > 0 && <span className="text-[12px] text-muted">If you don't have one: ~{usd(c.price ?? 0)}</span>}
        </div>
      )}
    </li>
  )
}
