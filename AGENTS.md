# AGENTS.md — Mountain Trip planner

Guide for coding agents (Codex, Claude, etc.) working in this repository.

## What this is

An interactive planner for an 8-day car-camping road trip from Metairie, LA to the Great Smoky Mountains
(TN/NC) in a 2019 Nissan Rogue Sport, on a **$700 budget**. The owner sleeps in the car at reserved
National Park Service campsites (no motels). The live site is **https://jaybob4321.github.io/smokies-trip/**.

## Repository layout

```
/index.html        ← the published website (single self-contained file, served by GitHub Pages)
/sw.js             ← generated offline service worker (keep beside index.html)
/manifest.webmanifest, /icon.svg, /apple-touch-icon.png ← generated install assets
/offline/          ← optional street-map pack + provenance; downloaded separately, never inline it
/.nojekyll         ← keep: tells GitHub Pages to serve files as-is
/README.md
/AGENTS.md         ← this file
/app/              ← source code (React + TypeScript + Vite + Tailwind + Leaflet)
  src/
    App.tsx                    tabs/routing (hash-based: #overview, #plan, #budget, #lodging, #explore, #checklist, #controls, #print)
    data/places.ts             catalog of every stop, campground, hike, food and rest stop (costs, durations, safety, seasonal closures)
    data/sampleTrip.ts         the default 8-day itinerary, checklist and settings
    data/coords.json           coordinates of every routing node ("drive", "corridor") and hike endpoints ("hikes")
    data/geo/*.json            bundled map data: road routes (OSRM), trails, park boundary, state lines, terrain shading
    lib/schedule.ts            builds each day's timeline (drive times, time zones, sunrise/sunset, warnings)
    lib/budget.ts              itemized budget (gas, lodging, food, parking tag, gear, reserve)
    lib/routing.ts             looks up bundled routes; fetches live OSRM routes for custom stops
    state/store.tsx            app state + localStorage persistence and upgrade logic for saved plans
    components/MapPanel.tsx    Leaflet map, route animation, Terrain / Streets / Satellite switch
    components/imageTiles.ts   draws the bundled terrain image as 256-px tiles (do NOT go back to L.imageOverlay)
    components/DayPanel.tsx    day editor (stops, reorder, timeline, Google Maps links)
    views/*.tsx                Overview, Planner, Budget, Lodging, Explore, Checklist, Controls, Print
  scripts/
    build-geodata.mjs          regenerates src/data/geo/* from OSRM / OpenStreetMap / terrain tiles (slow, network)
    copy-site.mjs              copies the build to /index.html
    make-artifact.mjs          builds a fragment for the Claude artifact version (not needed for the website)
```

## Build and publish

```bash
cd app
npm install
npm run dev          # local preview at http://localhost:5173
npm run site         # type-check + build, then copy app/dist/index.html → /index.html
```

Then commit **both** the source changes under `app/` and the regenerated `/index.html`, and push to `main`.
Also commit regenerated root install assets and `sw.js`, plus any changed `offline/` pack. See README.md for offline tests. Keep the worker scope relative to the GitHub Pages project path and never precache tile.openstreetmap.org tiles.
GitHub Pages redeploys automatically in about 1–2 minutes.

Never commit `app/node_modules/` or `app/dist/`.

## Rules for changes

- **Budget is the hard limit: $700 total.** After changing the itinerary, check the Overview/Budget tab.
  Gear purchases are tracked on the Checklist and are *not* counted in the $700 by default (`gearInBudget: false`).
- **Be honest about data.** Prices are estimates and must stay labeled as estimates (the `<Est />` badge).
  Never present invented prices, reservations or opening hours as verified. Trail distances come from
  published NPS figures; drive times come from OSRM road routing.
- **Days should end back at camp around 9 pm** (the owner is fine with "a little over"). Check end times
  in the Day-by-day tab after edits. The two long drive days (Day 1 and Day 8) have rest stops about every 2 hours.
- **Keep the page light for iPhones.** The site must stay roughly under 4 MB. Do not bundle large images
  (an earlier bundled satellite layer at 6.8 MB made the page fail to load on iPhone). Online map tiles
  (Streets, Satellite) load on demand and are fine.
- **New stops need routing data.** A new place should reuse an existing routing node (`node: '…'` in
  `places.ts`) or be added to `data/coords.json` → `corridor` and routed with `scripts/build-geodata.mjs`
  (add the new pairs to its `CHAINS` list). Without that the app falls back to a live OSRM request, and
  shows a straight line and "time unknown" when offline.
- **Changing the default itinerary:** people's own copies live in their browser's localStorage under
  `smokies-trip-v7`. If you change `sampleTrip.ts` in a way existing users should receive, bump the key
  in `state/store.tsx` and add an upgrade step there that keeps their checklist, settings, rates, home
  location and custom stops (see the existing upgrade code for the pattern).
- Run `npm run build` (includes `tsc -b`) before committing; it must pass with no type errors.

## Current plan (default itinerary)

1. Drive Metairie → Cades Cove Campground (rest stops: Hattiesburg, AL Welcome Center I-20/59, Birmingham, Chattanooga, Sweetwater groceries)
2. Cades Cove loop at sunrise, Abrams Falls, Spruce Flat Falls, The Sinks, Elkmont, Look Rock sunset
3. Alum Cave Bluffs, Newfound Gap, Kuwohi, Andrews Bald, Morton Overlook sunset → Elkmont Campground
4. Rainbow Falls + Chimney Tops → Elkmont Campground
5. Roaring Fork / Grotto Falls, Porters Creek, Oconaluftee, Mingus Mill, Mingo & Soco Falls, Waterrock Knob sunset → Smokemont Campground
6. Museum of the Cherokee People, Oconaluftee River Trail, Deep Creek waterfalls, Bryson City, elk at dusk → Smokemont
7. Cataloochee Valley (Palmer House, Palmer Chapel, Beech Grove School, Caldwell House, Woody Place, elk at dusk) → Smokemont
8. Road to Nowhere tunnel at sunrise, then drive home with rest stops (Clayton GA, Atlanta, AL Welcome Center I-85, Montgomery, Evergreen, MS Welcome Center I-10)

Selected dates: September 20–27, 2027 (chosen by the owner; reservations are not implied). September sunrise/sunset timing is included. v6 plans migrate without losing personal settings, checklist, custom stops, home, rates or downloads; explicitly confirmed dates are preserved.
