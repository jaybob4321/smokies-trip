// Live forecast from Open-Meteo (free, no key) when the trip is within the 16-day forecast window.
import { addDays, daysBetween, todayISO } from './time'

export interface DayForecast { date: string; hi: number; lo: number; pop: number | null; code: number }
export interface ForecastResult { status: 'ok' | 'out-of-range' | 'error'; town: DayForecast[]; crest: DayForecast[]; message?: string; fetchedAt?: string; saved?: boolean }

const SPOTS = { town: [35.714, -83.51], crest: [35.611, -83.425] } as const

const cache = new Map<string, Promise<ForecastResult>>()

export function forecastFor(startDate: string, days: number): Promise<ForecastResult> {
  const key = `${startDate}:${days}`
  const hit = cache.get(key)
  if (hit) return hit
  const p = (async (): Promise<ForecastResult> => {
    const ahead = daysBetween(todayISO(), startDate)
    if (ahead > 15 || ahead + days < 0) return { status: 'out-of-range', town: [], crest: [] }
    const end = addDays(startDate, days - 1)
    const get = async (lat: number, lon: number) => {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000)
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&temperature_unit=fahrenheit&timezone=America%2FNew_York&start_date=${startDate}&end_date=${end}`
        const r = await fetch(url, { signal: ctl.signal })
        const j = await r.json()
        if (j.error || !j.daily) throw new Error(j.reason || 'No forecast data')
        return (j.daily.time as string[]).map((d, i) => ({ date: d, hi: j.daily.temperature_2m_max[i], lo: j.daily.temperature_2m_min[i], pop: j.daily.precipitation_probability_max?.[i] ?? null, code: j.daily.weather_code[i] }))
      } finally { clearTimeout(t) }
    }
    try {
      const [town, crest] = await Promise.all([get(SPOTS.town[0], SPOTS.town[1]), get(SPOTS.crest[0], SPOTS.crest[1])])
      const result: ForecastResult = { status: 'ok', town, crest, fetchedAt: new Date().toISOString() }
      try { localStorage.setItem('smokies-forecast-' + key, JSON.stringify(result)) } catch { /* storage unavailable */ }
      return result
    } catch (e) {
      cache.delete(key)
      try {
        const saved = JSON.parse(localStorage.getItem('smokies-forecast-' + key) || 'null') as ForecastResult | null
        if (saved?.status === 'ok' && saved.fetchedAt && Array.isArray(saved.town) && Array.isArray(saved.crest)) return { ...saved, saved: true }
      } catch { /* no usable saved forecast */ }
      return { status: 'error', town: [], crest: [], message: e instanceof Error ? e.message : 'Request failed' }
    }
  })()
  cache.set(key, p)
  return p
}

export function codeLabel(c: number): string {
  if (c === 0) return 'Clear'
  if (c <= 2) return 'Partly cloudy'
  if (c === 3) return 'Cloudy'
  if (c <= 48) return 'Fog'
  if (c <= 57) return 'Drizzle'
  if (c <= 67) return 'Rain'
  if (c <= 77) return 'Snow'
  if (c <= 82) return 'Showers'
  if (c <= 86) return 'Snow showers'
  return 'Thunderstorms'
}
