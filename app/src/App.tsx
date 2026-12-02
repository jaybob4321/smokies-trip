import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { TripProvider, useTrip } from './state/store'
import { Overview } from './views/Overview'
import { Planner } from './views/Planner'
import { BudgetView } from './views/BudgetView'
import { LodgingView } from './views/LodgingView'
import { ExploreView } from './views/ExploreView'
import { ChecklistView } from './views/ChecklistView'
import { ControlsView } from './views/ControlsView'
import { PrintView } from './views/PrintView'
import { OfflineView } from './views/OfflineView'
import { ASSETS, useOffline } from './lib/offline'
import { usd } from './lib/budget'
import { addDays, fmtDate } from './lib/time'
import { cx } from './components/ui'

const VIEWS: { id: string; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'offline', label: 'Offline download' },
  { id: 'plan', label: 'Day by day' },
  { id: 'budget', label: 'Budget' },
  { id: 'lodging', label: 'Lodging' },
  { id: 'explore', label: 'Explore' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'controls', label: 'Trip controls' },
  { id: 'print', label: 'Print & export' },
]

function useHashView(): [string, (v: string) => void] {
  const read = () => { const h = location.hash.replace('#', ''); return VIEWS.some((v) => v.id === h) ? h : 'overview' }
  const [view, setView] = useState(read)
  useEffect(() => { const f = () => setView(read()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const go = useCallback((v: string) => { setView(v); try { history.replaceState(null, '', '#' + v) } catch { location.hash = v } window.scrollTo({ top: 0 }) }, [])
  return [view, go]
}

function Mountains() {
  // ridge silhouette: the Smokies' layered blue haze
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full" preserveAspectRatio="none" viewBox="0 0 1200 60">
      <path d="M0 42 L80 30 L150 36 L230 20 L320 34 L400 24 L470 31 L560 14 L650 30 L740 22 L820 33 L900 18 L990 29 L1080 21 L1200 32 V60 H0Z" fill="rgb(var(--haze))" opacity="0.14" />
      <path d="M0 50 L110 40 L200 46 L300 34 L390 45 L500 36 L600 44 L700 33 L800 44 L910 38 L1010 46 L1110 37 L1200 44 V60 H0Z" fill="rgb(var(--spruce))" opacity="0.16" />
    </svg>
  )
}

function Shell() {
  const offline = useOffline()
  const [view, go] = useHashView()
  const { trip, budget, saveState } = useTrip()
  const end = addDays(trip.startDate, trip.days.length - 1)
  let content: ReactNode
  switch (view) {
    case 'offline': content = <OfflineView />; break
    case 'plan': content = <Planner />; break
    case 'budget': content = <BudgetView />; break
    case 'lodging': content = <LodgingView />; break
    case 'explore': content = <ExploreView />; break
    case 'checklist': content = <ChecklistView />; break
    case 'controls': content = <ControlsView />; break
    case 'print': content = <PrintView />; break
    default: content = <Overview go={go} />
  }
  return (
    <div className="min-h-full">
      <header className="no-print sticky z-[1100] border-b border-line bg-surface" style={{ top: 'env(safe-area-inset-top, 0px)' }}>
        <div className="relative">
          <Mountains />
          <div className="gutter relative mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-4 gap-y-1 pb-1 pt-2">
            <button onClick={() => go('overview')} className="flex min-w-0 items-baseline gap-2 text-left">
              <span className="font-display text-xl font-bold leading-none">{trip.name}</span>
              <span className="hidden truncate text-[13px] text-muted sm:inline">Great Smoky Mountains · {fmtDate(trip.startDate, { month: 'short', day: 'numeric' })}–{fmtDate(end, { month: 'short', day: 'numeric' })}{trip.datesConfirmed ? '' : ' (placeholder)'}</span>
            </button>
            <div className="ml-auto flex items-center gap-3">
              <button className="text-[12px] underline" onClick={() => go('offline')}>{offline.online ? (offline.appReady && ASSETS.every((a) => offline.savedIds.includes(a.id)) ? 'Offline ready' : 'Save offline') : 'Offline'}</button>
              <span className={cx('text-[12px]', saveState === 'unavailable' ? 'text-warn' : 'text-muted')}>{saveState === 'saved' ? 'Saved' : saveState === 'unsaved' ? 'Saving…' : 'Not saved'}</span>
              <button onClick={() => go('budget')} className={cx('rounded-md px-2.5 py-1 text-[13px] font-semibold tnum', budget.over ? 'bg-bad text-surface' : 'bg-sunk text-ink')} title="Planned vs. budget">
                {usd(budget.planned)} / {usd(trip.settings.budget)}
              </button>
            </div>
          </div>
          <nav className="gutter relative mx-auto max-w-[1500px] overflow-x-auto" aria-label="Sections">
            <ul className="flex gap-1 pb-1.5">
              {VIEWS.map((v) => (
                <li key={v.id}>
                  <a href={'#' + v.id} onClick={(e) => { e.preventDefault(); go(v.id) }} aria-current={view === v.id ? 'page' : undefined}
                    className={cx('block whitespace-nowrap rounded-md px-2.5 py-1 text-[14px] font-semibold', view === v.id ? 'bg-ink text-surface' : 'text-muted hover:bg-sunk hover:text-ink')}>{v.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main className="gutter mx-auto max-w-[1500px] pb-12 pt-5">{content}</main>
      <footer className="no-print gutter mx-auto max-w-[1500px] pb-8 text-[12px] text-muted">
        Example itinerary for planning only — prices are estimates and nothing is booked. Road routing by OSRM using © OpenStreetMap contributors data; terrain from AWS Terrain Tiles. Always confirm closures at nps.gov/grsm.
      </footer>
    </div>
  )
}

export default function App() {
  return <TripProvider><Shell /></TripProvider>
}
