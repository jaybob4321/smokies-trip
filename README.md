# Mountain Trip — Great Smoky Mountains

Interactive planner for an 8-day car-camping road trip from Metairie, LA to the Great Smoky Mountains.

**Open it:** https://jaybob4321.github.io/smokies-trip/

- Day-by-day itinerary with an animated route map (real OpenStreetMap road and trail data via OSRM)
- Terrain, Streets and Satellite map views
- $700 budget tracker, campground plan, gear checklist, Google Maps directions links
- Your edits are saved in your own browser; use Trip controls → Export/Import to move them

The source code is in [`app/`](app/). See [`AGENTS.md`](AGENTS.md) for how to build and publish changes.

All prices are estimates and nothing is booked. Map data © OpenStreetMap contributors; terrain from AWS Terrain Tiles;
satellite imagery: Sentinel-2 cloudless 2023 by EOX (contains modified Copernicus Sentinel data), CC BY-NC-SA 4.0.

## Offline use on iPhone

Open the site in Safari, then Share → Add to Home Screen. Open that new icon and choose **Offline download → Download planner + street map** while connected to Wi-Fi. Keep the app open until **Ready for offline use** appears. Plans saved in Safari, a Home Screen app or another device can be separate: export/import in Trip controls when moving your plan.

The app saves its self-contained page, manifest and icons using a service worker. The separate, verified 16.4 MB street pack covers the park and nearby towns (35.25–35.95 N, −84.15–−82.85 longitude) through native zoom 14, enlarged to zoom 16. Choose **Streets → Show downloaded area** on either map. No satellite imagery or photographic Street View is downloaded. Streets outside the pack require service; terrain and bundled trip routes remain available. New custom routes and address lookups require a connection. Forecasts are saved when fetched and labeled with their timestamp when a refresh fails.

Before departure, turn on airplane mode, turn Wi-Fi off, close and reopen the app, then test maps, tabs and saved edits. Keep a PDF itinerary and reservation screenshots. Browser storage can be removed under storage pressure or when website data is cleared; recheck downloads before leaving. Google/Apple Maps downloads remain separate and are useful for spoken navigation.

`npm run site` now also publishes `sw.js`, `manifest.webmanifest`, `icon.svg` and `apple-touch-icon.png`. Commit these with `index.html`, the source changes and `offline/`. The HTML remains under 4 MB; the map pack is an optional separate download. Keep service-worker scope relative so GitHub Pages project paths work. Do not precache OpenStreetMap's public raster tiles.

Offline integration checks (requires the generated root site):

```sh
cd app
npm install
npx playwright install chromium webkit
npm run site
npm run test:offline
# PowerShell, to test the WebKit engine too:
$env:SMOKIES_BROWSER = 'webkit'
npm run test:offline
```

The checks reject incomplete downloads, reopen the app without a network, verify painted street tiles, exercise tabs, preserve checklist edits, and remove only the map pack. They run at a `/smokies-trip/` subpath to match GitHub Pages. They do not replace the final airplane-mode check on a real iPhone.
