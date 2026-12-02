import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import terrain from '../data/geo/terrain.json'
import { imageTiles, type ImageTileLayer, type SourceImage } from './imageTiles'
import park from '../data/geo/park.json'
import states from '../data/geo/states.json'
import type { LatLng } from '../types'
import type { DaySched, SchedStop } from '../lib/schedule'
import { cumulative, pointAt, bearing, mi } from '../lib/geo'
import { fmtClock, fmtDur, fmtDate } from '../lib/time'
import { SOURCE_LABEL } from '../lib/routing'
import { useTrip } from '../state/store'
import { Badge, Button, Icon } from './ui'
import { usd } from '../lib/budget'
import { MAP_PACK, MAP_PACKS, useOffline } from '../lib/offline'
import { offlineStreetLayer } from '../lib/streetMap'

// Inside the claude.ai viewer, map tiles from other websites are always blocked, so the online street map is hidden there.
const IN_CLAUDE_VIEWER = typeof window !== 'undefined' && typeof (window as unknown as { claude?: { use?: unknown } }).claude?.use === 'function'

export const DAY_COLORS = ['#c4622d', '#3f6fa8', '#2f8a5f', '#8c5aa8', '#b3891c', '#2f8f9d', '#b0475e', '#6a7f2c', '#7a5c3e', '#4b5fbf', '#a0522d', '#3a7d44', '#9b4f96', '#5d6d7e']

const TOWNS: [string, number, number, boolean][] = [
  ['New Orleans', 29.951, -90.071, true], ['Jackson', 32.299, -90.185, true], ['Mobile', 30.695, -88.04, true], ['Hattiesburg', 31.327, -89.29, true],
  ['Birmingham', 33.52, -86.8, true], ['Montgomery', 32.377, -86.3, true], ['Atlanta', 33.749, -84.388, true], ['Chattanooga', 35.045, -85.31, true],
  ['Nashville', 36.163, -86.78, true], ['Knoxville', 35.96, -83.92, true], ['Asheville', 35.595, -82.551, true],
  ['Gatlinburg', 35.714, -83.51, false], ['Pigeon Forge', 35.788, -83.554, false], ['Sevierville', 35.868, -83.562, false], ['Townsend', 35.675, -83.756, false],
  ['Cherokee', 35.477, -83.319, false], ['Bryson City', 35.431, -83.447, false], ['Maryville', 35.756, -83.97, false], ['Waynesville', 35.489, -82.989, false],
]

type Seg = { kind: 'drive' | 'walk' | 'dwell'; coords: LatLng[]; cum: number[]; total: number; stop: number; secs: number; label: string }

function buildTrack(d: DaySched): Seg[] {
  const segs: Seg[] = []
  const push = (kind: Seg['kind'], coords: LatLng[], stop: number, label: string) => {
    const cum = cumulative(coords)
    const total = cum[cum.length - 1] || 0
    const km = total / 1000
    const secs = kind === 'drive' ? Math.min(9, Math.max(2, 1.6 + km / 22)) : kind === 'walk' ? Math.min(6, Math.max(2.5, 2 + km * 0.9)) : 2.6
    segs.push({ kind, coords, cum, total, stop, secs, label })
  }
  d.stops.forEach((s, i) => {
    if (s.legIn.distM > 80) push('drive', s.legIn.coords, i, `Driving to ${s.place.name}`)
    if (s.trail) {
      const c = s.trail.coords
      push('walk', [...c, ...c.slice().reverse()], i, `Hiking — ${s.place.name}`)
    }
    push('dwell', [[s.ep.ll[0], s.ep.ll[1]]], i, s.place.name)
  })
  if (d.endLeg.distM > 80) push('drive', d.endLeg.coords, d.stops.length, `Driving to ${d.endPlace.name}`)
  push('dwell', [[d.endEp.ll[0], d.endEp.ll[1]]], d.stops.length, d.endPlace.name)
  return segs
}

