import { useEffect } from 'react'
import { Badge, Button, Section } from '../components/ui'
import { RouteDownloads } from '../components/RouteDownloads'
import { SavedDocuments } from '../components/SavedDocuments'
import { ASSETS, GUIDES, MAP_PACKS, cancelDownload, checkDownloads, downloadOffline, removeAsset, useOffline } from '../lib/offline'

export function OfflineView() {
  const status = useOffline()
  useEffect(() => { void checkDownloads() }, [])
  const ready = status.appReady && ASSETS.every((a) => status.savedIds.includes(a.id))
  const totalMB = (ASSETS.reduce((n, a) => n + a.bytes, 0) / 1e6).toFixed(1)
  return <div className="mx-auto grid max-w-3xl gap-4">
    <Section eyebrow="No service needed" title="Take your whole trip offline">
      <div className="flex flex-wrap gap-2">
        <Badge tone={ready ? 'ok' : 'warn'}>{ready ? 'Ready for offline use' : 'More downloads available'}</Badge>
        <Badge>{status.online ? 'Device reports online' : 'Device is offline'}</Badge>
      </div>
      <p className="mt-3">Save the planner, streets for both driving days, the Smokies, and official park guides. All map and guide downloads total {totalMB} MB. Use Wi-Fi, keep this screen open, and allow at least 150 MB free plus space for your personal files.</p>
      <p className="my-3 text-sm"><b>Planner:</b> {status.appReady ? 'Saved for reopening without service.' : 'Not saved yet.'} Your itinerary, budget, checklist, saved edits, terrain and original road/trail routes stay available.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={status.busy || !status.online} onClick={() => { void downloadOffline() }}>{status.busy ? `Saving… ${status.progress}%` : ready ? 'Check all downloads' : 'Download all maps + park guides'}</Button>
        <Button disabled={status.busy || !status.online} onClick={() => { void downloadOffline(GUIDES.map((g) => g.id)) }}>Download park guides only</Button>
        {status.busy && <Button onClick={cancelDownload}>Cancel download</Button>}
      </div>
      {status.busy && <><progress className="mt-3 w-full" aria-label="Offline download" max={100} value={status.progress} /><p className="mt-1 text-sm">{status.downloading}</p></>}
      <p role="status" aria-live="polite" className="mt-3 text-sm">{status.error || (ready ? 'All three street packs and six official guides are saved and verified on this device.' : `${status.savedIds.length} of ${ASSETS.length} download files saved. Existing verified files are reused when you download again.`)}</p>
      <p className="mt-2 text-xs text-muted">{status.persistent ? 'Persistent storage was granted.' : 'Your browser may remove downloads if storage runs low or website data is cleared.'} Recheck here before departure.</p>
    </Section>
    <Section title="Street-map downloads">
      <div className="grid gap-3">{MAP_PACKS.map((pack) => {
        const saved = status.savedIds.includes(pack.id)
        return <div key={pack.id} data-map-pack={pack.id} className="rounded border border-line p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{pack.title}</h3><Badge tone={saved ? 'ok' : 'warn'}>{saved ? 'Downloaded and verified' : `${(pack.bytes / 1e6).toFixed(1)} MB`}</Badge></div>
          <p className="my-2 text-sm">{pack.description}</p>
          <div className="flex flex-wrap gap-2"><Button size="sm" disabled={status.busy || !status.online} onClick={() => { void downloadOffline([pack.id]) }}>{saved ? 'Check map download' : 'Download this map'}</Button>{saved && <Button size="sm" disabled={status.busy} onClick={() => { void removeAsset(pack) }}>Remove this map</Button>}</div>
        </div>
      })}</div>
      <p className="mt-3 text-xs text-muted">These are corridors around the planned driving routes, not entire states. Large detours outside the corridors need service. Choose Streets on either map; the saved packs work together. Park detail is native zoom 14, driving corridors zoom 13, enlarged up to zoom 16. Street data: Protomaps / © OpenStreetMap contributors, December 1, 2026 extract.</p>
    </Section>
    <RouteDownloads />
    <SavedDocuments />
    <Section title="Set up your iPhone">
      <ol className="list-decimal space-y-3 pl-5 text-sm">
        <li>In Safari, tap Share → Add to Home Screen → Add. Choose Open as Web App if offered.</li>
        <li><b>Open the Home Screen icon</b> and download here. Make your edits or import your plan in that copy; saved plans and downloads can be separate from Safari or another device.</li>
        <li>After changing stops, tap <b>Prepare my current itinerary routes</b>. Save any extra routes you may want, in both directions.</li>
        <li>Add reservation PDFs or screenshots above. Use <a className="underline" href="#controls">Trip controls</a> to export your trip, and <a className="underline" href="#print">Print & export</a> for a printable itinerary.</li>
        <li>Turn on airplane mode and turn Wi-Fi off. Close and reopen the app. Check Streets on Days 1 and 8, open your saved PDFs and reservations, and test a checklist edit.</li>
      </ol>
    </Section>
    <Section title="What still needs a connection?">
      <p className="text-sm">Satellite imagery, streets outside downloaded coverage, address searches, calculating unsaved routes, booking links and live updates need service. A saved forecast is dated and may be out of date. Downloads cannot report new closures.</p>
      <p className="mt-3 text-sm">This is a street map, not photographic Google Street View or spoken navigation. Download the surrounding area in Google Maps or Apple Maps separately for turn-by-turn driving. Those downloads do not appear inside this planner.</p>
    </Section>
  </div>
}
