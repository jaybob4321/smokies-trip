// Builds the offline geodata bundled into the app:
//  - real road routes (OSRM, OpenStreetMap data) between every pair of places
//  - real trail routes for hikes (FOSSGIS OSRM foot profile)
//  - park boundary + state outlines
//  - hillshaded terrain images from Terrarium elevation tiles
// Usage: node scripts/build-geodata.mjs <cacheDir>
import fs from 'fs';
import path from 'path';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

const CACHE = process.argv[2];
const OUT = path.resolve('src/data/geo');
fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const coords = JSON.parse(fs.readFileSync('scripts/coords.json'));
const D = coords.drive;
const CORR = coords.corridor ?? {};
const ALL = { ...D, ...CORR };
const UA = { 'User-Agent': 'trip-planner-build/1.0' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cached(key, url, { binary = false, delay = 1100 } = {}) {
  const f = path.join(CACHE, key.replace(/[^a-z0-9_.-]/gi, '_'));
  if (fs.existsSync(f)) return binary ? fs.readFileSync(f) : JSON.parse(fs.readFileSync(f, 'utf8'));
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(`${r.status} ${url.slice(0, 120)}`);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(f, buf);
      await sleep(delay);
      return binary ? buf : JSON.parse(buf.toString('utf8'));
    } catch (e) {
      console.warn('retry', attempt, String(e).slice(0, 200));
      await sleep(2000 * (attempt + 1));
    }
  }
  throw new Error('failed ' + url);
}

// ---------- polyline + simplification ----------
function decode(str, precision = 6) {
  let index = 0, lat = 0, lng = 0; const out = []; const f = Math.pow(10, precision);
  while (index < str.length) {
    let b, shift = 0, result = 0;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    out.push([lat / f, lng / f]);
  }
  return out;
}
function encode(points, precision = 5) {
  const f = Math.pow(10, precision); let pl = 0, pg = 0; let s = '';
  const enc = (v) => { v = v < 0 ? ~(v << 1) : v << 1; let o = ''; while (v >= 0x20) { o += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return o + String.fromCharCode(v + 63); };
  for (const [la, lo] of points) { const a = Math.round(la * f), b = Math.round(lo * f); s += enc(a - pl) + enc(b - pg); pl = a; pg = b; }
  return s;
}
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop(); let maxD = 0, idx = -1;
    const [y1, x1] = pts[s], [y2, x2] = pts[e]; const dx = x2 - x1, dy = y2 - y1; const L = dx * dx + dy * dy;
    for (let i = s + 1; i < e; i++) {
      const [y, x] = pts[i]; let t = L ? ((x - x1) * dx + (y - y1) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)); if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// ---------- Eulerian circuit over complete digraph ----------
function euler(n) {
  const next = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => j).filter((j) => j !== i));
  const stack = [0], circ = [];
  while (stack.length) { const v = stack[stack.length - 1]; if (next[v].length) stack.push(next[v].pop()); else circ.push(stack.pop()); }
  return circ.reverse();
}

