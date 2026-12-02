// Time helpers. Internally schedule times are minutes after local midnight in UTC terms
// for the trip day, so crossing from Central to Eastern time is handled correctly.

export type Zone = 'CT' | 'ET'

/** Louisiana, Mississippi, Alabama = Central; Chattanooga, Tennessee mountains, Georgia, NC = Eastern. */
export function zoneFor(lat: number, lon: number): Zone {
  if (lon > -85.45) return 'ET'
  if (lat > 34.98 && lon > -85.6) return 'ET'
  return 'CT'
}

function nthSunday(year: number, month: number, n: number): number {
  const d = new Date(Date.UTC(year, month, 1))
  const first = (7 - d.getUTCDay()) % 7
  return 1 + first + 7 * (n - 1)
}

export function isDST(dateISO: string): boolean {
  const [y, m, d] = dateISO.split('-').map(Number)
  const start = nthSunday(y, 2, 2) // second Sunday in March
  const end = nthSunday(y, 10, 1) // first Sunday in November
  const md = m * 100 + d
  return md >= 300 + start && md < 1100 + end
}

/** UTC offset in minutes (negative west of UTC) */
export function utcOffset(zone: Zone, dateISO: string): number {
  const base = zone === 'ET' ? -300 : -360
  return base + (isDST(dateISO) ? 60 : 0)
}

export const parseHM = (s: string) => { const [h, m] = s.split(':').map(Number); return (h || 0) * 60 + (m || 0) }

export function fmtClock(localMin: number): string {
  let m = Math.round(localMin)
  const dayShift = Math.floor(m / 1440)
  m = ((m % 1440) + 1440) % 1440
  const h = Math.floor(m / 60), mm = m % 60
  const ap = h >= 12 ? 'pm' : 'am'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${mm.toString().padStart(2, '0')} ${ap}${dayShift > 0 ? ' +1d' : ''}`
}

export function fmtDur(min: number | null): string {
  if (min === null || !Number.isFinite(min)) return '—'
  const m = Math.round(min)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60), r = m % 60
  return r ? `${h} h ${r} min` : `${h} h`
}

export function addDays(dateISO: string, n: number): string {
  const d = new Date(dateISO + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function fmtDate(dateISO: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }): string {
  const d = new Date(dateISO + 'T12:00:00Z')
  return d.toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })
}

export const weekday = (dateISO: string) => new Date(dateISO + 'T12:00:00Z').getUTCDay()
export const monthOf = (dateISO: string) => Number(dateISO.slice(5, 7))

/** NOAA solar calculation; returns sunrise/sunset in UTC minutes of that date. */
export function sunTimesUTC(dateISO: string, lat: number, lon: number): { rise: number; set: number } {
  const [y, m, d] = dateISO.split('-').map(Number)
  const jd = Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5
  const n = jd - 2451545.0 + 0.0008
  const Js = n - lon / 360
  const M = (357.5291 + 0.98560028 * Js) % 360
  const Mr = (M * Math.PI) / 180
  const C = 1.9148 * Math.sin(Mr) + 0.02 * Math.sin(2 * Mr) + 0.0003 * Math.sin(3 * Mr)
  const lam = ((M + C + 180 + 102.9372) % 360) * (Math.PI / 180)
  const Jt = 2451545.0 + Js + 0.0053 * Math.sin(Mr) - 0.0069 * Math.sin(2 * lam)
  const dec = Math.asin(Math.sin(lam) * Math.sin((23.4397 * Math.PI) / 180))
  const phi = (lat * Math.PI) / 180
  const cosw = (Math.sin((-0.833 * Math.PI) / 180) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec))
  const w = (Math.acos(Math.max(-1, Math.min(1, cosw))) * 180) / Math.PI
  const toMin = (J: number) => ((J - jd + 0.5) * 1440)
  // jd is noon UTC of the date; J values are Julian dates. Convert to minutes after 00:00 UTC of the date.
  return { rise: toMin(Jt - w / 360), set: toMin(Jt + w / 360) }
}

export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000)
}
