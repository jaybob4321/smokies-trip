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

## Driving corridors

`outbound-streets-20261201.pmtiles` (29,734,879 bytes) and `return-streets-20261201.pmtiles` (33,902,878 bytes) use the same Protomaps build, through zoom 13. Their coverage is a roughly 12 km buffer around the stored Day 1 and Day 8 road geometries, including all rest stops and Road to Nowhere. The buffer was made from sampled route polylines using Turf buffer, with kilometers as units and four corner steps. The resulting extraction polygons are preserved as `outbound-coverage.geojson` and `return-coverage.geojson`. These corridors allow modest local detours; they are not full state coverage.

```sh
pmtiles extract https://build.protomaps.com/20261201.pmtiles offline/outbound-streets-20261201.pmtiles --region=offline/outbound-coverage.geojson --maxzoom=13 --download-threads=4
pmtiles extract https://build.protomaps.com/20261201.pmtiles offline/return-streets-20261201.pmtiles --region=offline/return-coverage.geojson --maxzoom=13 --download-threads=4
```

`app/src/data/offline-maps.json` contains each map's bounds, native zoom, byte count and SHA-256. Completed downloads are verified against this manifest before being marked available. Missing corridor tiles remain transparent in the renderer, with park detail drawn above the driving packs.

## Official NPS guides

`guides/` contains unmodified copies of the six PDFs linked from https://www.nps.gov/grsm/planyourvisit/maps.htm : park map, trail map, area map, Cades Cove, Elkmont and Smokemont campground maps. Original source URLs, byte counts and SHA-256 values are in `app/src/data/offline-guides.json`. The maps' own publication dates vary; these saved references are not current closure reports. No personal documents or reservations are committed here; the app stores user-imported documents privately in IndexedDB on the user's device.

Daily source builds are retained briefly. To refresh, choose an available build from https://maps.protomaps.com/builds , use new dated filenames, and update the manifests. Update displayed dates/descriptions and this file as needed. Rebuild and rerun both offline browser tests. Keep all packs and guides separate from index.html so ordinary page loads stay small.
