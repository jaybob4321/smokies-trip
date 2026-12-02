# Downloadable Smokies street map

`smokies-streets-20261201.pmtiles` is a regional extract of the Protomaps December 1, 2026 basemap (version 4.15.2), derived from OpenStreetMap and Natural Earth. It is distributed as an ODbL Produced Work; attribution is displayed on the map. See https://docs.protomaps.com/basemaps/downloads and https://www.openstreetmap.org/copyright . No tiles were bulk-downloaded from tile.openstreetmap.org.

- Source: https://build.protomaps.com/20261201.pmtiles
- Bounds: west −84.15, south 35.25, east −82.85, north 35.95
- Native zoom levels: 0–14
- Bytes: 16,384,857
- SHA-256: `e4d94e09e3ad01eac13608b41f8e6d599073136292c27eb12aee154b6ea8c158`
- Extraction tool: go-pmtiles v1.31.2

Reproduction command, from the repository root with `pmtiles` on PATH:

```sh
pmtiles extract https://build.protomaps.com/20261201.pmtiles offline/smokies-streets-20261201.pmtiles --bbox=-84.15,35.25,-82.85,35.95 --maxzoom=14 --download-threads=4
pmtiles verify offline/smokies-streets-20261201.pmtiles
```

Daily source builds are retained briefly. To refresh, choose an available build from https://maps.protomaps.com/builds , use a new dated filename, and update the filename, byte count and SHA-256 in `app/src/lib/offline.ts`. Update the displayed data date and size in `OfflineView.tsx` and this file. Rebuild and rerun both offline browser tests. Keep map packs separate from index.html so ordinary page loads stay small.
