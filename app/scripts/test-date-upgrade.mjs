import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const html = await readFile(new URL('../../index.html', import.meta.url))
const server = createServer((req, res) => {
  if (req.url.startsWith('/smokies-trip/') && !/\.(js|webmanifest|png|svg)/.test(req.url)) { res.setHeader('Content-Type', 'text/html;charset=utf-8'); res.end(html) }
  else res.writeHead(404).end()
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = `http://127.0.0.1:${server.address().port}/smokies-trip/#controls`
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(base)
  assert.equal(await page.getByLabel('First day', { exact: true }).inputValue(), '2027-09-20')
  await page.getByLabel('Trip name', { exact: true }).fill('My saved trip')
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('smokies-trip-v7'))?.name === 'My saved trip')
  const fixture = await page.evaluate(() => JSON.parse(localStorage.getItem('smokies-trip-v7')))
  await page.close()
  fixture.startDate = '2027-04-19'; fixture.datesConfirmed = false
  fixture.settings.gasPrice = 3.21; fixture.checklist[0].done = true
  fixture.home.name = 'My saved home'; fixture.rates = { 'camp-cades': 31 }
  fixture.customPlaces = [{ id: 'my-place', name: 'My custom stop', lat: 35.7, lon: -83.5, custom: true }]
  const previous = ['05:00', '06:15', '06:30', '06:45', '07:30', '09:45', '11:30', '05:30']
  fixture.days.forEach((d, i) => { d.departTime = previous[i] })
  fixture.days[1].stops.find((s) => s.placeId === 'cades-entry').durationMin = 50
  fixture.days[1].stops.find((s) => s.placeId === 'cablemill').durationMin = 35
  fixture.days[1].stops.find((s) => s.placeId === 'metcalf').durationMin = 40
  fixture.days[1].stops.find((s) => s.placeId === 'elkmont').durationMin = 55 // personal edit
  fixture.days[6].departTime = '10:30' // personal edit
  fixture.days[2].stops[0].note = 'My custom note'
  for (const confirmed of [false, true]) {
    const old = structuredClone(fixture)
    if (confirmed) { old.startDate = '2027-10-04'; old.datesConfirmed = true }
    const context = await browser.newContext()
    await context.addInitScript(({ old }) => {
      if (!localStorage.getItem('smokies-trip-v7') && !localStorage.getItem('smokies-trip-v6')) localStorage.setItem('smokies-trip-v6', JSON.stringify(old))
    }, { old })
    const p = await context.newPage()
    await p.goto(base)
    await p.waitForFunction(() => !!localStorage.getItem('smokies-trip-v7'))
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('smokies-trip-v7')))
    assert.equal(saved.startDate, confirmed ? '2027-10-04' : '2027-09-20')
    assert.equal(saved.datesConfirmed, true)
    assert.equal(saved.days[1].departTime, confirmed ? '06:15' : '07:20')
    assert.equal(saved.days[1].stops.find((s) => s.placeId === 'elkmont').durationMin, 55)
    assert.equal(saved.days[6].departTime, '10:30')
    assert.equal(saved.days[2].stops[0].note, 'My custom note')
    assert.deepEqual(saved.checklist, old.checklist)
    assert.deepEqual(saved.settings, old.settings)
    assert.deepEqual(saved.home, old.home)
    assert.deepEqual(saved.rates, old.rates)
    assert.deepEqual(saved.customPlaces, old.customPlaces)
    assert.deepEqual(saved.days.map((d) => d.stops.map((s) => s.placeId)), old.days.map((d) => d.stops.map((s) => s.placeId)))
    assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('smokies-trip-snapshots-v1')).some((s) => s.id === 'v6')))
    await p.reload()
    assert.equal(await p.getByLabel('First day', { exact: true }).inputValue(), saved.startDate)
    await context.close()
  }
  console.log('PASS selected dates, placeholder upgrade, confirmed-date preservation, all personal data/stops, edited timing and v6 backup')
} finally { await browser.close(); await new Promise((r) => server.close(r)) }
