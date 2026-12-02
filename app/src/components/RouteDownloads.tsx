import { useRef, useState, useSyncExternalStore } from 'react'
import { useTrip } from '../state/store'
import { PLACES } from '../data/places'
import { endpointFor, roadRouteSaved, routingVersion, savedRoadRouteKeys, saveRoadRoute, subscribeRouting, type Endpoint } from '../lib/routing'
import { useOffline } from '../lib/offline'
import { Badge, Button, Section } from './ui'

export function RouteDownloads() {
  const { trip, scheds } = useTrip()
  const offline = useOffline()
  useSyncExternalStore(subscribeRouting, routingVersion)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [from, setFrom] = useState('camp-smokemont')
  const [to, setTo] = useState('deepcreek')
  const abort = useRef<AbortController | null>(null)
  const pairs = new Map<string, [Endpoint, Endpoint]>()
  for (const day of scheds) {
    const nodes = [day.startEp, ...day.stops.map((s) => s.ep), day.endEp]
    for (let i = 1; i < nodes.length; i++) if (nodes[i - 1].key !== nodes[i].key) pairs.set(`${nodes[i - 1].key}>${nodes[i].key}`, [nodes[i - 1], nodes[i]])
  }
  const planned = [...pairs.values()]
  const saved = planned.filter(([a, b]) => roadRouteSaved(a, b)).length
  const places = [...PLACES, ...trip.customPlaces]
  const names = new Map(places.map((p) => { const ep = endpointFor(p, trip); return [ep.key, p.id === 'home' ? trip.home.name : p.name] }))
  const extraRoutes = savedRoadRouteKeys().filter((key) => !pairs.has(key))
  async function prepare(list: [Endpoint, Endpoint][]) {
    if (busy) return
    const ctl = new AbortController()
    abort.current = ctl
    setBusy(true)
    let count = 0
    let failed = 0
    try {
      for (const [a, b] of list) {
        if (ctl.signal.aborted) break
        setMessage(`Saving ${count + failed + 1} of ${list.length}: ${a.name} → ${b.name}`)
        if (await saveRoadRoute(a, b, ctl.signal)) count++
        else if (!ctl.signal.aborted) failed++
      }
      setMessage(ctl.signal.aborted ? 'Stopped. Routes already saved are kept.' : `${count} routes available offline.${failed ? ` ${failed} could not be saved; reconnect and retry.` : ''}`)
    } catch { setMessage('Routes could not be saved. Check your connection and free storage, then try again.') }
    finally { setBusy(false); abort.current = null }
  }
  function extra() {
    const a = places.find((p) => p.id === from), b = places.find((p) => p.id === to)
    if (!a || !b || a.id === b.id) { setMessage('Choose two different places.'); return }
    const ae = endpointFor(a, trip), be = endpointFor(b, trip)
    void prepare([[ae, be], [be, ae]])
  }
  return <Section title="Save your road routes">
    <Badge tone={saved === planned.length ? 'ok' : 'warn'}>{saved} of {planned.length} planned routes available offline</Badge>
    <p className="my-3 text-sm">The original trip routes are built in. After adding custom stops or changing your home location, save the updated routes here while connected. This saves road shapes, distances and estimated drive times on this device.</p>
    <Button disabled={busy || !offline.online} onClick={() => { void prepare(planned) }}>Prepare my current itinerary routes</Button>
    <div className="mt-4 grid gap-2 sm:grid-cols-2">
      <label className="text-sm">Extra route from<select aria-label="Extra route from" className="mt-1 w-full" value={from} onChange={(e) => setFrom(e.target.value)}>{places.map((p) => <option key={p.id} value={p.id}>{p.id === 'home' ? trip.home.name : p.name}</option>)}</select></label>
      <label className="text-sm">Extra route to<select aria-label="Extra route to" className="mt-1 w-full" value={to} onChange={(e) => setTo(e.target.value)}>{places.map((p) => <option key={p.id} value={p.id}>{p.id === 'home' ? trip.home.name : p.name}</option>)}</select></label>
    </div>
    <div className="mt-3 flex flex-wrap gap-2"><Button disabled={busy || !offline.online || from === to} onClick={extra}>Save extra route both ways</Button>{busy && <Button onClick={() => abort.current?.abort()}>Stop saving routes</Button>}</div>
    <p role="status" aria-live="polite" className="mt-3 text-sm">{message}</p>
    {extraRoutes.length > 0 && <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold">{extraRoutes.length} additional saved routes</summary><ul className="mt-2 list-disc space-y-1 pl-5">{extraRoutes.map((key) => { const [a, b] = key.split('>'); return <li key={key}>{names.get(a) || a} → {names.get(b) || b}</li> })}</ul></details>}
    <p className="mt-2 text-xs text-muted">For a new place, add it in Explore first. Coordinates or an address lookup must be completed online. Saved routes do not add stops to your itinerary. New routes cannot be calculated without service; save alternatives before departure. Recheck the budget and arrival times after changing stops.</p>
  </Section>
}
