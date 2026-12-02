import L from 'leaflet'
import { FileSource, PMTiles } from 'pmtiles'
import { leafletLayer } from 'protomaps-leaflet'
import { MAP_PACK, savedMap } from './offline'

// This Leaflet plugin expects the host's Leaflet instance on window.
Object.assign(globalThis, { L })

export async function offlineStreetLayer(): Promise<L.GridLayer | undefined> {
  const response = await savedMap()
  if (!response) return
  const file = new File([await response.blob()], 'smokies-streets.pmtiles')
  const source = new PMTiles(new FileSource(file))
  // Validate before displaying: a corrupt pack must leave the terrain fallback usable.
  await source.getHeader()
  return leafletLayer({
    url: source, flavor: 'light', lang: 'en', maxDataZoom: 14,
    bounds: MAP_PACK.bounds, noWrap: true, maxZoom: 16, className: 'offline-street-tiles',
    devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    attribution: 'Offline streets: Protomaps · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
  }) as unknown as L.GridLayer
}
