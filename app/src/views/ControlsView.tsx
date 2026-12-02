import { useRef, useState } from 'react'
import { useTrip, validateTrip } from '../state/store'
import { Badge, Button, Field, Section, cx } from '../components/ui'
import { PREF_LABELS } from '../data/places'
import { setDayCount } from '../lib/tripOps'
import { addDays, fmtDate, weekday } from '../lib/time'
import { sampleTrip } from '../data/sampleTrip'
import { copyText, saveFile } from '../lib/download'
import type { Difficulty, Pref } from '../types'

export function ControlsView() {
  const { trip, update } = useTrip()
  const s = trip.settings
  const [geoMsg, setGeoMsg] = useState('')
  const end = addDays(trip.startDate, trip.days.length - 1)

  const geocodeHome = async () => {
    setGeoMsg('Looking up…')
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000)
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trip.home.name)}`, { signal: ctl.signal })
      const j = await r.json()
      if (!j[0]) throw new Error('none')
      update((t) => { t.home.lat = +(+j[0].lat).toFixed(5); t.home.lon = +(+j[0].lon).toFixed(5) })
      setGeoMsg(`Found: ${j[0].display_name.slice(0, 80)}. Road routes from home will be fetched live.`)
    } catch { setGeoMsg('Address lookup unavailable here. Enter latitude/longitude directly.') } finally { clearTimeout(tm) }
  }

  return (
    <div className="flex flex-col gap-5">
      <Section eyebrow="Control panel" title="Trip basics">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Trip name" htmlFor="c-name"><input id="c-name" value={trip.name} onChange={(e) => update((t) => { t.name = e.target.value })} /></Field>
          <Field label="Destination" htmlFor="c-dest" hint="Activities and routes are built for the Smokies"><input id="c-dest" value={trip.destination} onChange={(e) => update((t) => { t.destination = e.target.value })} /></Field>
          <Field label="First day" htmlFor="c-start" hint={`${fmtDate(trip.startDate, { weekday: 'long' })} → ${fmtDate(end, { weekday: 'long', month: 'short', day: 'numeric' })}`}>
            <input id="c-start" type="date" value={trip.startDate} onChange={(e) => e.target.value && update((t) => { t.startDate = e.target.value })} />
          </Field>
          <Field label="Number of days" htmlFor="c-days" hint="Adds flex days before the drive home; removed days' stops move to Unscheduled">
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => update((t) => setDayCount(t, t.days.length - 1))} disabled={trip.days.length <= 2} aria-label="Fewer days">−</Button>
              <input id="c-days" type="number" min={2} max={14} className="w-16 text-center" value={trip.days.length} onChange={(e) => update((t) => setDayCount(t, Number(e.target.value) || 2))} />
              <Button size="sm" onClick={() => update((t) => setDayCount(t, t.days.length + 1))} disabled={trip.days.length >= 14} aria-label="More days">+</Button>
            </div>
          </Field>
        </div>
        <label className="mt-4 flex items-center gap-2 text-[14px]">
          <input id="c-confirmed" type="checkbox" checked={trip.datesConfirmed} onChange={(e) => update((t) => { t.datesConfirmed = e.target.checked })} />
          These are my real dates (removes the "placeholder" labels)
        </label>
        {[0, 6].includes(weekday(trip.startDate)) && <p className="mt-2 text-[13px] text-warn">Starting on a weekend: weekend lodging and park traffic run higher.</p>}
      </Section>

      <Section eyebrow="Start & finish" title="Home location">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2"><Field label="Starting address or town" htmlFor="c-home"><div className="flex gap-2"><input id="c-home" className="min-w-0 flex-1" value={trip.home.name} onChange={(e) => update((t) => { t.home.name = e.target.value })} /><Button onClick={geocodeHome}>Locate</Button></div></Field></div>
          <Field label="Latitude" htmlFor="c-hlat"><input id="c-hlat" type="number" step={0.0001} value={trip.home.lat} onChange={(e) => update((t) => { t.home.lat = Number(e.target.value) })} /></Field>
          <Field label="Longitude" htmlFor="c-hlon"><input id="c-hlon" type="number" step={0.0001} value={trip.home.lon} onChange={(e) => update((t) => { t.home.lon = Number(e.target.value) })} /></Field>
        </div>
        <p className="mt-2 text-[13px] text-muted">{geoMsg || 'Bundled road routes start from central Metairie. If you move home more than ~500 m, routes from home are fetched live from OSRM (when reachable); otherwise they show as unknown.'}</p>
        <div className="mt-2 flex flex-wrap gap-2 text-[13px]"><Badge>Vehicle: 2019 Nissan Rogue Sport</Badge><Badge tone="ok">All planned roads are paved or graded gravel suitable for regular cars</Badge></div>
      </Section>

      <Section eyebrow="Daily rhythm" title="Departure times">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {trip.days.map((d, i) => (
            <li key={d.id} className="flex items-center gap-2">
              <label htmlFor={`c-dep-${d.id}`} className="min-w-0 flex-1 truncate text-[14px]"><b>Day {i + 1}</b> <span className="text-muted">{fmtDate(addDays(trip.startDate, i))}</span></label>
              <input id={`c-dep-${d.id}`} type="time" value={d.departTime} onChange={(e) => update((t) => { t.days[i].departTime = e.target.value || '07:00' })} />
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-[13px] font-semibold text-muted" htmlFor="c-defdep">Default for new days</label>
          <input id="c-defdep" type="time" value={s.defaultDepart} onChange={(e) => update((t) => { t.settings.defaultDepart = e.target.value || '07:00' })} />
          <Button size="sm" onClick={() => update((t) => { t.days.forEach((d, i) => { if (i > 0 && i < t.days.length - 1) d.departTime = t.settings.defaultDepart }) })}>Apply to mountain days</Button>
        </div>
      </Section>

      <Section eyebrow="What you like" title="Activity preferences">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PREF_LABELS) as Pref[]).map((p) => {
            const on = s.prefs.includes(p)
            return (
              <button key={p} aria-pressed={on} onClick={() => update((t) => { t.settings.prefs = on ? t.settings.prefs.filter((x) => x !== p) : [...t.settings.prefs, p] })}
                className={cx('rounded-full border px-3 py-1 text-[14px] font-semibold', on ? 'border-spruce bg-spruce text-surface' : 'border-line bg-surface text-muted hover:text-ink')}>{PREF_LABELS[p]}</button>
            )
          })}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={`Scenic driving ← ${s.hikeBias}% → Hiking`} htmlFor="c-bias" hint="Re-sorts recommendations on the Explore tab">
            <input id="c-bias" type="range" min={0} max={100} step={5} value={s.hikeBias} onChange={(e) => update((t) => { t.settings.hikeBias = Number(e.target.value) })} />
          </Field>
          <Field label="Hardest hike you want" htmlFor="c-diff" hint="Harder hikes get flagged in the itinerary">
            <select id="c-diff" value={s.maxDifficulty} onChange={(e) => update((t) => { t.settings.maxDifficulty = e.target.value as Difficulty })}>
              <option>Easy</option><option>Moderate</option><option>Strenuous</option>
            </select>
          </Field>
        </div>
        <p className="mt-3 text-[13px] text-muted">Spending limits, gas price, MPG and travelers are on the Budget tab. Accommodation choices are on the Lodging tab and in each day's header.</p>
      </Section>

      <DataSection />
    </div>
  )
}

function DataSection() {
  const { trip, replace, snapshots, saveSnapshot, deleteSnapshot, saveState } = useTrip()
  const [msg, setMsg] = useState('')
  const [paste, setPaste] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [label, setLabel] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const json = () => JSON.stringify(trip, null, 2)
  const importText = (text: string) => {
    try {
      const t = JSON.parse(text)
      if (!validateTrip(t)) throw new Error('not a trip file')
      replace(t); setMsg('Trip imported.'); setPaste('')
    } catch { setMsg('That file is not a Mountain Trip export (expected JSON from "Export trip").') }
  }
  return (
    <Section eyebrow="Save, restore & share" title="Your data"
      actions={<Badge tone={saveState === 'saved' ? 'ok' : saveState === 'unavailable' ? 'warn' : 'neutral'}>{saveState === 'saved' ? 'Auto-saved in this browser' : saveState === 'unavailable' ? 'Browser storage unavailable — export to keep changes' : 'Saving…'}</Badge>}>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={async () => { const r = await saveFile('mountain-trip.json', json(), 'application/json'); setMsg(r === 'declined' ? 'Download cancelled.' : r === 'failed' ? 'Download is blocked here; use Copy instead.' : 'Export ready: mountain-trip.json') }}>Export trip (.json)</Button>
            <Button onClick={() => { void copyText(json()).then((ok) => setMsg(ok ? 'Trip JSON copied to the clipboard.' : 'Copy is blocked here: select the text in the box below instead.')); setPaste(json()) }}>Copy as text</Button>
            <Button onClick={() => fileRef.current?.click()}>Import file…</Button>
            <input ref={fileRef} id="c-import" type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) f.text().then(importText); e.target.value = '' }} />
          </div>
          <label className="text-[13px] font-semibold text-muted" htmlFor="c-paste">Or paste a trip export here</label>
          <textarea id="c-paste" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} className="font-mono text-[12px]" placeholder='{"version":1, …}' />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => importText(paste)} disabled={!paste.trim()}>Import pasted text</Button>
            {!confirmReset
              ? <Button size="sm" variant="danger" onClick={() => setConfirmReset(true)}>Reset to sample trip…</Button>
              : <span className="flex items-center gap-2 text-[13px]">Replace everything with the sample?<Button size="sm" variant="danger" onClick={() => { replace(sampleTrip()); setConfirmReset(false); setMsg('Reset to the sample itinerary.') }}>Yes, reset</Button><Button size="sm" onClick={() => setConfirmReset(false)}>Cancel</Button></span>}
          </div>
          {msg && <p role="status" className="text-[13px] font-semibold">{msg}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <div className="text-[13px] font-semibold text-muted">Saved versions (this browser)</div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); saveSnapshot(label); setLabel(''); setMsg('Version saved.') }}>
            <label className="sr-only" htmlFor="c-snap">Version name</label>
            <input id="c-snap" className="min-w-0 flex-1" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Camping version" />
            <Button type="submit" size="sm">Save version</Button>
          </form>
          <ul className="flex flex-col divide-y divide-line">
            {snapshots.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-2 py-1.5 text-[14px]">
                <span className="min-w-0 flex-1"><b>{s.label}</b> <span className="text-[12px] text-muted">{new Date(s.savedAt).toLocaleString()}</span></span>
                <Button size="sm" onClick={() => { replace(s.trip); setMsg(`Restored "${s.label}".`) }}>Restore</Button>
                <Button size="sm" variant="danger" onClick={() => deleteSnapshot(s.id)}>Delete</Button>
              </li>
            ))}
            {!snapshots.length && <li className="py-1.5 text-[13px] text-muted">No saved versions yet. Save one before trying a big change.</li>}
          </ul>
        </div>
      </div>
    </Section>
  )
}
