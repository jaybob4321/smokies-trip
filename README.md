# Mountain Trip — Great Smoky Mountains

Interactive planner for an 8-day car-camping road trip from Metairie, LA to the Great Smoky Mountains.

Selected dates: **September 20–27, 2027**. The default timetable is adjusted for September sunrise, sunset and dusk wildlife stops, with every original stop retained. Cades Cove starts around sunrise; short history stops have tighter visits to reach Look Rock before sunset. Estimated total remains $682.53. Dates do not imply reservations. v7 upgrades unconfirmed April placeholders and recognizable default timing while preserving checklist, personal settings, rates, home, custom stops, edited timing and confirmed dates. The v6 trip is kept as a saved version; offline maps, guides and personal documents use separate storage and are retained.

**Open it:** https://jaybob4321.github.io/smokies-trip/

- Day-by-day itinerary with an animated route map (real OpenStreetMap road and trail data via OSRM)
- Terrain, Streets and Satellite map views
- $700 budget tracker, campground plan, gear checklist, Google Maps directions links
- Your edits are saved in your own browser; use Trip controls → Export/Import to move them

The source code is in [`app/`](app/). See [`AGENTS.md`](AGENTS.md) for how to build and publish changes.

All prices are estimates and nothing is booked. Map data © OpenStreetMap contributors; terrain from AWS Terrain Tiles;
satellite imagery: Sentinel-2 cloudless 2023 by EOX (contains modified Copernicus Sentinel data), CC BY-NC-SA 4.0.

## Offline use on iPhone

Open the site in Safari, then Share → Add to Home Screen. Open that new icon and choose **Offline download → Download all maps + park guides** while connected to Wi-Fi. Keep the app open until **Ready for offline use** appears. Plans saved in Safari, a Home Screen app or another device can be separate: export/import in Trip controls when moving your plan.

The app saves its self-contained page, manifest and icons using a service worker. Optional downloads include the 16.4 MB park street pack, 29.7 MB outbound driving pack, 33.9 MB return driving pack, and six official NPS PDFs (15.4 MB). Driving packs cover a corridor about 12 km either side of the planned road routes, not entire states. Choose **Streets** on either map; use its coverage buttons to see the saved regions. Park detail is native zoom 14 and driving detail zoom 13, enlarged to zoom 16. No satellite imagery or photographic Street View is downloaded. Streets outside the packs require service. Completed verified files survive canceled or interrupted batches and are reused on retry. Maps render from local file blobs with missing tiles transparent so overlapping packs cannot hide each other.

Use **Prepare my current itinerary routes** after editing stops or home location. Original bundled routes are reused; missing road geometry is requested from OSRM and persisted on this device. Choose any two catalog/custom places and **Save extra route both ways** to prepare alternatives without changing the itinerary. New route calculation and address lookup still need a connection. Saved geometry is used before the bundled distance-only matrix. Forecasts are saved when fetched and labeled with their timestamp when a refresh fails.

Official guides open from verified cached PDF blobs without a connection. Use the document shelf to add reservation PDFs or PNG/JPG/WebP screenshots: files are saved in IndexedDB on this device, never uploaded to GitHub, and are separate from trip exports. Limits: 20 files, 20 MB each, 100 MB total. Importing a confirmation does not make or verify a reservation. Keep originals in Files/Photos.

Before departure, turn on airplane mode, turn Wi-Fi off, close and reopen the app, then test maps, tabs and saved edits. Keep a PDF itinerary and reservation screenshots. Browser storage can be removed under storage pressure or when website data is cleared; recheck downloads before leaving. Google/Apple Maps downloads remain separate and are useful for spoken navigation.

`npm run site` now also publishes `sw.js`, `manifest.webmanifest`, `icon.svg` and `apple-touch-icon.png`. Commit these with `index.html`, the source changes and `offline/`. The HTML remains under 4 MB; the map pack is an optional separate download. Keep service-worker scope relative so GitHub Pages project paths work. Do not precache OpenStreetMap's public raster tiles.

Offline integration checks (requires the generated root site):

```sh
cd app
npm install
npx playwright install chromium webkit
npm run site
npm run test:offline
node scripts/test-date-upgrade.mjs
# PowerShell, to test the WebKit engine too:
$env:SMOKIES_BROWSER = 'webkit'
npm run test:offline
```

The checks reject incomplete downloads, cancel and resume batches without repeating saved files, prepare custom routes in both directions, reopen without a network, open cached PDFs and private screenshots, verify street detail on both driving corridors, exercise tabs, preserve checklist edits, and remove a single pack while retaining everything else. OSRM responses are deterministic fixtures in tests only. Tests run at a `/smokies-trip/` subpath to match GitHub Pages and do not replace the final airplane-mode check on a real iPhone.
