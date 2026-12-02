import { useState } from 'react'
import { useTrip } from '../state/store'
import { PlaceLibrary } from '../components/PlaceLibrary'
import { Button, Field, Section } from '../components/ui'
import { addStop } from '../lib/tripOps'
import { uid } from '../data/sampleTrip'
import type { Area, Category, Place } from '../types'
import { CATEGORY_LABELS } from '../data/places'

export function ExploreView() {
  const { trip, update } = useTrip()
  const [target, setTarget] = useState<string>('u')
  const [flash, setFlash] = useState('')
  const add = (id: string) => {
    update((t) => { addStop(t, target === 'u' ? 'unscheduled' : Number(target), id) })
    setFlash(`Added to ${target === 'u' ? 'Unscheduled ideas' : `Day ${Number(target) + 1}`}`)
    setTimeout(() => setFlash(''), 2200)
  }
  return (
    <div className="flex flex-col gap-5">
      <Section eyebrow="Activities & recommendations" title="Explore the Smokies"
        actions={
          <div className="flex items-center gap-2">
            <label className="text-[13px] font-semibold text-muted" htmlFor="ex-target">Add to</label>
            <select id="ex-target" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="u">Unscheduled ideas</option>
              {trip.days.map((d, i) => <option key={d.id} value={i}>Day {i + 1}: {d.title}</option>)}
            </select>
            <span role="status" className="text-[13px] font-semibold text-ok">{flash}</span>
          </div>
        }>
        <PlaceLibrary onAdd={add} addLabel="Add" />
      </Section>
      <CustomPlace onCreated={add} />
    </div>
  )
}

function CustomPlace({ onCreated }: { onCreated: (id: string) => void }) {
  const { update } = useTrip()
  const [name, setName] = useState('')
  const [lat, setLat] = useState('')
  const [lon, setLon] = useState('')
  const [cat, setCat] = useState<Category>('overlook')
  const [dur, setDur] = useState('60')
  const [cost, setCost] = useState('0')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const lookup = async () => {
    if (!name.trim()) { setMsg('Type a place name first.'); return }
    setBusy(true); setMsg('Searching OpenStreetMap…')
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000)
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(name)}&viewbox=-84.5,36.1,-82.7,35.2&bounded=0`, { signal: ctl.signal })
      const j = await r.json()
      if (!j[0]) throw new Error('none')
      setLat((+j[0].lat).toFixed(5)); setLon((+j[0].lon).toFixed(5)); setMsg(`Found: ${j[0].display_name.slice(0, 90)}`)
    } catch {
      setMsg('Lookup unavailable here (offline or blocked). Enter latitude and longitude yourself, e.g. from Google Maps (right-click → coordinates).')
    } finally { clearTimeout(tm); setBusy(false) }
  }
  const create = () => {
    const la = Number(lat), lo = Number(lon)
    if (!name.trim() || !Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180 || lat === '' || lon === '') { setMsg('Name, latitude and longitude are required.'); return }
    const area: Area = lo < -85.5 ? 'En route' : lo > -83.35 && la < 35.6 ? 'North Carolina side' : lo < -83.65 ? 'Townsend & Cades Cove' : 'Tennessee side'
    const p: Place = {
      id: uid('cp'), name: name.trim(), lat: la, lon: lo, area, category: cat, tags: [], custom: true, inPark: false,
      summary: 'Your own stop.', details: 'Added by you. Routing is fetched live when the OSRM service is reachable; otherwise the map shows a straight line and drive time stays unknown.',
      cost: Math.max(0, Number(cost) || 0), durationMin: Math.max(0, Number(dur) || 0), parking: 'Unknown — check before you go', accessibility: 'Unknown', reservations: 'Unknown',
    }
    update((t) => { t.customPlaces.push(p) })
    setTimeout(() => onCreated(p.id), 0)
    setName(''); setLat(''); setLon(''); setMsg('Added.')
  }
  return (
    <Section eyebrow="Something not in the list?" title="Add your own stop">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2"><Field label="Name" htmlFor="cp-name"><div className="flex gap-2"><input id="cp-name" className="min-w-0 flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ober Mountain tram" /><Button onClick={lookup} disabled={busy}>Find</Button></div></Field></div>
        <Field label="Latitude" htmlFor="cp-lat"><input id="cp-lat" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="35.71" /></Field>
        <Field label="Longitude" htmlFor="cp-lon"><input id="cp-lon" inputMode="decimal" value={lon} onChange={(e) => setLon(e.target.value)} placeholder="-83.51" /></Field>
        <Field label="Type" htmlFor="cp-cat"><select id="cp-cat" value={cat} onChange={(e) => setCat(e.target.value as Category)}>{(['overlook', 'hike', 'scenic', 'history', 'food', 'town', 'paid', 'roadstop'] as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}</select></Field>
        <Field label="Minutes there" htmlFor="cp-dur"><input id="cp-dur" type="number" min={0} value={dur} onChange={(e) => setDur(e.target.value)} /></Field>
        <Field label="Cost per person ($)" htmlFor="cp-cost"><input id="cp-cost" type="number" min={0} value={cost} onChange={(e) => setCost(e.target.value)} /></Field>
        <div className="flex items-end"><Button variant="primary" onClick={create}>Add stop</Button></div>
      </div>
      {msg && <p role="status" className="mt-2 text-[13px] text-muted">{msg}</p>}
    </Section>
  )
}
