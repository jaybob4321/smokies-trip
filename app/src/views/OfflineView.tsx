import { useEffect } from 'react'
import { Badge, Button, Section } from '../components/ui'
import { cancelDownload, checkDownloads, downloadOffline, removeMap, useOffline } from '../lib/offline'

export function OfflineView() {
  const status = useOffline()
  useEffect(() => { void checkDownloads() }, [])
  const ready = status.appReady && status.mapReady
  return <div className="mx-auto grid max-w-3xl gap-4">
    <Section eyebrow="No service needed" title="Take your trip offline">
      <div className="flex flex-wrap gap-2">
        <Badge tone={ready ? 'ok' : 'warn'}>{ready ? 'Ready for offline use' : 'Download before you leave'}</Badge>
        <Badge>{status.online ? 'Connection available' : 'Device is offline'}</Badge>
      </div>
      <p className="mt-3">Save the planner and a street map of the Smokies on this phone. Use Wi-Fi, keep this screen open, and allow about 21 MB of free space.</p>
      <ul className="my-3 list-disc space-y-2 pl-5 text-sm">
        <li><b>Planner:</b> {status.appReady ? 'Saved for reopening without service.' : 'Not saved yet.'} Itinerary, budget, checklist, stop details, terrain, bundled routes and trails.</li>
        <li><b>Street map:</b> {status.mapReady ? 'Downloaded and verified.' : '16.4 MB download.'} Park and nearby towns: Gatlinburg, Pigeon Forge, Townsend, Cherokee, Bryson City, Maggie Valley and Cataloochee. Zoom in to see streets and road names.</li>
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={status.busy || !status.online} onClick={() => { void downloadOffline() }}>{status.busy ? `Saving… ${status.progress}%` : ready ? 'Check offline download' : 'Download planner + street map'}</Button>
        {status.busy && <Button onClick={cancelDownload}>Cancel download</Button>}
        {status.mapReady && !status.busy && <Button onClick={() => { void removeMap() }}>Remove street download</Button>}
      </div>
      {status.busy && <progress className="mt-3 w-full" aria-label="Street map download" max={100} value={status.progress} />}
      <p role="status" aria-live="polite" className="mt-3 text-sm">{status.error || (ready ? 'Your saved map is available under Streets on the Overview and Day by day maps.' : 'The ready indicator appears only after the app is saved and the complete map has been verified.')}</p>
      {ready && <p className="mt-2 text-xs text-muted">{status.persistent ? 'Persistent storage was granted.' : 'Your browser may remove downloads if storage runs low or website data is cleared.'} Recheck here before departure. Removing the street download keeps your itinerary and checklist.</p>}
    </Section>
    <Section title="Set up your iPhone">
      <ol className="list-decimal space-y-3 pl-5 text-sm">
        <li>In Safari, tap Share → Add to Home Screen → Add. Choose Open as Web App if offered.</li>
        <li><b>Open the new Home Screen icon</b> and download here. Make your edits or import your plan in that copy; saved plans can be separate from Safari or another device.</li>
        <li>Choose <b>Streets</b> on a map. Use <b>Show downloaded area</b> to view the park.</li>
        <li>Turn on airplane mode and turn Wi-Fi off. Close and reopen the app. Check every tab, zoom the street map, and make sure checklist edits survive reopening.</li>
        <li>Use <a className="underline" href="#controls">Trip controls</a> to export a backup. Save the <a className="underline" href="#print">print itinerary</a> as a PDF and keep reservation screenshots in Files or Photos.</li>
      </ol>
    </Section>
    <Section title="What still needs a connection?">
      <p className="text-sm">Satellite imagery, streets outside the downloaded region, address searches, new custom road routes, booking links and live updates need service. A saved forecast is dated and may be out of date. Existing bundled road routes and trails stay available.</p>
      <p className="mt-3 text-sm">This is a street map, not photographic Google Street View or spoken navigation. Download the surrounding area in Google Maps or Apple Maps separately for turn-by-turn driving. Those downloads do not appear inside this planner.</p>
      <p className="mt-3 text-xs text-muted">Street data: Protomaps / © OpenStreetMap contributors, December 1, 2026 extract. Coverage: 35.25–35.95° N, 84.15–82.85° W; map detail through zoom 14, enlarged up to zoom 16. Roads and trails can change; map coverage does not confirm access.</p>
    </Section>
  </div>
}
