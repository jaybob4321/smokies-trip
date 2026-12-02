import type { ChecklistItem, Day, GearStatus, Stop, Trip } from '../types'
import { PLACE_INDEX } from './places'

let n = 0
export const uid = (prefix = 's') => `${prefix}${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const makeStop = (placeId: string, durationMin?: number, note?: string): Stop => {
  const pl = PLACE_INDEX[placeId]
  return { uid: uid(), placeId, durationMin: durationMin ?? pl?.durationMin ?? 30, cost: pl?.cost ?? 0, note }
}

const day = (title: string, departTime: string, lodgingId: string, stops: Stop[], notes = ''): Day => ({
  id: uid('d'), title, departTime, lodgingId, stops, notes,
})

/** Selected September itinerary. Prices are estimates; no reservations are implied. */
export function sampleDays(): Day[] {
  return [
    day('Drive to the Smokies', '05:00', 'camp-cades', [
      makeStop('hattiesburg'),
      makeStop('al-welcome-i59'),
      makeStop('birmingham', 45),
      makeStop('chattanooga', 30),
      makeStop('sweetwater'),
    ], 'Longest day of the trip. Swap drivers if you can; a break about every 2 hours is built in. Quick cooler dinner when you reach camp.'),
    day('Cades Cove & the quiet side', '07:20', 'camp-cades', [
      makeStop('cades-entry', 30, 'Enter around the September sunrise; wait if the loop gate has not opened yet.'),
      makeStop('oliver'),
      makeStop('abrams'),
      makeStop('cades-picnic'),
      makeStop('cablemill', 25),
      makeStop('spruceflat'),
      makeStop('sinks'),
      makeStop('meigs'),
      makeStop('metcalf', 25, 'Short walk to the Little Greenbrier School.'),
      makeStop('elkmont', 30),
      makeStop('townsend'),
      makeStop('lookrock', 60, 'Sunset from the tower. Bring the headlamp for the walk back.'),
    ]),
    day('Newfound Gap Road to the crest', '06:15', 'camp-elkmont', [
      makeStop('sugarlands', 20, 'Show the parking tag; check road status.'),
      makeStop('alum', 240, 'Start by 8 am for parking. Pack lunch for the bluffs.'),
      makeStop('newfound'),
      makeStop('kuwohi'),
      makeStop('andrews', 150, 'Same parking lot as Kuwohi.'),
      makeStop('chimneys-picnic', 75, 'Cooler dinner by the river.'),
      makeStop('morton', 45, 'Sunset over the valley, then 35 min to Elkmont.'),
    ]),
    day('Rainbow Falls & Chimney Tops', '06:45', 'camp-elkmont', [
      makeStop('rainbow', 210, 'Be on the trail by 7:30 am: the lot fills by about 9.'),
      makeStop('chimneys-picnic', 45, 'Cooler lunch by the river.'),
      makeStop('chimneys', 150, 'Very steep. The lot fills early, so you may have to wait a few minutes for a space.'),
      makeStop('sugarlands', 30, 'Easy wind-down: exhibits, the park film and restrooms.'),
    ], 'Big climbing day (about 2,900 ft). Cooler dinner and an easy evening at camp. Second night at Elkmont.'),
    day('Roaring Fork, Greenbrier, then North Carolina', '07:15', 'camp-smokemont', [
      makeStop('ogle', 30),
      makeStop('grotto'),
      makeStop('porters', 150, 'Pack lunch for the trail.'),
      makeStop('oconaluftee'),
      makeStop('mingus'),
      makeStop('mingo'),
      makeStop('soco'),
      makeStop('waterrock', 45, 'Sunset on the Blue Ridge Parkway.'),
    ], 'Pack up the Elkmont site before leaving. Cooler dinner at Waterrock Knob or Smokemont.'),
    day('Cherokee, Deep Creek & Bryson City', '09:00', 'camp-smokemont', [
      makeStop('museumcherokee'),
      makeStop('luftee-river', 90),
      makeStop('deepcreek', 210, 'Full walk: Tom Branch, Indian Creek and Juney Whank Falls. Picnic lunch by the creek.'),
      makeStop('brysoncity', 120, 'Stroll Main Street and the old depot, then dinner.'),
      makeStop('oconaluftee', 60, 'Elk often graze the fields here at dusk.'),
    ]),
    day('Cataloochee Valley: history & elk at dusk', '11:00', 'camp-smokemont', [
      makeStop('oconaluftee-picnic', 30, 'Early lunch from the cooler before the drive (or pack it for the Palmer House lawn).'),
      makeStop('maggie-gas'),
      makeStop('palmer-house'),
      makeStop('palmer-chapel'),
      makeStop('beech-grove'),
      makeStop('caldwell-house'),
      makeStop('woody', 105),
      makeStop('catal-elk', 90, 'Leave by about 7 pm for the earlier September sunset; get through the gravel stretch before dark.'),
    ], 'Slow morning at camp. No gas, food or cell service in Cataloochee: fill up in Maggie Valley and bring snacks and water.'),
    day('Road to Nowhere, then drive home', '05:45', 'home', [
      makeStop('road-to-nowhere', 45, 'Arrive around sunrise; walk through the tunnel with your headlamp.'),
      makeStop('clayton'),
      makeStop('atlanta'),
      makeStop('al-welcome-i85'),
      makeStop('montgomery'),
      makeStop('evergreen'),
      makeStop('ms-welcome-i10'),
    ], 'Second long drive with a break about every 2 hours. Pack up the Smokemont site the night before and leave by 5:45 am. The September sunrise stop puts arrival home around 9:35 pm Central, before traffic or extra breaks.'),
  ]
}

type GearOpts = { note?: string; optional?: boolean; query?: string; link?: string; linkLabel?: string }
const task = (group: string, text: string, note?: string): ChecklistItem => ({ id: uid('c'), group, text, done: false, kind: 'task', note })
const gear = (group: string, text: string, status: GearStatus, price: number, o: GearOpts = {}): ChecklistItem =>
  ({ id: uid('c'), group, text, done: false, kind: 'gear', status, price, from: '', note: o.note, optional: o.optional, query: o.query ?? text, link: o.link, linkLabel: o.linkLabel })

export const CHECKLIST_GROUPS = [
  'Reservations & documents', 'Before you go', 'Car prep',
  'Sleeping in the car', 'Camp kitchen & food', 'Clothing', 'Hiking', 'Car & safety', 'Health & hygiene', 'Tech & navigation',
]

/** Complete car-camping list. Prices are typical budget-store prices (estimates), not quotes. */
export function sampleChecklist(): ChecklistItem[] {
  const S = 'Sleeping in the car', K = 'Camp kitchen & food', C = 'Clothing', H = 'Hiking', V = 'Car & safety', P = 'Health & hygiene', T = 'Tech & navigation'
  return [
    task('Reservations & documents', 'Reserve all 7 campsite nights on Recreation.gov (Cades Cove ×2, Elkmont ×2, Smokemont ×3)', 'Cost is already in the budget under Lodging'),
    task('Reservations & documents', 'Buy the park parking tag ($15 weekly) on Recreation.gov or at a visitor center', 'Already in the budget under Parking'),
    task('Reservations & documents', 'Screenshot every reservation and site number (no cell signal in most of the park)'),
    task('Reservations & documents', "Driver's license, car registration and insurance card in the glovebox"),
    task('Reservations & documents', 'Bring $20–40 in small cash (firewood stands, donation boxes, small shops)'),
    task('Reservations & documents', 'Check whether Laurel Falls or any trail needs a timed parking reservation'),

    task('Before you go', 'Set your real trip dates in Trip controls'),
    task('Before you go', 'Test-sleep one night in the Rogue Sport with the rear seats folded: check length, flatness, airflow'),
    task('Before you go', 'Check NPS road & trail closures the week before (nps.gov/grsm)'),
    task('Before you go', 'Check the mountain forecast: Newfound Gap runs 10–20°F colder than Gatlinburg'),
    task('Before you go', 'Download offline Google/Apple maps for the park and the drive'),
    task('Before you go', 'Share the itinerary and campsite numbers with someone at home'),

    task('Car prep', 'Oil change or check (≈1,600 miles round trip)', 'About $50–80 if one is due; not in the budget'),
    task('Car prep', 'Check tire pressure and tread; make sure the spare is inflated'),
    task('Car prep', 'Top off washer fluid and coolant; test brakes'),
    task('Car prep', 'Fill up before entering the park: there are no gas stations inside'),
    task('Car prep', 'On long downhill grades use low gear (L / manual mode), not the brakes'),

    gear(S, 'Sleeping bag rated 30–40°F', 'borrow', 35, { note: 'Pick: Ozark Trail 30°F mummy bag, ~$35 on rollback (Nov 2026 listing). Spring nights can hit the 30s; bring a blanket too.', query: 'sleeping bag 30 degree', link: 'https://www.walmart.com/ip/Ozark-Trail-30-Degree-Cold-Weather-Mummy-Sleeping-Bag-with-Soft-Liner-Blue-85-x33/2755268810', linkLabel: 'Ozark Trail 30°F bag — Walmart' }),
    gear(S, 'Sleeping pad or foam mattress for the cargo area', 'borrow', 56, { note: 'Pick: 3" self-inflating pad, 26" × 76", R-value 9.5, listed $55.99. Measure the folded-down cargo floor first.', query: 'self inflating sleeping pad', link: 'https://www.walmart.com/ip/Self-Inflating-Sleeping-Pad-Camping-3-Ultra-Thick-Outdoor-Camping-Mat-Pillow-9-5-R-Value-Insulated-All-Season-Foam-Camping-Mattress-Camping-Travel-Te/20288270575?classType=VARIANT', linkLabel: '3" self-inflating pad — Walmart' }),
    gear(S, 'Pillow and an extra blanket', 'have', 0),
    gear(S, 'Window bug screens / mesh window socks (2)', 'buy', 16, { note: 'Pick: Wushade universal stretch window socks, 4-pack (price not confirmed). Lets you crack windows to stop condensation; check the size against your rear door glass.', query: 'car window mesh sock rear', link: 'https://www.amazon.com/Universal-Screens-Wushade-Anti-uv-Protect/dp/B0979K2HPK', linkLabel: 'Wushade window socks — Amazon' }),
    gear(S, 'Window covers for privacy (reflective sunshades or Reflectix roll)', 'buy', 34, { note: 'Cheapest: Reflectix 24 in × 25 ft roll, $34.13 at Home Depot; cut it to fit every window. Custom-fit option: Snap Shades for the Rogue Sport (price not confirmed).', query: 'reflectix insulation roll 24 inch', link: 'https://www.homedepot.com/p/Reflectix-24-in-x-25-ft-Double-Reflective-Insulation-Roll-with-Staple-Tab-Edge-ST24025/100020855', linkLabel: 'Reflectix roll — Home Depot' }),
    gear(S, 'Battery lantern', 'borrow', 15, { query: 'led camping lantern battery' }),
    gear(S, 'Headlamp + spare batteries', 'buy', 12, { note: 'Also for sunset hikes', query: 'led headlamp' }),
    gear(S, 'Earplugs + sleep mask', 'buy', 8, { query: 'earplugs sleep mask set' }),
    gear(S, 'Small battery fan', 'skip', 15, { optional: true, note: 'Only needed for summer trips', query: 'battery clip fan usb' }),

    gear(K, 'Cooler (about 45 qt)', 'borrow', 45, { query: 'cooler 45 quart' }),
    gear(K, 'Camp stove (single-burner butane is fine)', 'borrow', 28, { query: 'single burner butane camp stove' }),
    gear(K, 'Stove fuel (2 canisters)', 'buy', 12, { note: 'Match the fuel to the stove you borrow', query: 'butane fuel canister 4 pack' }),
    gear(K, 'Lighter or waterproof matches', 'buy', 3, { query: 'bic lighter' }),
    gear(K, 'Pot or pan, spatula, utensils, sharp knife', 'have', 0, { note: 'Take them from your kitchen' }),
    gear(K, 'Plates, bowl, mug', 'have', 0),
    gear(K, 'Biodegradable soap + sponge', 'buy', 6, { query: 'biodegradable camp soap' }),
    gear(K, 'Paper towels, foil, zip bags, trash bags', 'buy', 9, { query: 'heavy duty trash bags 13 gallon' }),
    gear(K, 'Lidded plastic tote to keep food closed in the car', 'have', 0, { note: 'Food stays in the closed car: bears visit campgrounds' }),
    gear(K, 'Water: 2–3 gallon jugs (refill at campground spigots)', 'buy', 4, { query: 'gallon drinking water' }),
    gear(K, 'Camp chair', 'borrow', 15, { query: 'folding camp chair' }),
    gear(K, 'Groceries, ice, firewood', 'have', 0, { note: 'Already in the budget (Food & Other)' }),

    gear(C, 'Rain jacket', 'have', 30, { query: 'packable rain jacket' }),
    gear(C, 'Fleece or puffy jacket', 'have', 25, { query: 'fleece jacket' }),
    gear(C, 'Warm hat + light gloves (for nights and the crest)', 'buy', 10, { query: 'beanie and gloves set' }),
    gear(C, 'Wool or synthetic hiking socks (3 pairs)', 'buy', 15, { query: 'wool hiking socks 3 pack' }),
    gear(C, 'Broken-in hiking shoes or trail runners', 'have', 0),
    gear(C, 'Quick-dry pants/shorts and shirts for 5 days', 'have', 0),
    gear(C, 'Base layer or sweats to sleep in', 'have', 0),
    gear(C, 'Camp shoes / flip-flops', 'have', 0),
    gear(C, 'Rain poncho (backup)', 'buy', 5, { query: 'rain poncho' }),

    gear(H, 'Daypack', 'have', 25, { query: 'hiking daypack 20l' }),
    gear(H, 'Water bottles holding 2 L total', 'have', 0),
    gear(H, 'Trekking poles (steep Alum Cave / Chimney Tops descents)', 'skip', 25, { optional: true, query: 'trekking poles pair' }),
    gear(H, 'Microspikes (winter / early-spring ice only)', 'skip', 25, { optional: true, query: 'microspikes traction cleats' }),
    gear(H, 'Paper park map', 'buy', 1, { note: '$1 suggested donation at any park visitor center', query: '' }),

    gear(V, 'Jump starter or jumper cables', 'borrow', 40, { query: 'portable jump starter' }),
    gear(V, 'Tire pressure gauge', 'buy', 5, { query: 'tire pressure gauge' }),
    gear(V, 'Car phone charger + phone mount', 'have', 0),
    gear(V, 'Basic emergency kit: blanket, flashlight, water in the car', 'have', 0),

    gear(P, 'First-aid kit with blister pads', 'buy', 15, { query: 'first aid kit hiking' }),
    gear(P, 'Sunscreen + bug spray', 'buy', 12, { query: 'sunscreen and insect repellent' }),
    gear(P, 'Toiletries, prescription meds, glasses/contacts', 'have', 0),
    gear(P, 'Body wipes + hand sanitizer (campgrounds have no showers)', 'buy', 8, { query: 'body wipes camping' }),
    gear(P, 'Quick-dry towel', 'have', 12, { note: 'A regular bath towel from home works', query: 'microfiber camping towel' }),
    gear(P, 'Toilet paper roll (backup for trailheads)', 'have', 0),

    gear(T, 'Power bank (10,000 mAh+)', 'borrow', 20, { query: 'power bank 10000mah' }),
    gear(T, 'Phone cables for car and power bank', 'have', 0),
  ]
}

export const DEFAULT_START = '2027-09-20'

/** Update only recognizable, unedited April timing; keep personal stops and edits. */
export function septemberTiming(days: Day[]): Day[] {
  const fresh = sampleDays()
  const previousDepart = ['05:00', '06:15', '06:30', '06:45', '07:30', '09:45', '11:30', '05:30']
  const oldDurations: Record<string, number> = { 'cades-entry': 50, cablemill: 35, metcalf: 40, elkmont: 60 }
  return days.map((d, i) => {
    const next = fresh[i]
    if (!next || d.title !== next.title || d.departTime !== previousDepart[i] || d.stops.map((s) => s.placeId).join('|') !== next.stops.map((s) => s.placeId).join('|')) return d
    return { ...d, departTime: next.departTime, stops: d.stops.map((s) => {
      const replacement = next.stops.find((n) => n.placeId === s.placeId)!
      return { ...s, ...(i === 1 && s.durationMin === oldDurations[s.placeId] ? { durationMin: replacement.durationMin } : {}),
        ...(s.note === 'Enter around sunrise for wildlife.' || s.note === 'Leave by about 7:30 pm so the gravel stretch is behind you before dark.' ? { note: replacement.note } : {}) }
    }), ...(i === 7 && d.notes.includes('leave by 5:30 am') ? { notes: next.notes } : {}) }
  })
}

export function sampleTrip(): Trip {
  return {
    version: 1,
    name: 'Mountain Trip',
    destination: 'Great Smoky Mountains (TN / NC)',
    startDate: DEFAULT_START,
    datesConfirmed: true,
    home: { name: 'Metairie, LA', lat: 29.98999, lon: -90.15054 },
    days: sampleDays(),
    unscheduled: [makeStop('pancakepantry', 50, 'Breakfast treat: about $20 with parking'), makeStop('peters', 45, 'Breakfast treat: about $14'), makeStop('gatlinburg'), makeStop('cades-entry', 60, 'Second loop at dusk')],
    settings: {
      budget: 700,
      travelers: 1,
      gasPrice: 3.0,
      mpgHighway: 31,
      mpgMountain: 25,
      driveAdjustPct: 0,
      lodgingTaxPct: 12,
      seasonalPricing: true,
      parkingTag: 'auto',
      emergencyReserve: 50,
      snacksPerDay: 0,
      extras: [
        { id: uid('x'), label: 'Ice & cooler restocks', amount: 15 },
        { id: uid('x'), label: 'Certified firewood (bought locally)', amount: 16 },
        { id: uid('x'), label: 'Pay showers / laundromat in town (optional)', amount: 10 },
      ],
      prefs: ['waterfalls', 'views', 'hiking', 'wildlife'],
      hikeBias: 60,
      maxDifficulty: 'Strenuous',
      defaultDepart: '07:00',
      gearInBudget: false,
    },
    customPlaces: [],
    checklist: sampleChecklist(),
  }
}
