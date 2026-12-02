import { useEffect } from 'react'
import { useTrip } from '../state/store'
import { DayPanel } from '../components/DayPanel'
import { MapPanel, DAY_COLORS } from '../components/MapPanel'
import { fmtDate } from '../lib/time'
import { cx } from '../components/ui'

export function Planner() {
  const { scheds, selectedDay, setSelectedDay } = useTrip()
  useEffect(() => { if (selectedDay === 'all') setSelectedDay(0) }, [selectedDay, setSelectedDay])
  const idx = selectedDay === 'all' ? 0 : selectedDay
  const d = scheds[idx]
  if (!d) return null
  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-1 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Trip days">
        <div className="flex gap-2">
          {scheds.map((s) => {
            const on = s.index === idx
            const bad = s.stops.some((x) => x.warnings.some((w) => w.level === 'bad')) || s.warnings.some((w) => w.level === 'bad')
            return (
              <button key={s.day.id} role="tab" aria-selected={on} onClick={() => setSelectedDay(s.index)}
                className={cx('flex min-w-[148px] shrink-0 items-center gap-2 rounded-lg border px-2.5 py-2 text-left', on ? 'border-ink bg-surface shadow-sm' : 'border-line bg-surface/60 hover:bg-surface')}>
                <span className="sign grid h-8 w-8 shrink-0 place-items-center rounded text-[17px] text-white" style={{ background: DAY_COLORS[s.index % DAY_COLORS.length] }}>{s.index + 1}</span>
                <span className="min-w-0">
                  <span className="block text-[11px] text-muted">{fmtDate(s.date)}{bad && <span className="ml-1 font-bold text-bad">•</span>}</span>
                  <span className="block max-w-[150px] truncate text-[13px] font-semibold">{s.day.title}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="order-2 min-w-0 lg:order-1"><DayPanel d={d} /></div>
        <div className="order-1 min-w-0 lg:sticky lg:top-[112px] lg:order-2"><MapPanel height="min(64vh, 640px)" /></div>
      </div>
    </div>
  )
}
