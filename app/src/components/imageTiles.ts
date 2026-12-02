import L from 'leaflet'

/*
 * Draws large bundled images (terrain shading) as normal 256-px map tiles.
 *
 * Leaflet's ImageOverlay stretches one <img> to the full map size, which at high zoom becomes an element
 * hundreds of thousands of pixels wide. Phones and in-app browsers run out of graphics memory and reload
 * the page. Tiles keep only what is on screen.
 *
 * Source images are equirectangular (linear in lat/lon), map tiles are Web Mercator, so each tile is drawn
 * in thin horizontal strips to keep the geometry accurate.
 */

export interface SourceImage { url: string; bounds: [[number, number], [number, number]] }

interface Loaded { img: HTMLImageElement; s: number; w: number; n: number; e: number; ready: Promise<void> }

const STRIPS = 16

const ImageTiles = L.GridLayer.extend({
  initialize(this: L.GridLayer & { _src: Loaded[] }, sources: SourceImage[], options?: L.GridLayerOptions) {
    L.setOptions(this, options)
    this._src = sources.map((s) => {
      const img = new Image()
      img.decoding = 'async'
      const ready = new Promise<void>((res) => { img.onload = () => res(); img.onerror = () => res() })
      img.src = s.url
      return { img, s: s.bounds[0][0], w: s.bounds[0][1], n: s.bounds[1][0], e: s.bounds[1][1], ready }
    })
  },

  createTile(this: L.GridLayer & { _src: Loaded[]; _map: L.Map }, coords: L.Coords, done: L.DoneCallback) {
    const size = this.getTileSize()
    const canvas = document.createElement('canvas')
    canvas.width = size.x
    canvas.height = size.y
    const map = this._map
    const nwPx = coords.scaleBy(size)
    const nw = map.unproject(nwPx, coords.z)
    const se = map.unproject(nwPx.add(size), coords.z)
    const hits = this._src.filter((src) => !(se.lat > src.n || nw.lat < src.s || nw.lng > src.e || se.lng < src.w))
    if (!hits.length) { setTimeout(() => done(undefined, canvas), 0); return canvas }

    Promise.all(hits.map((h) => h.ready)).then(() => {
      const ctx = canvas.getContext('2d')
      if (!ctx) { done(undefined, canvas); return }
      ctx.imageSmoothingQuality = 'high'
      for (const src of hits) { // low-res first, sharper layers drawn on top
        const iw = src.img.naturalWidth, ih = src.img.naturalHeight
        if (!iw || !ih) continue
        const lon0 = Math.max(nw.lng, src.w), lon1 = Math.min(se.lng, src.e)
        if (lon1 <= lon0) continue
        const dx0 = map.project(L.latLng(nw.lat, lon0), coords.z).x - nwPx.x
        const dx1 = map.project(L.latLng(nw.lat, lon1), coords.z).x - nwPx.x
        const sx = ((lon0 - src.w) / (src.e - src.w)) * iw
        const sw = ((lon1 - lon0) / (src.e - src.w)) * iw
        const stripH = size.y / STRIPS
        for (let k = 0; k < STRIPS; k++) {
          const y0 = k * stripH, y1 = y0 + stripH
          let latTop = map.unproject(nwPx.add([0, y0]), coords.z).lat
          let latBot = map.unproject(nwPx.add([0, y1]), coords.z).lat
          if (latBot >= src.n || latTop <= src.s) continue
          let dy0 = y0, dy1 = y1
          if (latTop > src.n) { dy0 = map.project(L.latLng(src.n, lon0), coords.z).y - nwPx.y; latTop = src.n }
          if (latBot < src.s) { dy1 = map.project(L.latLng(src.s, lon0), coords.z).y - nwPx.y; latBot = src.s }
          const sy = ((src.n - latTop) / (src.n - src.s)) * ih
          const sh = ((latTop - latBot) / (src.n - src.s)) * ih
          if (sh <= 0 || dy1 <= dy0) continue
          // overlap strips by a fraction of a pixel to avoid hairline seams
          ctx.drawImage(src.img, sx, sy, sw, sh, dx0, dy0, dx1 - dx0, dy1 - dy0 + 0.6)
        }
      }
      done(undefined, canvas)
    })
    return canvas
  },

  /** Let the browser free the decoded images when the layer is no longer used. */
  dispose(this: { _src: Loaded[] }) {
    for (const s of this._src) s.img.src = ''
    this._src = []
  },
})

export type ImageTileLayer = L.GridLayer & { dispose: () => void }

export function imageTiles(sources: SourceImage[], options: L.GridLayerOptions): ImageTileLayer {
  return new (ImageTiles as unknown as new (s: SourceImage[], o: L.GridLayerOptions) => ImageTileLayer)(sources, options)
}