async function routeAll(ids, tag, tol, routes) {
  const order = euler(ids.length).map((i) => ids[i]);
  const CH = 60;
  for (let s = 0, k = 0; s < order.length - 1; s += CH - 1, k++) {
    const seq = order.slice(s, s + CH);
    const c = seq.map((id) => `${D[id][1]},${D[id][0]}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${c}?overview=false&steps=true&geometries=polyline6&continue_straight=false`;
    const j = await cached(`osrm_${tag}_${k}_${seq.length}.json`, url);
    if (j.code !== 'Ok') { console.warn('osrm', j.code, tag, k); continue; }
    j.routes[0].legs.forEach((leg, i) => {
      const key = `${seq[i]}>${seq[i + 1]}`;
      if (routes[key]) return;
      let pts = [];
      for (const st of leg.steps) { const g = decode(st.geometry, 6); if (pts.length) g.shift(); pts.push(...g); }
      pts = simplify(pts, tol);
      routes[key] = [Math.round(leg.distance), Math.round(leg.duration), encode(pts)];
    });
    process.stdout.write(`${tag} chunk ${k} legs=${Object.keys(routes).length}\n`);
  }
}

const LONG = ['home', 'hattiesburg', 'birmingham', 'chattanooga', 'atlanta', 'montgomery'];
const GATE = ['pigeonforge', 'gatlinburg', 'sevierville', 'townsend', 'cherokee', 'brysoncity', 'deepcreek-th', 'oconaluftee', 'sugarlands', 'cadescove-camp', 'elkmont', 'smokemont'];
const REGION = Object.keys(D).filter((k) => !LONG.includes(k));

const routes = {};
await routeAll(REGION, 'region', 0.00025, routes);
await routeAll([...LONG, ...GATE], 'long', 0.0012, routes);
// road-trip corridors with rest stops (routed in order, both directions where useful)
const CHAINS = [
  ['home', 'hattiesburg', 'al-welcome-i59', 'birmingham', 'chattanooga', 'sweetwater', 'townsend'],
  ['smokemont', 'clayton', 'atlanta', 'al-welcome-i85', 'montgomery', 'evergreen', 'ms-welcome-i10', 'home'],
  ['deepcreek-th', 'clayton'], ['brysoncity', 'clayton'], ['cherokee', 'clayton'], ['ms-welcome-i10', 'home'],
  ['hattiesburg', 'birmingham'], ['chattanooga', 'townsend'], ['al-welcome-i59', 'chattanooga'], ['sweetwater', 'cadescove-camp'], ['sweetwater', 'pigeonforge'],
  ['montgomery', 'ms-welcome-i10'], ['evergreen', 'home'], ['atlanta', 'montgomery'], ['clayton', 'al-welcome-i85'],
  ['smokemont', 'oconaluftee', 'maggie', 'palmer-house', 'cataloochee', 'beech-grove', 'caldwell', 'woody-th', 'catal-fields', 'smokemont'],
  ['smokemont', 'maggie'], ['maggie', 'cataloochee'], ['cataloochee', 'smokemont'], ['catal-fields', 'cherokee'], ['catal-fields', 'brysoncity'], ['palmer-house', 'caldwell'], ['caldwell', 'catal-fields'],
  ['smokemont', 'rtn', 'clayton'], ['brysoncity', 'rtn', 'brysoncity'], ['rtn', 'smokemont'], ['deepcreek-th', 'rtn', 'deepcreek-th'], ['cherokee', 'rtn'],
]
for (const [k, chain] of CHAINS.entries()) {
  const c = chain.map((id) => `${ALL[id][1]},${ALL[id][0]}`).join(';')
  const url = `https://router.project-osrm.org/route/v1/driving/${c}?overview=false&steps=true&geometries=polyline6&continue_straight=false`
  const j = await cached(`osrm_chain_${k}_${chain.join('_')}.json`, url)
  if (j.code !== 'Ok') { console.warn('chain fail', chain); continue }
  j.routes[0].legs.forEach((leg, i) => {
    const key = `${chain[i]}>${chain[i + 1]}`
    let pts = []
    for (const st of leg.steps) { const g = decode(st.geometry, 6); if (pts.length) g.shift(); pts.push(...g) }
    routes[key] = [Math.round(leg.distance), Math.round(leg.duration), encode(simplify(pts, 0.0012))]
    console.log('chain', key, (leg.distance / 1609).toFixed(0) + 'mi', (leg.duration / 3600).toFixed(2) + 'h')
  })
}
fs.writeFileSync(path.join(OUT, 'routes.json'), JSON.stringify(routes));
console.log('routes', Object.keys(routes).length, (fs.statSync(path.join(OUT, 'routes.json')).size / 1e6).toFixed(2), 'MB');

// distance/duration matrix for every pair (fallback when no stored shape)
const allIds = Object.keys(ALL);
const tj = await cached(`osrm_table_${allIds.length}.json`, `https://router.project-osrm.org/table/v1/driving/${allIds.map((id) => `${ALL[id][1]},${ALL[id][0]}`).join(';')}?annotations=distance,duration`);
fs.writeFileSync(path.join(OUT, 'matrix.json'), JSON.stringify({ ids: allIds, dist: tj.distances.map((r) => r.map((v) => Math.round(v))), dur: tj.durations.map((r) => r.map((v) => Math.round(v))) }));

// ---------- trails ----------
const trails = {};
for (const [hid, [from, to]] of Object.entries(coords.hikes)) {
  const a = ALL[from];
  const url = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a[1]},${a[0]};${to[1]},${to[0]}?overview=full&geometries=polyline6`;
  const j = await cached(`foot_${hid}.json`, url);
  if (j.code !== 'Ok') { console.warn('foot fail', hid); continue; }
  const r = j.routes[0];
  const pts = simplify(decode(r.geometry, 6), 0.00004);
  trails[hid] = [Math.round(r.distance), encode(pts), [+to[0].toFixed(5), +to[1].toFixed(5)]];
  console.log('trail', hid, (r.distance / 1609.34).toFixed(2), 'mi one-way');
}
fs.writeFileSync(path.join(OUT, 'trails.json'), JSON.stringify(trails));

// ---------- park boundary ----------
const park = await cached('park.json', 'https://nominatim.openstreetmap.org/search?q=Great+Smoky+Mountains+National+Park&format=json&limit=1&polygon_geojson=1&polygon_threshold=0.0015');
const round = (g) => JSON.parse(JSON.stringify(g, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v)));
fs.writeFileSync(path.join(OUT, 'park.json'), JSON.stringify(round(park[0].geojson)));

// ---------- states ----------
const states = await cached('states.json', 'https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json');
const want = ['Louisiana', 'Mississippi', 'Alabama', 'Tennessee', 'Georgia', 'North Carolina', 'South Carolina', 'Kentucky', 'Virginia', 'Arkansas', 'Florida', 'Texas', 'Missouri', 'West Virginia', 'Oklahoma', 'Ohio', 'Indiana', 'Illinois'];
const simpRing = (ring) => simplify(ring.map(([x, y]) => [y, x]), 0.01).map(([y, x]) => [+x.toFixed(3), +y.toFixed(3)]);
const feats = states.features.filter((f) => want.includes(f.properties.name)).map((f) => {
  const g = f.geometry;
  const coordsOut = g.type === 'Polygon' ? g.coordinates.map(simpRing) : g.coordinates.map((p) => p.map(simpRing));
  return { type: 'Feature', properties: { name: f.properties.name }, geometry: { type: g.type, coordinates: coordsOut } };
});
fs.writeFileSync(path.join(OUT, 'states.json'), JSON.stringify({ type: 'FeatureCollection', features: feats }));

// ---------- terrain ----------
const lon2x = (lon, z) => ((lon + 180) / 360) * 2 ** z;
const lat2y = (lat, z) => ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z;
async function terrain(name, z, [w, s, e, n], outW) {
  const x0 = Math.floor(lon2x(w, z)), x1 = Math.floor(lon2x(e, z)), y0 = Math.floor(lat2y(n, z)), y1 = Math.floor(lat2y(s, z));
  const TW = (x1 - x0 + 1) * 256, TH = (y1 - y0 + 1) * 256; const elev = new Float32Array(TW * TH);
  for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) {
    const buf = await cached(`terr_${z}_${tx}_${ty}.png`, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${tx}/${ty}.png`, { binary: true, delay: 50 });
    const png = PNG.sync.read(buf);
    for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) {
      const i = (py * 256 + px) * 4; const v = png.data[i] * 256 + png.data[i + 1] + png.data[i + 2] / 256 - 32768;
      elev[((ty - y0) * 256 + py) * TW + (tx - x0) * 256 + px] = v;
    }
  }
  const sample = (fx, fy) => { const x = Math.max(0, Math.min(TW - 1, Math.round(fx))), y = Math.max(0, Math.min(TH - 1, Math.round(fy))); return elev[y * TW + x]; };
  const outH = Math.round(outW * ((n - s) / (e - w)) / Math.cos((((n + s) / 2) * Math.PI) / 180));
  const rgba = Buffer.alloc(outW * outH * 4);
  const az = (315 * Math.PI) / 180, alt = (45 * Math.PI) / 180;
  const ramp = [[-50, [214, 222, 205]], [0, [206, 216, 196]], [150, [196, 210, 184]], [400, [178, 198, 162]], [800, [150, 178, 134]], [1200, [128, 158, 116]], [1600, [118, 138, 108]], [2100, [150, 150, 140]]];
  const tint = (h) => { for (let i = 1; i < ramp.length; i++) if (h <= ramp[i][0]) { const [h0, c0] = ramp[i - 1], [h1, c1] = ramp[i]; const t = (h - h0) / (h1 - h0); return c0.map((c, k) => c + (c1[k] - c) * t); } return ramp[ramp.length - 1][1]; };
  for (let oy = 0; oy < outH; oy++) {
    const lat = n - ((oy + 0.5) / outH) * (n - s);
    const fy = (lat2y(lat, z) - y0) * 256; const cell = (156543.03 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;
    for (let ox = 0; ox < outW; ox++) {
      const lon = w + ((ox + 0.5) / outW) * (e - w); const fx = (lon2x(lon, z) - x0) * 256;
      const h = sample(fx, fy);
      const dzdx = (sample(fx + 1, fy) - sample(fx - 1, fy)) / (2 * cell), dzdy = (sample(fx, fy + 1) - sample(fx, fy - 1)) / (2 * cell);
      const zf = z >= 9 ? 1.6 : 4; const slope = Math.atan(zf * Math.hypot(dzdx, dzdy)); const aspect = Math.atan2(dzdy, -dzdx);
      let hs = Math.cos(alt) * Math.cos(slope) + Math.sin(alt) * Math.sin(slope) * Math.cos(az - Math.PI / 2 - aspect);
      hs = Math.max(0, hs);
      const water = h <= 0.5 && z < 9; const base = water ? [190, 208, 214] : tint(h);
      const shade = 0.55 + 0.6 * hs;
      const i = (oy * outW + ox) * 4;
      rgba[i] = Math.min(255, base[0] * shade); rgba[i + 1] = Math.min(255, base[1] * shade); rgba[i + 2] = Math.min(255, base[2] * shade); rgba[i + 3] = 255;
    }
  }
  const jpg = jpeg.encode({ data: rgba, width: outW, height: outH }, 72);
  console.log('terrain', name, outW, outH, (jpg.data.length / 1024).toFixed(0), 'KB');
  return { bounds: [[s, w], [n, e]], url: 'data:image/jpeg;base64,' + jpg.data.toString('base64') };
}
const terrainOut = {
  wide: await terrain('wide', 6, [-99, 24.5, -74, 41], 1800),
  mid: await terrain('mid', 9, [-86.2, 34.3, -81.4, 36.8], 1800),
  region: await terrain('region', 11, [-84.2, 35.33, -82.95, 35.98], 2000),
};
fs.writeFileSync(path.join(OUT, 'terrain.json'), JSON.stringify(terrainOut));
console.log('done');
