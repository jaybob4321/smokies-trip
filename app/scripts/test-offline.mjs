// Run npm run site first. Install browsers once: npx playwright install chromium webkit.
import { chromium, webkit, devices } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, stat, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('../../', import.meta.url)))
const output = process.env.SMOKIES_TEST_OUTPUT || path.join(root, 'app/.offline-test')
await mkdir(output, { recursive: true })
let incompleteMap = true
let slowReturn = false
const downloads = {}
let routeRequests = 0
function encode(points) {
  let last = [0, 0], result = ''
  for (const [lon, lat] of points) {
    const pair = [Math.round(lat * 1e5), Math.round(lon * 1e5)]
    for (let k = 0; k < 2; k++) {
      const diff = pair[k] - last[k]; last[k] = pair[k]
      let value = diff < 0 ? ~(diff << 1) : diff << 1
      while (value >= 32) { result += String.fromCharCode((32 | value & 31) + 63); value >>>= 5 }
      result += String.fromCharCode(value + 63)
    }
  }
  return result
}
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  if (pathname === '/smokies-trip/test-route') {
    routeRequests++
    const points = new URL(req.url, 'http://localhost').searchParams.get('coords').split(';').map((s) => s.split(',').map(Number))
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ code: 'Ok', routes: [{ distance: 1500, duration: 180, geometry: encode(points) }] }))
    return
  }
  if (!pathname.startsWith('/smokies-trip/')) { res.writeHead(404).end(); return }
  let file = path.resolve(root, '.' + pathname.slice('/smokies-trip'.length))
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return }
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html')
    if (/\.(pmtiles|pdf)$/.test(file)) downloads[path.basename(file)] = (downloads[path.basename(file)] || 0) + 1
    const body = incompleteMap && file.endsWith('.pmtiles') ? Buffer.from('incomplete') : await readFile(file)
    const ext = path.extname(file)
    res.writeHead(200, { 'Content-Type': ({ '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' })[ext] || 'application/octet-stream', 'Content-Length': body.length })
    if (slowReturn && file.includes('return-streets')) {
      res.write(body.subarray(0, 16384))
      const timer = setTimeout(() => res.end(body.subarray(16384)), 10000)
      res.on('close', () => clearTimeout(timer))
    } else res.end(body)
  } catch { res.writeHead(404).end() }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}/smokies-trip/`
const engine = process.env.SMOKIES_BROWSER === 'webkit' ? webkit : chromium
const browser = await engine.launch({ headless: true })
const context = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'allow' })
// Deterministic routing responses in tests only; the shipped app uses real OSRM.
await context.addInitScript(({ base }) => {
  const original = window.fetch.bind(window)
  window.fetch = (input, options) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href)
    if (url.hostname === 'router.project-osrm.org') return original(base + 'test-route?coords=' + encodeURIComponent(url.pathname.split('/').pop()), options)
    return original(input, options)
  }
}, { base })
let page = await context.newPage()
const errors = []
const observe = (p) => p.on('pageerror', (e) => errors.push(e.stack || e.message))
observe(page)
try {
  await page.goto(base + '#offline')
  await page.getByText('Saved for reopening without service.', { exact: false }).waitFor({ timeout: 30000 })
  // Incomplete responses must never be reported as a downloaded street map.
  await page.getByRole('button', { name: 'Download all maps + park guides', exact: true }).click()
  await page.getByText('download was incomplete.', { exact: false }).waitFor()
  assert.equal(await page.getByText('Ready for offline use', { exact: true }).count(), 0)
  incompleteMap = false
  await page.locator('[data-map-pack="park"]').getByRole('button', { name: 'Download this map', exact: true }).click()
  await page.locator('[data-map-pack="park"]').getByText('Downloaded and verified', { exact: true }).waitFor()
  slowReturn = true
  await page.getByRole('button', { name: 'Download all maps + park guides', exact: true }).click()
  await page.locator('progress + p').filter({ hasText: /^Drive home$/ }).waitFor({ timeout: 60000 })
  await page.getByRole('button', { name: 'Cancel download', exact: true }).click()
  await page.getByText('Download canceled.', { exact: false }).waitFor()
  await page.locator('[data-map-pack="outbound"]').getByText('Downloaded and verified', { exact: true }).waitFor()
  slowReturn = false
  await page.getByRole('button', { name: 'Download all maps + park guides', exact: true }).click()
  await page.getByText('Ready for offline use', { exact: true }).waitFor({ timeout: 60000 })
  assert.equal(downloads['smokies-streets-20261201.pmtiles'], 2)
  assert.equal(downloads['outbound-streets-20261201.pmtiles'], 1)
  console.log('PASS: incomplete file rejected; canceled batch resumes without repeating saved packs; all maps and guides verified')

  await page.getByLabel('Add PDF or screenshot', { exact: true }).setInputFiles({ name: 'camp-reservation.png', mimeType: 'image/png', buffer: await readFile(path.join(root, 'apple-touch-icon.png')) })
  await page.getByText('1 document(s) saved on this device.', { exact: true }).waitFor()
  await page.getByRole('link', { name: 'Explore', exact: true }).click()
  await page.getByLabel('Name', { exact: true }).fill('Offline test overlook')
  await page.getByLabel('Latitude', { exact: true }).fill('35.7123')
  await page.getByLabel('Longitude', { exact: true }).fill('-83.5123')
  await page.getByRole('button', { name: 'Add stop', exact: true }).click()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('smokies-trip-v7'))?.customPlaces.some((p) => p.name === 'Offline test overlook'))
  await page.getByRole('link', { name: 'Offline download', exact: true }).click()
  await page.getByLabel('Extra route to', { exact: true }).selectOption({ label: 'Offline test overlook' })
  await page.getByRole('button', { name: 'Save extra route both ways', exact: true }).click()
  await page.getByText('2 routes available offline.', { exact: true }).waitFor()
  assert.equal(routeRequests, 2)
  await page.getByRole('button', { name: 'Prepare my current itinerary routes', exact: true }).click()
  await page.getByText(/^[0-9]+ routes available offline\.$/).waitFor()
  assert.equal(routeRequests, 2, 'Bundled itinerary routes must not be fetched again')
  console.log('PASS: custom alternative saved in both directions; bundled itinerary routes reused')

  await context.setOffline(true)
  await page.close()
  page = await context.newPage()
  observe(page)
  await page.goto(base + '#offline')
  await page.getByText('Ready for offline use', { exact: true }).waitFor()
  await page.getByText('camp-reservation.png', { exact: false }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Open saved PDF', exact: true }).count(), 6)
  await page.getByRole('button', { name: 'Open saved PDF', exact: true }).first().click()
  await page.getByRole('link', { name: 'Open full document', exact: true }).waitFor()
  assert.ok(await page.locator('iframe').getAttribute('src').then((s) => s.startsWith('blob:')))
  await page.getByRole('button', { name: 'Close document', exact: true }).click()
  await page.getByRole('button', { name: 'Open document', exact: true }).click()
  assert.equal(await page.locator('img[alt="camp-reservation.png"]').evaluate((img) => img.decode().then(() => img.naturalWidth)), 180)
  await page.getByRole('button', { name: 'Close document', exact: true }).click()
  await page.getByText('additional saved routes', { exact: false }).waitFor()
  assert.equal(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('smokies-live-routes-v1'))).filter((r) => r.g).length), 2)
  console.log('PASS: official PDF, personal screenshot and saved custom routes survive offline reopening')
  await page.getByRole('link', { name: 'Day by day', exact: true }).click()
  await page.getByRole('button', { name: 'Streets', exact: true }).click()
  await page.getByRole('button', { name: 'Show downloaded area', exact: true }).click()
  await page.waitForFunction(() => document.querySelectorAll('.offline-street-tiles canvas.leaflet-tile-loaded').length > 2)
  const colors = await page.locator('.offline-street-tiles canvas.leaflet-tile-loaded').evaluateAll((canvases) => {
    const colors = new Set()
    for (const canvas of canvases) {
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      for (let i = 0; i < pixels.length; i += 64) if (pixels[i + 3]) colors.add(`${pixels[i]},${pixels[i+1]},${pixels[i+2]}`)
    }
    return colors.size
  })
  assert.ok(colors > 30, `Street tiles must contain painted map detail, found ${colors} colors`)
  await page.locator('.leaflet-container').screenshot({ path: path.join(output, `${engine.name()}-offline-streets.png`) })
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
  await page.waitForFunction(() => document.querySelectorAll('.offline-street-tiles canvas.leaflet-tile-loaded').length > 2)
  await page.locator('.leaflet-container').screenshot({ path: path.join(output, `${engine.name()}-offline-street-detail.png`) })
  console.log(`PASS: closed and reopened offline; street map renders (${colors} colors)`)

  // Check street detail beyond the park on each driving corridor.
  for (const [day, marker, pack] of [['0', '1', 'outbound'], ['7', '2', 'return']]) {
    await page.locator('#map-day').selectOption(day)
    await page.getByRole('button', { name: pack === 'outbound' ? 'Show drive there' : 'Show drive home', exact: true }).click()
    await page.locator('.leaflet-marker-icon .pin').filter({ hasText: new RegExp('^' + marker + '$') }).click()
    await page.waitForTimeout(750) // finish the map's 0.6-second fly-to animation
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click({ clickCount: 2 })
    await page.waitForFunction((pack) => document.querySelectorAll(`.offline-${pack} canvas.leaflet-tile-loaded`).length > 1, pack)
    await page.locator('.leaflet-container').screenshot({ path: path.join(output, `${engine.name()}-${pack}-offline.png`) })
  }
  console.log('PASS: offline street detail renders along both driving corridors')

  for (const name of ['Overview', 'Budget', 'Lodging', 'Explore', 'Trip controls', 'Print & export']) {
    await page.getByRole('link', { name, exact: true }).click()
    if (name === 'Print & export') assert.ok((await page.frameLocator('iframe').locator('body').innerText()).includes('Day 8'))
    else assert.ok((await page.locator('main').innerText()).length > 100)
  }
  await page.getByRole('link', { name: 'Checklist', exact: true }).click()
  const checkbox = page.locator('main input[type="checkbox"]').first()
  await checkbox.check()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('smokies-trip-v7'))?.checklist?.some((item) => item.done))
  await page.reload()
  await page.locator('main input[type="checkbox"]').first().waitFor()
  assert.equal(await page.locator('main input[type="checkbox"]').first().isChecked(), true)
  console.log('PASS: all tabs usable offline; checklist changes persist after reload')

  await page.getByRole('link', { name: 'Offline download', exact: true }).click()
  await page.locator('[data-map-pack="outbound"]').getByRole('button', { name: 'Remove this map', exact: true }).click()
  await page.getByText('More downloads available', { exact: true }).waitFor()
  await page.reload()
  await page.getByText('Saved for reopening without service.', { exact: false }).waitFor()
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('smokies-trip-v7')).checklist.some((item) => item.done)))
  await page.locator('[data-map-pack="park"]').getByText('Downloaded and verified', { exact: true }).waitFor()
  await page.getByText('camp-reservation.png', { exact: false }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Open saved PDF', exact: true }).count(), 6)
  assert.deepEqual(errors, [])
  console.log('PASS: removing one map keeps other packs, PDFs, personal documents and trip; no uncaught errors')
} catch (error) {
  console.error('Browser errors:', errors)
  console.error('Status messages:', await page.locator('[role="status"]').allTextContents())
  console.error('Page:', (await page.locator('body').innerText()).slice(0, 1800))
  console.error('Worker:', await page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration()
    return { active: r?.active?.state, installing: r?.installing?.state, caches: await caches.keys() }
  }).catch((e) => e.message))
  await page.screenshot({ path: path.join(output, `${engine.name()}-failure.png`), fullPage: true })
  throw error
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
}
