# Mountain Trip — Great Smoky Mountains planner

> Source for https://jaybob4321.github.io/smokies-trip/. See [`../AGENTS.md`](../AGENTS.md) for the build/publish workflow (`npm run site`).

Interactive road-trip planner for a 5-day Smokies trip from Metairie, LA, in a 2019 Nissan Rogue Sport, on a $700 budget.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # single self-contained dist/index.html (works offline)
npm run artifact   # also writes dist/mountain-trip.html for publishing as a claude.ai page
```

## What's in it
- **Overview**: totals, budget meter, whole-trip map, weather (live Open-Meteo forecast within 16 days, else NPS climate averages), open issues.
- **Day by day**: editable timeline per day (add/remove/drag/reorder/reschedule stops, departure times, lodging), expandable stop details (cost, duration, difficulty, parking, accessibility, reservations, safety, seasonal closures), plus an animated map: play/pause/restart/speed/skip/day select, a vehicle that follows real road geometry and switches to a hiker on real trails.
- **Budget**: itemized gas/lodging/food/attractions/parking/other/reserve, live recalculation, over-budget warnings, per-day table, editable assumptions.
- **Lodging**: one-base vs. moving comparison, re-routed with real distances; editable nightly rates.
- **Explore**: activity library ranked by your preferences, hidden gems, custom stops.
- **Checklist**, **Trip controls** (dates, days, home, preferences, export/import/saved versions), **Print & export**.

## Data sources
- Road routes, distances and times: OSRM (router.project-osrm.org) on OpenStreetMap data, precomputed for every pair of places by `scripts/build-geodata.mjs` and bundled in `src/data/geo/`. Custom stops are routed live when the service is reachable; otherwise the app shows a straight line and "time unknown".
- Trail lines: FOSSGIS OSRM foot profile (OpenStreetMap trails). Trail distances shown are published NPS / trail-guide figures.
- Terrain shading: AWS Terrain Tiles (Terrarium). Park boundary: OpenStreetMap via Nominatim. State outlines: PublicaMundi us-states.
- **All prices are estimates.** Lodging entries marked "(example)" are placeholders, not specific businesses. Nothing is booked.

Everything you edit is saved in your browser's localStorage. Use Trip controls → Export to keep a copy.
