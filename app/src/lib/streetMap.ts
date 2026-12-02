import L from 'leaflet'
import { FileSource, PMTiles } from 'pmtiles'
import { leafletLayer } from 'protomaps-leaflet'
import { MAP_PACKS, savedAsset } from './offline'

// This Leaflet plugin expects the host's Leaflet instance on window.
Object.assign(globalThis, { L })

export async function offlineStreetLayer(): Promise<L.LayerGroup> {
  const group = L.layerGroup()
  for (const pack of [...MAP_PACKS].reverse()) {
    const response = await savedAsset(pack)
    if (!response) continue
    const file = new File([await response.blob()], pack.path)
    const source = new PMTiles(new FileSource(file))
    // Validate before displaying: a corrupt pack must leave the terrain fallback usable.
    await source.getHeader()
    const layer = leafletLayer({
      url: source, flavor: 'light', lang: 'en', maxDataZoom: pack.maxZoom,
      bounds: pack.bounds, noWrap: true, maxZoom: 16, className: `offline-street-tiles offline-${pack.id}`,
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      attribution: 'Offline streets: Protomaps · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    })
    // Missing corridor tiles must not obscure another downloaded pack.
    layer.backgroundColor = undefined
    group.addLayer(layer as unknown as L.GridLayer)
  }
  return group
}
