import { PLACES, PLACE_INDEX } from '../data/places'
import type { Day, Leg, Place, Stop, Trip, LatLng, Difficulty } from '../types'
import { endpointFor, getLeg, trailFor, type Endpoint } from './routing'
import { M_PER_MI } from './geo'
import { addDays, monthOf, parseHM, sunTimesUTC, utcOffset, weekday, zoneFor, type Zone } from './time'

export interface Warning { level: 'info' | 'warn' | 'bad'; text: string }

export interface SchedStop {
  stop: Stop
  place: Place
  index: number
  ep: Endpoint
  legIn: Leg
  driveMin: number | null
  arrive: number
  depart: number
  zone: Zone
  zoneNote?: string
  rough: boolean
  warnings: Warning[]
  trail: { coords: LatLng[]; routedMi: number } | null
}

export interface DayCosts { gas: number; lodging: number; food: number; activities: number; parking: number }

export interface DaySched {
  index: number
  day: Day
  date: string
  startPlace: Place
  startEp: Endpoint
  departLocal: number
  startZone: Zone
  stops: SchedStop[]
  endPlace: Place
  endEp: Endpoint
  endLeg: Leg
  endDriveMin: number | null
  endArrive: number
  endZone: Zone
  endRough: boolean
  endZoneNote?: string
  driveMin: number
  driveMiles: number
  hikeMiles: number
  hasUnknownDrive: boolean
  inPark: boolean
  sunrise: number
  sunset: number
  warnings: Warning[]
  costs: DayCosts
  /** gallons by leg type, for the budget breakdown */
  milesMountain: number
  milesHighway: number
}

const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DIFF_RANK: Record<Difficulty, number> = { Easy: 0, Moderate: 1, Strenuous: 2 }

export function getPlace(id: string, trip: Trip): Place {
  const p = PLACE_INDEX[id] ?? trip.customPlaces.find((x) => x.id === id) ?? PLACE_INDEX.home
  const r = trip.rates?.[id]
  return p.lodging && r !== undefined ? { ...p, lodging: { ...p.lodging, nightly: r } } : p
}

export function lodgingOptions(trip: Trip): Place[] {
  return [...PLACES, ...trip.customPlaces].filter((p) => p.lodging).map((p) => getPlace(p.id, trip))
    .sort((a, b) => Number(b.lodging!.kind === 'Campground') - Number(a.lodging!.kind === 'Campground'))
}

const isMountain = (p: Place) => p.area !== 'Home' && p.area !== 'En route'

/** Lodging price multiplier by month and weekend (estimates, not quotes). */
export function seasonFactor(dateISO: string): number {
  const m = monthOf(dateISO)
  const byMonth: Record<number, number> = { 1: 0.9, 2: 0.9, 3: 1, 4: 1, 5: 1.05, 6: 1.2, 7: 1.25, 8: 1.15, 9: 1.05, 10: 1.35, 11: 1.05, 12: 1.15 }
  const wd = weekday(dateISO)
  const weekend = wd === 5 || wd === 6 ? 1.2 : 1
  return (byMonth[m] ?? 1) * weekend
}

export function nightlyCost(place: Place, dateISO: string, trip: Trip): number {
  if (!place.lodging) return 0
  const s = trip.settings
  // campground fees are flat; only motels/hotels swing with season and weekends
  const flat = place.lodging.kind === 'Campground'
  const base = place.lodging.nightly * (s.seasonalPricing && !flat ? seasonFactor(dateISO) : 1)
  const tax = place.lodging.kind === 'Campground' ? 0 : s.lodgingTaxPct / 100
  return base * (1 + tax)
}

