import { useRef, useState } from 'react'
import { useTrip } from '../state/store'
import { Button } from '../components/ui'
import { fmtClock, fmtDate, fmtDur } from '../lib/time'
import { mi } from '../lib/geo'
import { usd } from '../lib/budget'
import { saveFile } from '../lib/download'
import type { DaySched } from '../lib/schedule'
import type { Trip } from '../types'
import type { Budget } from '../lib/budget'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

function dayHtml(d: DaySched, trip: Trip): string {
  const rows = d.stops.map((s, i) => `<tr><td class="t">${s.rough ? '~' : ''}${fmtClock(s.arrive)}</td><td><b>${i + 1}. ${esc(s.place.name)}</b>${s.stop.note ? `<div class="n">${esc(s.stop.note)}</div>` : ''}<div class="n">${s.legIn.source === 'straight' ? 'drive time unknown' : `${mi(s.legIn.distM).toFixed(1)} mi drive, ${fmtDur(s.driveMin)}`}${s.zoneNote ? ' · ' + s.zoneNote : ''}</div>${s.warnings.filter((w) => w.level !== 'info').map((w) => `<div class="w">⚠ ${esc(w.text)}</div>`).join('')}</td><td>${fmtDur(s.stop.durationMin)}${s.place.hike ? `<div class="n">${s.place.hike.miRT} mi RT · ${s.place.hike.difficulty}</div>` : ''}</td><td>${s.stop.cost ? usd(s.stop.cost * trip.settings.travelers) : 'Free'}</td><td class="n">${esc(s.place.parking)}</td></tr>`).join('')
  const tot = d.costs.gas + d.costs.lodging + d.costs.food + d.costs.activities + d.costs.parking
  return `<section class="day"><h2>Day ${d.index + 1} · ${fmtDate(d.date, { weekday: 'long', month: 'long', day: 'numeric' })} — ${esc(d.day.title)}</h2>
<p class="meta">Leave ${esc(d.startPlace.id === 'home' ? trip.home.name : d.startPlace.name)} at <b>${fmtClock(d.departLocal)}</b> · ${fmtDur(d.driveMin)} driving (${d.driveMiles.toFixed(0)} mi) · sunrise ${fmtClock(d.sunrise)}, sunset ${fmtClock(d.sunset)} · est. spend ${usd(tot)}</p>
<table><thead><tr><th>Arrive</th><th>Stop</th><th>Time</th><th>Cost (est.)</th><th>Parking</th></tr></thead><tbody>${rows}
<tr><td class="t">${d.endRough ? '~' : ''}${fmtClock(d.endArrive)}</td><td colspan="4"><b>${d.endPlace.id === 'home' ? 'Arrive home' : 'Overnight: ' + esc(d.endPlace.name)}</b>${d.endPlace.lodging ? ` · ${usd(d.costs.lodging)} est. incl. tax` : ''}</td></tr></tbody></table>
${d.day.notes ? `<p class="n">Notes: ${esc(d.day.notes)}</p>` : ''}</section>`
}

export function printableHtml(trip: Trip, scheds: DaySched[], budget: Budget): string {
  // tags are split so the bundle never contains a literal document skeleton
  const LT = String.fromCharCode(60)
  const DOC = `${LT}!doctype html>${LT}html>${LT}head>`
  return `${DOC}<meta charset="utf-8"><title>${esc(trip.name)} itinerary</title><style>
body{font:13px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;color:#111;margin:24px;max-width:960px}
h1{font-size:24px;margin:0 0 4px}h2{font-size:16px;margin:0 0 4px;border-bottom:2px solid #215442;padding-bottom:3px}
.meta{color:#444;margin:4px 0 8px}.day{break-inside:avoid;margin:0 0 22px}table{border-collapse:collapse;width:100%}
th,td{border-bottom:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}th{font-size:11px;text-transform:uppercase;color:#555}
.t{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600}td:nth-child(3){white-space:nowrap}.n{color:#555;font-size:12px}.w{color:#9b2c1f;font-size:12px}
.b td:last-child{text-align:right;font-variant-numeric:tabular-nums}</style>${LT}/head>${LT}body>
<h1>${esc(trip.name)} — ${esc(trip.destination)}</h1>
<p class="meta">${fmtDate(scheds[0].date, { month: 'long', day: 'numeric', year: 'numeric' })} – ${fmtDate(scheds[scheds.length - 1].date, { month: 'long', day: 'numeric', year: 'numeric' })}${trip.datesConfirmed ? '' : ' (placeholder dates)'} · Planned ${usd(budget.planned)} of ${usd(trip.settings.budget)} · All prices are estimates.</p>
${scheds.map((d) => dayHtml(d, trip)).join('')}
<section class="day"><h2>Budget (estimates)</h2><table class="b"><tbody>${budget.lines.map((l) => `<tr><td>${l.label}</td><td>${usd(l.amount)}</td></tr>`).join('')}<tr><td><b>Total planned</b></td><td><b>${usd(budget.planned)}</b></td></tr><tr><td>Remaining</td><td>${usd(budget.remaining)}</td></tr></tbody></table></section>
<p class="n">Routes: OSRM / © OpenStreetMap contributors. Confirm road and trail status at nps.gov/grsm before departure.</p>
${LT}/body>${LT}/html>`
}

export function PrintView() {
  const { trip, scheds, budget } = useTrip()
  const [msg, setMsg] = useState('')
  const frame = useRef<HTMLIFrameElement>(null)
  const html = printableHtml(trip, scheds, budget)
  return (
    <div className="flex flex-col gap-4">
      <div className="no-print flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-3">
        <Button variant="primary" onClick={() => { try { frame.current?.contentWindow?.print() } catch { window.print() } setMsg("If no print dialog opened, this viewer blocks printing: download the printable file and print it from your browser.") }}>Print</Button>
        <Button onClick={async () => { const r = await saveFile('mountain-trip-itinerary.html', html, 'text/html'); setMsg(r === 'declined' ? 'Download cancelled.' : r === 'failed' ? 'Download blocked here.' : 'Saved mountain-trip-itinerary.html. Open it and print.') }}>Download printable file</Button>
        <span role="status" className="text-[13px] text-muted">{msg}</span>
      </div>
      <div className="overflow-hidden rounded-lg border border-line bg-white">
        <iframe ref={frame} title="Printable itinerary preview" srcDoc={html} className="h-[75vh] w-full" sandbox="allow-same-origin allow-modals" />
      </div>
    </div>
  )
}
