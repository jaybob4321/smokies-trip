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
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  if (!pathname.startsWith('/smokies-trip/')) { res.writeHead(404).end(); return }
  let file = path.resolve(root, '.' + pathname.slice('/smokies-trip'.length))
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return }
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html')
    const body = incompleteMap && file.endsWith('.pmtiles') ? Buffer.from('incomplete') : await readFile(file)
    const ext = path.extname(file)
    res.writeHead(200, { 'Content-Type': ({ '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' })[ext] || 'application/octet-stream', 'Content-Length': body.length })
    res.end(body)
  } catch { res.writeHead(404).end() }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}/smokies-trip/`
const engine = process.env.SMOKIES_BROWSER === 'webkit' ? webkit : chromium
const browser = await engine.launch({ headless: true })
const context = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'allow' })
let page = await context.newPage()
const errors = []
const observe = (p) => p.on('pageerror', (e) => errors.push(e.stack || e.message))
observe(page)
try {
  await page.goto(base + '#offline')
  await page.getByText('Saved for reopening without service.', { exact: false }).waitFor({ timeout: 30000 })
  // Incomplete responses must never be reported as a downloaded street map.
  await page.getByRole('button', { name: 'Download planner + street map', exact: true }).click()
  await page.getByText('The street map download was incomplete.', { exact: false }).waitFor()
  assert.equal(await page.getByText('Ready for offline use', { exact: true }).count(), 0)
  incompleteMap = false
  await page.getByRole('button', { name: 'Download planner + street map', exact: true }).click()
  await page.getByText('Ready for offline use', { exact: true }).waitFor({ timeout: 30000 })
  console.log('PASS: incomplete map rejected; complete map downloaded and verified')

  await context.setOffline(true)
  await page.close()
  page = await context.newPage()
  observe(page)
  await page.goto(base + '#offline')
  await page.getByText('Ready for offline use', { exact: true }).waitFor()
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

  for (const name of ['Overview', 'Budget', 'Lodging', 'Explore', 'Trip controls', 'Print & export']) {
    await page.getByRole('link', { name, exact: true }).click()
    if (name === 'Print & export') assert.ok((await page.frameLocator('iframe').locator('body').innerText()).includes('Day 8'))
    else assert.ok((await page.locator('main').innerText()).length > 100)
  }
  await page.getByRole('link', { name: 'Checklist', exact: true }).click()
  const checkbox = page.locator('main input[type="checkbox"]').first()
  await checkbox.check()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('smokies-trip-v6'))?.checklist?.some((item) => item.done))
  await page.reload()
  await page.locator('main input[type="checkbox"]').first().waitFor()
  assert.equal(await page.locator('main input[type="checkbox"]').first().isChecked(), true)
  console.log('PASS: all tabs usable offline; checklist changes persist after reload')

  await page.getByRole('link', { name: 'Offline download', exact: true }).click()
  await page.getByRole('button', { name: 'Remove street download', exact: true }).click()
  await page.getByText('Download before you leave', { exact: true }).waitFor()
  await page.reload()
  await page.getByText('Saved for reopening without service.', { exact: false }).waitFor()
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('smokies-trip-v6')).checklist.some((item) => item.done)))
  assert.deepEqual(errors, [])
  console.log('PASS: removing streets keeps offline app and saved trip; no uncaught errors')
} catch (error) {
  console.error('Browser errors:', errors)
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