export function scheduleDay(trip: Trip, index: number, lodgingOverride?: string[]): DaySched {
  const s = trip.settings
  const day = trip.days[index]
  const date = addDays(trip.startDate, index)
  const month = monthOf(date)
  const lodgingOf = (i: number) => (lodgingOverride ? lodgingOverride[i] : trip.days[i].lodgingId)
  const startPlace = index === 0 ? PLACE_INDEX.home : getPlace(lodgingOf(index - 1), trip)
  const endPlace = getPlace(lodgingOf(index), trip)
  const startEp = endpointFor(startPlace, trip)
  const startZone = zoneFor(startEp.ll[0], startEp.ll[1])
  const adj = 1 + s.driveAdjustPct / 100

  let t = parseHM(day.departTime) - utcOffset(startZone, date) // UTC minutes
  let prevEp = startEp
  let prevZone = startZone
  let rough = false
  let driveMin = 0
  let driveMiles = 0, milesMountain = 0, milesHighway = 0
  let hikeMiles = 0
  let unknown = false
  let prevPlace = startPlace
  const costs: DayCosts = { gas: 0, lodging: 0, food: 0, activities: 0, parking: 0 }
  const dayWarnings: Warning[] = []

  // sun times for the mountains (Eastern) or the start for travel days
  const sunRef = trip.days[index] && isMountain(endPlace) ? [35.65, -83.5] : [startEp.ll[0], startEp.ll[1]]
  const sun = sunTimesUTC(date, sunRef[0], sunRef[1])
  const sunZone = zoneFor(sunRef[0], sunRef[1])
  const sunrise = sun.rise + utcOffset(sunZone, date)
  const sunset = sun.set + utcOffset(sunZone, date)

  const addLeg = (leg: Leg, from: Place, to: Place): number | null => {
    const miles = leg.distM / M_PER_MI
    const roadMiles = leg.source === 'straight' ? miles * 1.3 : miles
    driveMiles += roadMiles
    const mountain = isMountain(from) && isMountain(to)
    if (mountain) milesMountain += roadMiles; else milesHighway += roadMiles
    costs.gas += (roadMiles / (mountain ? s.mpgMountain : s.mpgHighway)) * s.gasPrice
    if (leg.durS === null) { unknown = true; return null }
    const m = (leg.durS / 60) * adj
    driveMin += m
    return m
  }

  const stops: SchedStop[] = day.stops.map((stop, i) => {
    const place = getPlace(stop.placeId, trip)
    const ep = endpointFor(place, trip)
    const leg = getLeg(prevEp, ep)
    const dm = addLeg(leg, prevPlace, place)
    if (dm === null) { rough = true; t += (leg.distM * 1.3) / M_PER_MI / 35 * 60 } else t += dm
    const zone = zoneFor(ep.ll[0], ep.ll[1])
    const zoneNote = zone !== prevZone ? (zone === 'ET' ? 'Clock moves forward 1 hour (Eastern Time)' : 'Clock moves back 1 hour (Central Time)') : undefined
    const arriveLocal = t + utcOffset(zone, date)
    t += stop.durationMin
    const departLocal = t + utcOffset(zone, date)
    const warnings: Warning[] = []

    if (place.seasonal?.closedMonths?.includes(month)) warnings.push({ level: 'bad', text: `Usually closed in ${MONTHS[month]}: ${place.seasonal.note}` })
    else if (place.seasonal?.note) warnings.push({ level: 'info', text: place.seasonal.note })
    if (place.cadesLoop && month >= 5 && month <= 9 && weekday(date) === 3)
      warnings.push({ level: 'bad', text: 'Wednesday: Cades Cove Loop has been closed to cars on Wednesdays May–September. Move this to another day or plan to bike/walk.' })
    if (place.hike) {
      hikeMiles += place.hike.miRT
      if (DIFF_RANK[place.hike.difficulty] > DIFF_RANK[s.maxDifficulty]) warnings.push({ level: 'warn', text: `Rated ${place.hike.difficulty}, above your ${s.maxDifficulty} limit.` })
      const hikeEnd = departLocal
      if (arriveLocal > sunset - 20) warnings.push({ level: 'bad', text: 'Starts after dark. Move earlier or skip.' })
      else if (hikeEnd > sunset + 15 && place.bestTime !== 'sunset') warnings.push({ level: 'warn', text: 'Finishes after sunset: bring a headlamp or start earlier.' })
    }
    if (place.bestTime === 'sunset' && Math.abs(departLocal - 10 - sunset) > 75) warnings.push({ level: 'info', text: 'Best near sunset (see the day header for the time).' })
    if (place.bestTime === 'sunrise' && arriveLocal - sunrise > 90) warnings.push({ level: 'info', text: 'Best around sunrise for wildlife and light.' })
    if (place.lodging) warnings.push({ level: 'info', text: 'This is a lodging place used as a stop.' })

    const perPerson = stop.cost * s.travelers
    if (place.meal || place.category === 'food') costs.food += perPerson
    else costs.activities += perPerson
    costs.parking += place.parkingCost ?? 0

    const res: SchedStop = { stop, place, index: i, ep, legIn: leg, driveMin: dm, arrive: arriveLocal, depart: departLocal, zone, zoneNote, rough, warnings, trail: trailFor(place) }
    prevEp = ep; prevZone = zone; prevPlace = place
    return res
  })

  const endEp = endpointFor(endPlace, trip)
  const endLeg = getLeg(prevEp, endEp)
  const endDm = addLeg(endLeg, prevPlace, endPlace)
  if (endDm === null) { rough = true; t += (endLeg.distM * 1.3) / M_PER_MI / 35 * 60 } else t += endDm
  const endZone = zoneFor(endEp.ll[0], endEp.ll[1])
  const endZoneNote = endZone !== prevZone ? (endZone === 'ET' ? 'Clock moves forward 1 hour (Eastern Time)' : 'Clock moves back 1 hour (Central Time)') : undefined
  const endArrive = t + utcOffset(endZone, date)

  if (endPlace.lodging) {
    costs.lodging = nightlyCost(endPlace, date, trip)
    if (endPlace.lodging.kind === 'Campground' && endArrive > 21 * 60 + 30)
      dayWarnings.push({ level: 'warn', text: `Reaching camp after 9:30 pm, in the dark and near quiet hours (10 pm). Have your site number saved offline and set up the car bed before you leave, or trim a stop.` })
    if (endPlace.lodging.openMonths && !endPlace.lodging.openMonths.includes(month))
      dayWarnings.push({ level: 'bad', text: `${endPlace.name} is usually closed in ${MONTHS[month]}.` })
  }
  // a park day = a day you park somewhere in the park besides your own campsite (that is what the tag covers)
  const inPark = stops.some((x) => x.place.inPark)

  if (driveMin > 9 * 60) dayWarnings.push({ level: 'warn', text: `About ${Math.round(driveMin / 60)} hours behind the wheel. Share driving, rest every 2 hours, or consider breaking the drive with a night en route.` })
  if (endArrive > 22 * 60) dayWarnings.push({ level: 'warn', text: 'Arrives after 10 pm. Trim stops or leave earlier.' })
  if (unknown) dayWarnings.push({ level: 'info', text: 'Some legs have no routing data, so times after them are rough (shown with ~).' })
  const anyWarn = stops.some((x) => x.warnings.some((w) => w.level === 'bad'))
  if (anyWarn) dayWarnings.push({ level: 'bad', text: 'One or more stops are likely closed or blocked on this date.' })

  return {
    index, day, date, startPlace, startEp, departLocal: parseHM(day.departTime), startZone, stops, endPlace, endEp, endLeg, endDriveMin: endDm,
    endArrive, endZone, endRough: rough, endZoneNote, driveMin, driveMiles, hikeMiles, hasUnknownDrive: unknown, inPark,
    sunrise, sunset, warnings: dayWarnings, costs, milesMountain, milesHighway,
  }
}

export function scheduleTrip(trip: Trip, lodgingOverride?: string[]): DaySched[] {
  return trip.days.map((_, i) => scheduleDay(trip, i, lodgingOverride))
}
