export type LatLng = [number, number]

export type Pref =
  | 'waterfalls'
  | 'views'
  | 'hiking'
  | 'wildlife'
  | 'history'
  | 'towns'
  | 'food'
  | 'photography'
  | 'paid'

export type Category =
  | 'home'
  | 'roadstop'
  | 'hike'
  | 'overlook'
  | 'scenic'
  | 'history'
  | 'visitor'
  | 'food'
  | 'lodging'
  | 'town'
  | 'paid'

export type Area = 'Home' | 'En route' | 'Tennessee side' | 'Townsend & Cades Cove' | 'North Carolina side'

export type Difficulty = 'Easy' | 'Moderate' | 'Strenuous'

export interface HikeInfo {
  /** key into trails.json (real OSM trail geometry from the trailhead) */
  trailId?: string
  /** round-trip miles as published by NPS / standard trail guides */
  miRT: number
  gainFt?: number
  difficulty: Difficulty
  /** where the published figure comes from */
  source: string
  loop?: boolean
}

export interface LodgingInfo {
  kind: 'Motel' | 'Hotel' | 'Inn' | 'Campground'
  /** off-peak weekday estimate, before tax */
  nightly: number
  booking: string
  /** months the place is open (campgrounds); omit = year-round */
  openMonths?: number[]
}

export interface Place {
  id: string
  name: string
  /** routing node id in the bundled route data (defaults to id) */
  node?: string
  lat: number
  lon: number
  area: Area
  category: Category
  tags: Pref[]
  summary: string
  details: string
  /** estimated cost per person in USD (meals, tickets) */
  cost: number
  costNote?: string
  /** suggested time at the stop, minutes */
  durationMin: number
  hike?: HikeInfo
  lodging?: LodgingInfo
  meal?: 'breakfast' | 'lunch' | 'dinner' | 'groceries' | 'snack'
  parking: string
  /** paid parking for the vehicle, USD (not the park tag) */
  parkingCost?: number
  accessibility: string
  reservations: string
  safety?: string[]
  seasonal?: { closedMonths?: number[]; note: string }
  /** Cades Cove Loop stops affected by vehicle-free Wednesdays */
  cadesLoop?: boolean
  /** inside Great Smoky Mountains NP: needs the park parking tag */
  inPark: boolean
  hiddenGem?: boolean
  bestTime?: 'sunrise' | 'sunset' | 'morning' | 'evening'
  /** true when this is a generic example (e.g. "budget motel") rather than a specific business */
  example?: boolean
  link?: string
  custom?: boolean
}

export interface Stop {
  uid: string
  placeId: string
  durationMin: number
  /** per-person cost override */
  cost: number
  note?: string
}

export interface Day {
  id: string
  title: string
  /** HH:MM local time at the start location */
  departTime: string
  stops: Stop[]
  /** overnight place id; 'home' for the last day */
  lodgingId: string
  notes: string
}

export type GearStatus = 'have' | 'borrow' | 'buy' | 'skip'

export interface ChecklistItem {
  id: string
  group: string
  text: string
  done: boolean
  /** 'gear' = something to pack (have/borrow/buy); 'task' = something to do */
  kind?: 'gear' | 'task'
  status?: GearStatus
  /** estimated typical price in USD (not a quote) */
  price?: number
  /** who you're borrowing it from */
  from?: string
  note?: string
  optional?: boolean
  /** shopping search phrase used for store links */
  query?: string
  /** a specific product page found for this item */
  link?: string
  linkLabel?: string
}

export interface ExtraExpense {
  id: string
  label: string
  amount: number
}

export interface Settings {
  budget: number
  travelers: number
  gasPrice: number
  mpgHighway: number
  mpgMountain: number
  /** percent added to / removed from routed drive times */
  driveAdjustPct: number
  lodgingTaxPct: number
  /** apply seasonal lodging price multipliers */
  seasonalPricing: boolean
  parkingTag: 'auto' | 'daily' | 'weekly' | 'annual' | 'have'
  emergencyReserve: number
  snacksPerDay: number
  extras: ExtraExpense[]
  prefs: Pref[]
  /** 0 = favour scenic driving, 100 = favour hiking */
  hikeBias: number
  maxDifficulty: Difficulty
  defaultDepart: string
  /** include checklist items marked Buy in the trip budget */
  gearInBudget?: boolean
}

export interface Trip {
  version: 1
  name: string
  destination: string
  startDate: string
  datesConfirmed: boolean
  home: { name: string; lat: number; lon: number }
  days: Day[]
  unscheduled: Stop[]
  settings: Settings
  customPlaces: Place[]
  checklist: ChecklistItem[]
  /** your own nightly-rate quotes, by lodging id */
  rates?: Record<string, number>
}

export type LegSource = 'stored' | 'live' | 'matrix' | 'straight' | 'same'

export interface Leg {
  from: string
  to: string
  distM: number
  /** seconds; null when no routing data exists */
  durS: number | null
  coords: LatLng[]
  source: LegSource
}