const BED = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/></svg>'
const HOUSE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 4l9 7M5 10v10h14V10"/></svg>'
const pinHtml = (label: string, color: string, size: number, lodge = false, active = false) =>
  `<div class="pin ${lodge ? 'pin-lodge' : ''} ${active ? 'pin-active' : ''}" style="width:${size}px;height:${size}px;background:${color}">${label}</div>`

const vehicleSvg = (kind: 'drive' | 'walk' | 'dwell', rot: number) => {
  if (kind === 'walk')
    return `<svg class="vehicle" width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#5f8034" stroke="#fff" stroke-width="2.5"/><g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="8.5" r="1.6" fill="#fff"/><path d="m12.5 23 2.5-6 2.5 2.5v3.5M10.5 15l2.5-4 3.5 1.5 2.5 3.5M13 11l-1.6 5"/></g></svg>`
  return `<svg class="vehicle" width="34" height="34" viewBox="0 0 34 34" style="transform:rotate(${rot}deg)"><circle cx="17" cy="17" r="15" fill="#bf5a26" stroke="#fff" stroke-width="2.5"/><path d="M17 7l6 15-6-3.5-6 3.5z" fill="#fff"/></svg>`
}

function stopColor(s: SchedStop): string {
  if (s.place.category === 'hike') return '#5f8034'
  if (s.place.category === 'food') return '#a0632b'
  if (s.place.category === 'roadstop') return '#5b6b75'
  if (s.place.category === 'paid') return '#8c5aa8'
  return '#3f6fa8'
}

export function MapPanel({ height = 520, compact = false }: { height?: number | string; compact?: boolean }) {
  const offline = useOffline()
  const savedMapIds = MAP_PACKS.filter((p) => offline.savedIds.includes(p.id)).map((p) => p.id).join(',')
  const { scheds, selectedDay, setSelectedDay, focusStop, setFocusStop, trip } = useTrip()
  const el = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const routeLayer = useRef<L.LayerGroup | null>(null)
  const doneLayer = useRef<L.LayerGroup | null>(null)
  const liveLine = useRef<L.Polyline | null>(null)
  const vehicle = useRef<L.Marker | null>(null)
  const streets = useRef<L.LayerGroup | null>(null)
  const baseLayers = useRef<{ terrain: ImageTileLayer; states: L.GeoJSON; park: L.GeoJSON } | null>(null)
  const boundsRef = useRef<L.LatLngBounds | null>(null)
  type Base = 'terrain' | 'streets' | 'satellite'
  const [base, setBaseRaw] = useState<Base>(() => { if (IN_CLAUDE_VIEWER) return 'terrain'; try { const v = localStorage.getItem('smokies-map-base'); return v === 'streets' || v === 'satellite' ? v : 'terrain' } catch { return 'terrain' } })
  const setBase = (b: Base) => { setBaseRaw(b); try { localStorage.setItem('smokies-map-base', b) } catch { /* ignore */ } }
  const [tileError, setTileError] = useState(false)

  // animation state (refs so the RAF loop does not re-render every frame)
  const segIdx = useRef(0)
  const segT = useRef(0)
  const playingRef = useRef(false)
  const speedRef = useRef(1)
  const followRef = useRef(true)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [follow, setFollow] = useState(true)
  const [status, setStatus] = useState<{ seg: number; done: boolean }>({ seg: 0, done: false })

  const day = selectedDay === 'all' ? null : scheds[selectedDay]
  const track = useMemo(() => (day ? buildTrack(day) : []), [day])
  const trackRef = useRef(track)
  trackRef.current = track
  const trackSig = useMemo(() => track.map((s) => s.kind + s.coords.length + ':' + s.total.toFixed(0)).join('|'), [track])

  // ---------- map init ----------
  useEffect(() => {
    if (!el.current || mapRef.current) return
    // Avoid Leaflet's delayed CSS zoom callback firing after a tab unmounts the map.
    const map = L.map(el.current, { zoomAnimation: false, zoomControl: true, attributionControl: true, minZoom: 5, maxZoom: 16, zoomSnap: 0.25, wheelPxPerZoomLevel: 90 })
    mapRef.current = map
    map.attributionControl.setPrefix(false)
    map.attributionControl.addAttribution('Terrain: AWS Terrain Tiles · Roads & trails: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> via OSRM')
    type Img = { bounds: [[number, number], [number, number]]; url: string }
    // bundled base imagery sits in its own pane BELOW the tile pane, so online tiles (when they load) draw on top
    map.createPane('basemap').style.zIndex = '150'
    const t = terrain as { wide: Img; mid: Img; region: Img }
    const terrainSrc: SourceImage[] = [t.wide, t.mid, t.region]
    const terrainTiles = imageTiles(terrainSrc, { pane: 'basemap', className: 'terrain-grid', keepBuffer: 1, updateWhenZooming: false, maxZoom: 18 }).addTo(map)
    const statesLayer = L.geoJSON(states as GeoJSON.GeoJsonObject, { interactive: false, style: { color: '#55635c', weight: 1.1, opacity: 0.55, fill: false, dashArray: '4 3' } }).addTo(map)
    const parkLayer = L.geoJSON(park as GeoJSON.GeoJsonObject, { interactive: false, style: { color: '#2b6b4f', weight: 1.6, opacity: 0.9, fillColor: '#2b6b4f', fillOpacity: 0.08 } }).addTo(map)
    baseLayers.current = { terrain: terrainTiles, states: statesLayer, park: parkLayer }
    for (const [name, lat, lon, major] of TOWNS) {
      L.marker([lat, lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: `<div class="town-label ${major ? '' : 'town-minor'}">${name}</div>`, iconSize: [0, 0], iconAnchor: [-6, 8] }) }).addTo(map)
    }
    routeLayer.current = L.layerGroup().addTo(map)
    doneLayer.current = L.layerGroup().addTo(map)
    const setZoomClass = () => el.current?.classList.toggle('zoom-low', map.getZoom() < 9)
    map.on('zoomend', setZoomClass)
    map.fitBounds([[29.6, -90.6], [36.2, -82.6]])
    setZoomClass()
    return () => { map.stop(); baseLayers.current?.terrain.dispose(); map.remove(); mapRef.current = null }
  }, [])

  // Draw the downloaded street pack from local storage; online tiles fill areas outside it.
  useEffect(() => {
    const map = mapRef.current, bl = baseLayers.current
    if (!map || !bl) return
    const sat = base === 'satellite'
    el.current?.classList.toggle('streets-mode', base === 'streets')
    el.current?.classList.toggle('sat-mode', sat)
    bl.states.setStyle(sat ? { color: '#ffffff', opacity: 0.5 } : { color: '#55635c', opacity: 0.55 })
    bl.park.setStyle(sat ? { color: '#b8f0cf', opacity: 0.95, fillOpacity: 0 } : { color: '#2b6b4f', opacity: 0.9, fillOpacity: 0.08 })
    if (streets.current) { streets.current.remove(); streets.current = null }
    setTileError(false)
    if (base === 'terrain') return
    let canceled = false
    const group = L.layerGroup().addTo(map)
    streets.current = group
    let errors = 0
    const layer = sat
      ? L.tileLayer('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2023_3857/default/g/{z}/{y}/{x}.jpg', {
          maxNativeZoom: 15, maxZoom: 18, className: 'sat-tiles',
          attribution: 'Satellite: <a href="https://s2maps.eu" target="_blank" rel="noreferrer">Sentinel-2 cloudless 2023</a> by EOX (contains modified Copernicus Sentinel data 2023), CC BY-NC-SA 4.0',
        })
      : L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'street-tiles', attribution: '© OpenStreetMap contributors' })
    layer.on('tileerror', () => { errors++; if (errors > 3 && (sat || !savedMapIds)) setTileError(true) })
    layer.on('tileload', () => setTileError(false))
    if (offline.online) group.addLayer(layer)
    else if (sat || !savedMapIds) setTileError(true)
    if (!sat && savedMapIds) {
      void offlineStreetLayer().then((saved) => {
        if (!canceled && saved) { group.addLayer(saved); setTileError(false) }
      }).catch(() => { if (!canceled) setTileError(true) })
    }
    return () => { canceled = true; group.remove() }
  }, [base, savedMapIds, offline.online])

  // ---------- draw routes & markers ----------
  useEffect(() => {
    const map = mapRef.current, layer = routeLayer.current
    if (!map || !layer) return
    layer.clearLayers()
    const bounds = L.latLngBounds([])
    const list = selectedDay === 'all' ? scheds : day ? [day] : []
    const drawLeg = (coords: LatLng[], source: string, color: string, weight: number) => {
      if (coords.length < 2) return
      const dashed = source === 'matrix' ? '8 7' : source === 'straight' ? '2 7' : undefined
      if (!dashed) L.polyline(coords, { color: '#ffffff', weight: weight + 3, opacity: 0.75, interactive: false }).addTo(layer)
      L.polyline(coords, { color: source === 'straight' ? '#7a7f7c' : color, weight, opacity: 0.95, dashArray: dashed, lineCap: 'round' })
        .bindTooltip(SOURCE_LABEL[source as keyof typeof SOURCE_LABEL] ?? '', { sticky: true })
        .addTo(layer)
      coords.forEach((c) => bounds.extend(c))
    }
    for (const d of list) {
      const color = selectedDay === 'all' ? DAY_COLORS[d.index % DAY_COLORS.length] : '#3f6fa8'
      d.stops.forEach((s) => drawLeg(s.legIn.coords, s.legIn.source, color, selectedDay === 'all' ? 3.5 : 4.5))
      drawLeg(d.endLeg.coords, d.endLeg.source, color, selectedDay === 'all' ? 3.5 : 4.5)
      d.stops.forEach((s) => {
        if (s.trail) {
          L.polyline(s.trail.coords, { color: '#ffffff', weight: 6, opacity: 0.7, interactive: false }).addTo(layer)
          L.polyline(s.trail.coords, { color: '#4f7a22', weight: 3.5, dashArray: '1 6', lineCap: 'round', opacity: 1 })
            .bindTooltip(`Trail: ${s.place.name} — ${s.place.hike?.miRT} mi round trip (published)`, { sticky: true }).addTo(layer)
          s.trail.coords.forEach((c) => bounds.extend(c))
        }
      })
      // markers
      if (selectedDay !== 'all') {
        const start = L.marker(d.startEp.ll, { icon: L.divIcon({ className: '', html: pinHtml(d.index === 0 ? HOUSE : BED, '#26332e', 24, true), iconSize: [24, 24], iconAnchor: [12, 12] }), zIndexOffset: 500 })
        start.bindPopup(`<b>Start: ${d.startPlace.name}</b><br/>Depart ${fmtClock(d.departLocal)}`).addTo(layer)
      }
      d.stops.forEach((s, i) => {
        const active = focusStop === s.stop.uid
        const size = selectedDay === 'all' ? 18 : active ? 30 : 25
        const label = selectedDay === 'all' ? '' : String(i + 1)
        const m = L.marker(s.ep.ll, { icon: L.divIcon({ className: '', html: pinHtml(label, selectedDay === 'all' ? DAY_COLORS[d.index % DAY_COLORS.length] : stopColor(s), size, false, active), iconSize: [size, size], iconAnchor: [size / 2, size / 2] }), zIndexOffset: active ? 1000 : 600, riseOnHover: true })
        m.bindPopup(`<div style="min-width:180px"><div style="font-weight:700">${selectedDay === 'all' ? `Day ${d.index + 1} · ` : `${i + 1}. `}${s.place.name}</div><div>${s.rough ? '~' : ''}${fmtClock(s.arrive)} – ${fmtClock(s.depart)} · ${fmtDur(s.stop.durationMin)}</div>${s.place.hike ? `<div>${s.place.hike.miRT} mi RT · ${s.place.hike.difficulty}</div>` : ''}<div style="opacity:.75">${s.stop.cost ? usd(s.stop.cost) + ' est.' : 'Free'}</div></div>`)
        m.on('click', () => { if (selectedDay === 'all') setSelectedDay(d.index); setFocusStop(s.stop.uid) })
        m.addTo(layer)
        bounds.extend(s.ep.ll)
      })
      const lodgeLabel = d.endPlace.id === 'home' ? HOUSE : selectedDay === 'all' ? String(d.index + 1) : BED
      const lm = L.marker(d.endEp.ll, { icon: L.divIcon({ className: '', html: pinHtml(lodgeLabel, '#26332e', selectedDay === 'all' ? 22 : 26, true), iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 700 })
      lm.bindPopup(`<b>${d.endPlace.id === 'home' ? 'Home' : 'Overnight'}: ${d.endPlace.name}</b><br/>Day ${d.index + 1} · arrive ${d.endRough ? '~' : ''}${fmtClock(d.endArrive)}`).addTo(layer)
      bounds.extend(d.endEp.ll)
    }
    boundsRef.current = bounds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheds, selectedDay, focusStop])

  // fit the view when the day (or its route) changes — not when a stop is merely focused
  const fitKey = selectedDay === 'all' ? 'all:' + scheds.map((d) => d.stops.length).join(',') : `${selectedDay}:${trackSig}`
  useEffect(() => {
    const map = mapRef.current, b = boundsRef.current
    if (map && b && b.isValid() && !playingRef.current) map.fitBounds(b, { padding: [30, 30], maxZoom: 13, animate: true })
  }, [fitKey])

  // fly to a focused stop
  useEffect(() => {
    const map = mapRef.current
    if (!map || !day || !focusStop || playingRef.current) return
    const s = day.stops.find((x) => x.stop.uid === focusStop)
    if (s) map.flyTo(s.ep.ll, Math.max(map.getZoom(), 12), { duration: 0.6 })
  }, [focusStop, day])

  // ---------- animation ----------
  const clearAnim = useCallback(() => {
    doneLayer.current?.clearLayers()
    liveLine.current = null
    if (vehicle.current) { vehicle.current.remove(); vehicle.current = null }
  }, [])

  const placeVehicle = useCallback((pos: LatLng, kind: Seg['kind'], rot: number) => {
    const map = mapRef.current
    if (!map) return
    const html = vehicleSvg(kind, rot)
    if (!vehicle.current) {
      vehicle.current = L.marker(pos, { icon: L.divIcon({ className: '', html, iconSize: [34, 34], iconAnchor: [17, 17] }), zIndexOffset: 3000, interactive: false }).addTo(map)
    } else {
      vehicle.current.setLatLng(pos)
      const iconEl = vehicle.current.getElement()
      if (iconEl && iconEl.dataset.k !== kind + Math.round(rot / 5)) { iconEl.innerHTML = html; iconEl.dataset.k = kind + Math.round(rot / 5) }
    }
  }, [])

  const startSegment = useCallback((i: number) => {
    const map = mapRef.current, seg = trackRef.current[i]
    if (!map || !seg) return
    liveLine.current = null
    if (seg.kind !== 'dwell') {
      liveLine.current = L.polyline([seg.coords[0]], { color: seg.kind === 'walk' ? '#4f7a22' : '#bf5a26', weight: seg.kind === 'walk' ? 4 : 6, opacity: 0.95, lineCap: 'round' }).addTo(doneLayer.current!)
      if (followRef.current) {
        const b = L.latLngBounds(seg.coords)
        map.flyToBounds(b, { padding: [50, 50], maxZoom: seg.kind === 'walk' ? 14 : 12.5, duration: 0.7 })
      }
    } else if (followRef.current) {
      const [la, lo] = seg.coords[0]
      const inMountains = la > 35.3 && la < 36 && lo > -84.2 && lo < -82.9
      map.flyTo(seg.coords[0], inMountains ? Math.max(map.getZoom(), 12) : Math.min(Math.max(map.getZoom(), 8), 9), { duration: 0.5 })
    }
    setStatus({ seg: i, done: false })
  }, [])

  const renderFrame = useCallback(() => {
    const seg = trackRef.current[segIdx.current]
    if (!seg) return
    const d = seg.total * Math.min(1, segT.current)
    const { pos, idx } = pointAt(seg.coords, seg.cum, d)
    const ahead = pointAt(seg.coords, seg.cum, Math.min(seg.total, d + Math.max(30, seg.total * 0.01))).pos
    const rot = seg.kind === 'drive' ? bearing(pos, ahead) : 0
    placeVehicle(pos, seg.kind, rot)
    if (liveLine.current && seg.kind !== 'dwell') liveLine.current.setLatLngs([...seg.coords.slice(0, idx + 1), pos])
    const map = mapRef.current
    if (map && followRef.current && playingRef.current && !map.getBounds().pad(-0.2).contains(pos)) map.panTo(pos, { animate: false })
  }, [placeVehicle])

  useEffect(() => {
    // reset whenever the day or its route changes
    playingRef.current = false; setPlaying(false)
    segIdx.current = 0; segT.current = 0
    clearAnim()
    setStatus({ seg: 0, done: false })
  }, [trackSig, selectedDay, clearAnim])

  useEffect(() => {
    let raf = 0, last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now
      if (playingRef.current) {
        const tr = trackRef.current
        const seg = tr[segIdx.current]
        if (seg) {
          segT.current += (dt * speedRef.current) / seg.secs
          renderFrame()
          if (segT.current >= 1) {
            if (segIdx.current < tr.length - 1) { segIdx.current++; segT.current = 0; startSegment(segIdx.current) }
            else { playingRef.current = false; setPlaying(false); setStatus({ seg: segIdx.current, done: true }) }
          }
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [renderFrame, startSegment])

  const play = () => {
    if (!track.length) return
    if (status.done) restart(true)
    else {
      if (segIdx.current === 0 && segT.current === 0) startSegment(0)
      playingRef.current = true; setPlaying(true)
    }
  }
  const pause = () => { playingRef.current = false; setPlaying(false) }
  const restart = (autoplay = playing) => {
    clearAnim(); segIdx.current = 0; segT.current = 0
    startSegment(0); renderFrame()
    playingRef.current = autoplay; setPlaying(autoplay)
  }
  const skip = () => {
    const tr = trackRef.current
    if (!tr.length) return
    if (segIdx.current === 0 && segT.current === 0 && !vehicle.current) startSegment(0)
    // finish the current segment and everything up to the next dwell (arrival at the next destination)
    let i = segIdx.current
    if (tr[i].kind === 'dwell') i++
    while (i < tr.length && tr[i].kind !== 'dwell') {
      if (i !== segIdx.current) startSegment(i)
      segIdx.current = i; segT.current = 1; renderFrame(); i++
    }
    if (i < tr.length) { segIdx.current = i; segT.current = 0; startSegment(i); renderFrame() }
    else setStatus({ seg: tr.length - 1, done: true })
  }

  useEffect(() => { speedRef.current = speed }, [speed])
  useEffect(() => { followRef.current = follow }, [follow])

  const cur = track[status.seg]
  const curStop: SchedStop | null = day && cur && cur.stop < day.stops.length ? day.stops[cur.stop] : null
  const legForCur = cur && day ? (cur.stop < day.stops.length ? day.stops[cur.stop].legIn : day.endLeg) : null
  const driveMinForCur = cur && day ? (cur.stop < day.stops.length ? day.stops[cur.stop].driveMin : day.endDriveMin) : null
  const started = playing || status.seg > 0 || segT.current > 0

  return (
    <div className="relative flex flex-col overflow-hidden rounded-lg border border-line bg-surface">
      {/* controls */}
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <label className="sr-only" htmlFor="map-day">Day shown on map</label>
        <select id="map-day" value={selectedDay} onChange={(e) => setSelectedDay(e.target.value === 'all' ? 'all' : Number(e.target.value))} className="max-w-[46%] text-sm font-semibold">
          <option value="all">Whole trip</option>
          {scheds.map((d) => <option key={d.day.id} value={d.index}>Day {d.index + 1} · {fmtDate(d.date)}</option>)}
        </select>
        <div className="flex items-center gap-1">
          {playing
            ? <Button size="sm" variant="primary" onClick={pause} aria-label="Pause">{Icon.pause()}<span className="hidden sm:inline">Pause</span></Button>
            : <Button size="sm" variant="primary" onClick={play} disabled={!day} aria-label="Play">{Icon.play()}<span className="hidden sm:inline">{status.done ? 'Replay' : started ? 'Resume' : 'Play'}</span></Button>}
          <Button size="sm" onClick={() => restart()} disabled={!day} aria-label="Restart" title="Restart">{Icon.restart()}</Button>
          <Button size="sm" onClick={skip} disabled={!day} aria-label="Skip to next destination" title="Skip to next destination">{Icon.skip()}</Button>
        </div>
        <label className="sr-only" htmlFor="map-speed">Animation speed</label>
        <select id="map-speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="text-sm" title="Animation speed">
          {[0.5, 1, 2, 4, 8].map((s) => <option key={s} value={s}>{s}×</option>)}
        </select>
        <div className="ml-auto flex items-center gap-3 text-[13px]">
          <label className="flex items-center gap-1.5"><input id="map-follow" type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />Follow</label>
          {!IN_CLAUDE_VIEWER && <div className="inline-flex overflow-hidden rounded-md border border-line" role="group" aria-label="Map style">
            {([['terrain', 'Terrain'], ['streets', 'Streets'], ['satellite', 'Satellite']] as const).map(([id, label]) => (
              <button key={id} aria-pressed={base === id} onClick={() => setBase(id)}
                title={id === 'streets' ? 'Street map: downloaded Smokies region works offline' : id === 'satellite' ? 'Sentinel-2 satellite imagery (needs internet)' : 'Shaded relief (built in, works offline)'}
                className={'px-2 py-0.5 text-[12px] font-semibold ' + (base === id ? 'bg-ink text-surface' : 'bg-surface text-muted hover:bg-sunk')}>{label}</button>
            ))}
          </div>}
        </div>
      </div>

      {base === 'streets' && <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 text-xs">
        <span>{savedMapIds ? `Downloaded: ${MAP_PACKS.filter((p) => offline.savedIds.includes(p.id)).map((p) => p.title).join(' · ')}. Major detours outside coverage need service.` : 'Streets need service until you download a map.'}</span>
        {offline.mapReady && <Button size="sm" onClick={() => mapRef.current?.fitBounds(MAP_PACK.bounds)}>Show downloaded area</Button>}
        {MAP_PACKS.filter((p) => p.id !== 'park' && offline.savedIds.includes(p.id)).map((p) => <Button key={p.id} size="sm" onClick={() => mapRef.current?.fitBounds(p.bounds)}>Show {p.id === 'outbound' ? 'drive there' : 'drive home'}</Button>)}
        <a href="#offline" className="underline">Manage downloads</a>
      </div>}
      <div className="relative">
        <div ref={el} style={{ height }} className="w-full" />
        {/* now-playing card */}
        {day && (started || status.done) && cur && (
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[1000] sm:right-auto sm:max-w-[340px]">
            <div className="pointer-events-auto rounded-lg border border-line bg-surface/95 p-3 shadow-lg backdrop-blur">
              {cur.kind === 'drive' && (
                <>
                  <div className="eyebrow flex items-center gap-1.5 text-ember">{Icon.car()} Driving</div>
                  <div className="font-display text-lg font-semibold leading-tight">to {cur.stop < day.stops.length ? day.stops[cur.stop].place.name : day.endPlace.name}</div>
                  {legForCur && (
                    <div className="mt-1 text-[13px] text-muted tnum">
                      {legForCur.source === 'straight' ? `~${mi(legForCur.distM).toFixed(0)} mi straight-line · time unknown` : `${mi(legForCur.distM).toFixed(1)} mi · ${fmtDur(driveMinForCur)}`}
                      <div className="text-[11px]">{SOURCE_LABEL[legForCur.source]}</div>
                    </div>
                  )}
                </>
              )}
              {cur.kind === 'walk' && curStop && (
                <>
                  <div className="eyebrow flex items-center gap-1.5 text-moss">{Icon.boot()} On the trail</div>
                  <div className="font-display text-lg font-semibold leading-tight">{curStop.place.name}</div>
                  <div className="mt-1 text-[13px] text-muted">{curStop.place.hike?.miRT} mi round trip · {curStop.place.hike?.difficulty}{curStop.place.hike?.gainFt ? ` · ${curStop.place.hike.gainFt} ft gain` : ''}</div>
                </>
              )}
              {cur.kind === 'dwell' && (
                curStop ? (
                  <>
                    <div className="eyebrow">Stop {cur.stop + 1} of {day.stops.length} · {curStop.rough ? '~' : ''}{fmtClock(curStop.arrive)}</div>
                    <div className="font-display text-lg font-semibold leading-tight">{curStop.place.name}</div>
                    <p className="mt-1 text-[13px] leading-snug">{curStop.place.summary}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Badge>{fmtDur(curStop.stop.durationMin)}</Badge>
                      <Badge tone={curStop.stop.cost ? 'warn' : 'ok'}>{curStop.stop.cost ? usd(curStop.stop.cost * trip.settings.travelers) + ' est.' : 'Free'}</Badge>
                      {curStop.place.inPark && <Badge tone="haze">Park tag</Badge>}
                      {curStop.warnings.some((w) => w.level === 'bad') && <Badge tone="bad">Check closure</Badge>}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="eyebrow flex items-center gap-1.5">{Icon.bed()} {day.endPlace.id === 'home' ? 'Home' : 'Overnight'} · {day.endRough ? '~' : ''}{fmtClock(day.endArrive)}</div>
                    <div className="font-display text-lg font-semibold leading-tight">{day.endPlace.name}</div>
                    <div className="mt-1 text-[13px] text-muted tnum">Day total: {fmtDur(day.driveMin)} driving · {day.driveMiles.toFixed(0)} mi{day.hikeMiles ? ` · ${day.hikeMiles.toFixed(1)} mi on foot` : ''}</div>
                  </>
                )
              )}
            </div>
          </div>
        )}
        {!day && (
          <div className="pointer-events-none absolute left-14 top-3 z-[1000] rounded bg-surface/90 px-2 py-1 text-[13px] text-muted shadow">Pick a day to animate its route</div>
        )}
        {base !== 'terrain' && tileError && (
          <div className="absolute right-3 top-3 z-[1000] max-w-[240px] rounded bg-surface/95 px-2 py-1 text-[12px] text-warn shadow">{base === 'satellite' ? 'Satellite' : 'Street map'} can't load right now (no internet?). Showing the built-in terrain map instead.</div>
        )}
      </div>
      {!compact && (
        <div className="no-print flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-3 py-2 text-[12px] text-muted">
          <span className="flex items-center gap-1.5"><span className="inline-block h-1 w-6 rounded bg-[#3f6fa8]" />Road route</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-6 border-t-[3px] border-dotted border-[#4f7a22]" />Hiking trail</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-6 border-t-[3px] border-dashed border-[#3f6fa8]" />Road shape not stored</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-6 border-t-[3px] border-dotted border-[#7a7f7c]" />No route data</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm border border-[#2b6b4f] bg-[#2b6b4f]/20" />National park</span>
        </div>
      )}
    </div>
  )
}
