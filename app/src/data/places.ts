import coords from './coords.json'
import type { Place } from '../types'

/*
 * Activity & place catalog for the Great Smoky Mountains trip.
 *
 * Coordinates come from OpenStreetMap (geocoded Nov 2026).
 * Costs, durations and lodging prices are ESTIMATES for planning only — none are verified quotes.
 * Trail distances are published NPS / standard trail-guide figures; the map line is the real OSM trail.
 * Seasonal closures follow the park's usual pattern; always confirm current status with the NPS.
 */

const N = { ...coords.drive, ...coords.corridor } as unknown as Record<string, [number, number]>
type Base = Omit<Place, 'lat' | 'lon'> & { node?: string }
const p = (b: Base): Place => {
  const n = N[b.node ?? b.id]
  if (!n) throw new Error('missing coords for ' + b.id)
  return { ...b, lat: n[0], lon: n[1] }
}

const TAG_NOTE = 'Park parking tag required to park more than 15 minutes ($5 day / $15 week / $40 year).'
const CARCAMP = [
  'Sleeping in your car is allowed on your reserved campsite only — not at overlooks, trailheads or pull-offs.',
  'Keep all food, coolers and toiletries inside the closed car when not cooking; bears visit campgrounds.',
  'Only heat-treated, certified firewood may be brought in: buy bundles locally.',
  'Quiet hours 10 pm–6 am. Crack windows (with bug screens) to limit condensation.',
]
const BEAR = 'Black bears are common: keep 50 yards away, never leave food in sight in the car.'

export const PLACES: Place[] = [
  // ───────────── Home & road trip ─────────────
  p({
    id: 'home', name: 'Home — Metairie, LA', area: 'Home', category: 'home', tags: [], inPark: false,
    summary: 'Start and finish of the road trip.', details: 'Set your exact address in Trip settings for door-to-door routing.',
    cost: 0, durationMin: 0, parking: 'Home driveway', accessibility: '—', reservations: 'None',
  }),
  p({
    id: 'hattiesburg', name: 'Hattiesburg gas & breakfast stop', area: 'En route', category: 'roadstop', tags: ['food'], inPark: false,
    summary: 'First fuel-up on I-59, about two hours out.', details: 'Fill the tank here: Mississippi fuel is usually cheaper than Tennessee. Grab breakfast to go and stretch for 10 minutes.',
    cost: 9, costNote: 'breakfast to go, est.', durationMin: 20, meal: 'breakfast', parking: 'Free at gas stations', accessibility: 'Accessible restrooms at most travel centers', reservations: 'None', example: true,
  }),
  p({
    id: 'birmingham', name: 'Railroad Park, Birmingham', area: 'En route', category: 'roadstop', tags: ['towns', 'food'], inPark: false,
    summary: 'Free downtown park to eat lunch and walk off the first 5–6 hours.', details: 'A 19-acre green space beside the rail line, a few minutes off I-59/I-20. Pick up a cheap lunch nearby or eat from your cooler on the lawn.',
    cost: 13, costNote: 'casual lunch, est.', durationMin: 50, meal: 'lunch', parking: 'Street meters around the park (a few dollars); free on some streets', parkingCost: 2, accessibility: 'Paved, flat paths', reservations: 'None', link: 'https://www.railroadpark.org/',
  }),
  p({
    id: 'chattanooga', name: 'Walnut Street Bridge, Chattanooga', area: 'En route', category: 'roadstop', tags: ['towns', 'photography', 'views'], inPark: false,
    summary: 'Free pedestrian bridge over the Tennessee River; stretch your legs before the last leg.', details: 'Walk across to the North Shore and back (about 0.9 mi round trip). Clock moves forward one hour here: Chattanooga is on Eastern Time.',
    cost: 0, durationMin: 40, parking: 'Metered/paid lots downtown, est. $3', parkingCost: 3, accessibility: 'Wide, paved, gentle grade', reservations: 'None', hiddenGem: false,
  }),
  p({
    id: 'al-welcome-i59', name: 'Alabama Welcome Center (Sumter) — I-20/59', area: 'En route', category: 'roadstop', tags: [], inPark: false,
    summary: 'Official state rest area just after you cross into Alabama, about 4 hours from home.', details: 'Clean restrooms, travel brochures, vending machines, picnic tables and a pet area. Restrooms, maps and vending; free. Walk a lap, drink water, swap drivers if you can.',
    cost: 0, durationMin: 15, parking: 'Free, large lot', accessibility: 'Accessible restrooms and walkways', reservations: 'None',
  }),
  p({
    id: 'sweetwater', name: 'Sweetwater, TN gas, groceries & ice (I-75)', area: 'En route', category: 'food', tags: ['food'], inPark: false,
    summary: 'Fill the tank and do the big grocery run here, about 1½ hours past Chattanooga and 1¾ hours from camp.', details: 'Shop at a full-size grocery store near the interstate (check its hours before you go). Buy food for 7 days of no-cook breakfasts, sandwich lunches and simple camp-stove dinners, plus water and ice. Fill the gas tank: there are no gas stations inside the park. Buy certified firewood near the park or at the campground store, not here.',
    cost: 94, costNote: 'est. groceries for 7 days', durationMin: 45, meal: 'groceries', parking: 'Free', accessibility: 'Accessible', reservations: 'None', example: true,
  }),
  p({
    id: 'clayton', name: 'Clayton, GA coffee & restroom (US-441)', area: 'En route', category: 'roadstop', tags: ['towns'], inPark: false,
    summary: 'First break of the drive home, about 1½ hours after leaving camp.', details: 'Small mountain town on US-441 with gas stations and coffee. Eat your cooler breakfast here, use the restroom and top off the tank (Georgia gas is usually cheaper than in the mountains).',
    cost: 0, costNote: 'breakfast from the cooler', durationMin: 25, parking: 'Free at gas stations and on Main Street', accessibility: 'Varies', reservations: 'None', example: true,
  }),
  p({
    id: 'al-welcome-i85', name: 'Alabama Welcome Center — I-85 (Lanett)', area: 'En route', category: 'roadstop', tags: [], inPark: false,
    summary: 'Official rest area right after you cross into Alabama, about 1½ hours past Atlanta.', details: 'Restrooms, maps and vending; free. Walk a lap, drink water, swap drivers if you can. Your phone clock will switch to Central Time somewhere in Alabama: you gain an hour.',
    cost: 0, durationMin: 20, parking: 'Free, large lot', accessibility: 'Accessible restrooms and walkways', reservations: 'None',
  }),
  p({
    id: 'evergreen', name: 'Evergreen, AL gas & stretch (I-65)', area: 'En route', category: 'roadstop', tags: [], inPark: false,
    summary: 'Quick fuel and restroom break about 1½ hours south of Montgomery.', details: 'Get gas so you can make it home without another fill-up. Short walk around the lot, then about 4½ hours of driving left with one more break.',
    cost: 0, durationMin: 15, parking: 'Free at gas stations', accessibility: 'Varies by station', reservations: 'None', example: true,
  }),
  p({
    id: 'ms-welcome-i10', name: 'Mississippi Welcome Center — I-10 (state line)', area: 'En route', category: 'roadstop', tags: [], inPark: false,
    summary: 'Last official rest area before home, just after you cross into Mississippi: about 2 hours to go.', details: 'Restrooms, maps and vending; free. Walk a lap, drink water, swap drivers if you can. This is the last long stretch, often after dark: get a snack and some caffeine if you need it.',
    cost: 0, durationMin: 20, parking: 'Free, large lot', accessibility: 'Accessible restrooms and walkways', reservations: 'None',
  }),
  p({
    id: 'atlanta', name: 'Atlanta area gas stop (I-85)', area: 'En route', category: 'roadstop', tags: [], inPark: false,
    summary: 'Quick fuel and restroom stop on the drive home.', details: 'Stop on the north side before the downtown connector, or just south of the city. You should pass through around midday; avoid Atlanta rush hour (7–9 am and 4–7 pm). Gas, restroom, refill water.',
    cost: 0, durationMin: 15, parking: 'Free at gas stations', accessibility: 'Varies', reservations: 'None', example: true,
  }),
  p({
    id: 'montgomery', name: 'Montgomery lunch & gas stop', area: 'En route', category: 'roadstop', tags: ['food'], inPark: false,
    summary: 'Halfway point on the way home; lunch and a fill-up.', details: 'Clock moves back one hour on the drive home: Alabama is on Central Time.',
    cost: 13, costNote: 'casual lunch, est.', durationMin: 45, meal: 'lunch', parking: 'Free at most restaurants', accessibility: 'Varies', reservations: 'None', example: true,
  }),

  // ───────────── Lodging (examples) ─────────────
  p({
    id: 'lodge-pf', node: 'pigeonforge', name: 'Budget motel — Pigeon Forge (example)', area: 'Tennessee side', category: 'lodging', tags: [], inPark: false,
    summary: 'Cheapest base on the Tennessee side; 20–30 min to the park entrance.', details: 'Dozens of independent and chain motels line the Parkway. Off-peak weekday rates are often $55–80; October leaf season and summer weekends cost much more.',
    cost: 0, durationMin: 0, lodging: { kind: 'Motel', nightly: 62, booking: 'Book direct or via a booking site; free cancellation recommended' },
    parking: 'Free on site at most motels', accessibility: 'Ask for a ground-floor room', reservations: 'Book ahead; prices rise on weekends', example: true,
  }),
  p({
    id: 'lodge-sev', node: 'sevierville', name: 'Chain hotel — Sevierville (example)', area: 'Tennessee side', category: 'lodging', tags: [], inPark: false,
    summary: 'Chain hotels near I-40 exit 407 with breakfast often included.', details: 'Slightly farther from the park (35–45 min) but often includes free breakfast, which saves food money.',
    cost: 0, durationMin: 0, lodging: { kind: 'Hotel', nightly: 78, booking: 'Book direct for member rates' },
    parking: 'Free on site', accessibility: 'Elevators & accessible rooms common', reservations: 'Book ahead', example: true,
  }),
  p({
    id: 'lodge-gat', node: 'gatlinburg', name: 'Budget motel — Gatlinburg (example)', area: 'Tennessee side', category: 'lodging', tags: [], inPark: false,
    summary: 'Walk to downtown and minutes from the Sugarlands entrance.', details: 'Gatlinburg is closest to Newfound Gap Road and Roaring Fork, so you save driving time, but rooms usually cost more than Pigeon Forge.',
    cost: 0, durationMin: 0, lodging: { kind: 'Motel', nightly: 92, booking: 'Book direct or via a booking site' },
    parking: 'Usually free for guests (confirm)', accessibility: 'Many older motels have stairs only', reservations: 'Book ahead', example: true,
  }),
  p({
    id: 'lodge-town', node: 'townsend', name: 'Inn or motel — Townsend (example)', area: 'Townsend & Cades Cove', category: 'lodging', tags: [], inPark: false,
    summary: '"Quiet side" base, about 25 min to Cades Cove.', details: 'Best if you want sunrise in Cades Cove. Fewer budget options and fewer restaurants than Pigeon Forge.',
    cost: 0, durationMin: 0, lodging: { kind: 'Inn', nightly: 105, booking: 'Book direct' },
    parking: 'Free on site', accessibility: 'Varies', reservations: 'Book early for weekends', example: true,
  }),
  p({
    id: 'lodge-cher', node: 'cherokee', name: 'Motel — Cherokee, NC (example)', area: 'North Carolina side', category: 'lodging', tags: [], inPark: false,
    summary: 'Base on the North Carolina side, beside the Oconaluftee entrance.', details: 'Good for elk at dawn at Oconaluftee and for Mingo Falls. Fewer food options late in the evening.',
    cost: 0, durationMin: 0, lodging: { kind: 'Motel', nightly: 85, booking: 'Book direct' },
    parking: 'Free on site', accessibility: 'Varies', reservations: 'Book ahead', example: true,
  }),
  p({
    id: 'lodge-bry', node: 'brysoncity', name: 'Motel or inn — Bryson City (example)', area: 'North Carolina side', category: 'lodging', tags: [], inPark: false,
    summary: 'Small railroad town 5 minutes from Deep Creek.', details: 'Walkable downtown with several casual restaurants. Sets you up for an early waterfall walk before the drive home.',
    cost: 0, durationMin: 0, lodging: { kind: 'Motel', nightly: 88, booking: 'Book direct' },
    parking: 'Free on site', accessibility: 'Varies', reservations: 'Book ahead', example: true,
  }),
  p({
    id: 'camp-elkmont', node: 'elkmont', name: 'Elkmont Campground (NPS)', area: 'Tennessee side', category: 'lodging', tags: ['history'], inPark: true,
    summary: 'Largest park campground, on the Little River; home of the synchronous fireflies.', details: 'Sleep in your car on a reserved site inside the park. Flush toilets and sinks, no showers. Central location: 15 min to Sugarlands and Gatlinburg, close to Little River Road. Firefly-viewing season (late May–June) needs a separate lottery permit.',
    cost: 0, durationMin: 0, lodging: { kind: 'Campground', nightly: 30, booking: 'Reserve on Recreation.gov (required)', openMonths: [3, 4, 5, 6, 7, 8, 9, 10, 11] },
    parking: 'At your site; parking tag needed', accessibility: 'Some accessible sites', reservations: 'Required — Recreation.gov', safety: CARCAMP,
  }),
  p({
    id: 'camp-cades', node: 'cadescove-camp', name: 'Cades Cove Campground (NPS)', area: 'Townsend & Cades Cove', category: 'lodging', tags: ['wildlife'], inPark: true,
    summary: 'Wake up at the Cades Cove Loop entrance for sunrise wildlife.', details: 'Open year-round. Sleep in your car on a reserved site at the start of the Cades Cove Loop, so you can be first on the loop at sunrise. Camp store with basic supplies; flush toilets, no showers.',
    cost: 0, durationMin: 0, lodging: { kind: 'Campground', nightly: 30, booking: 'Reserve on Recreation.gov (required)' },
    parking: 'At your site; parking tag needed', accessibility: 'Some accessible sites', reservations: 'Required — Recreation.gov', safety: CARCAMP,
  }),
  p({
    id: 'camp-smokemont', node: 'smokemont', name: 'Smokemont Campground (NPS)', area: 'North Carolina side', category: 'lodging', tags: [], inPark: true,
    summary: 'North Carolina side campground on the Oconaluftee River.', details: 'Sleep in your car on a reserved site on the Oconaluftee River, 10 min from the elk fields and Cherokee, 35 min to Deep Creek. Flush toilets, no showers.',
    cost: 0, durationMin: 0, lodging: { kind: 'Campground', nightly: 30, booking: 'Reserve on Recreation.gov (required)' },
    parking: 'At your site; parking tag needed', accessibility: 'Some accessible sites', reservations: 'Required — Recreation.gov', safety: CARCAMP,
  }),
  p({
    id: 'camp-deepcreek', node: 'deepcreek-th', name: 'Deep Creek Campground (NPS)', area: 'North Carolina side', category: 'lodging', tags: ['waterfalls'], inPark: true,
    summary: 'Small creekside campground at the Deep Creek waterfall trails, 5 min from Bryson City.', details: 'Sleep in your car on a reserved site and walk to Tom Branch and Indian Creek Falls at dawn. Seasonal: usually opens in spring, so check Recreation.gov for your dates.',
    cost: 0, durationMin: 0, lodging: { kind: 'Campground', nightly: 30, booking: 'Reserve on Recreation.gov (required)', openMonths: [4, 5, 6, 7, 8, 9, 10] },
    parking: 'At your site; parking tag needed', accessibility: 'Some accessible sites', reservations: 'Required — Recreation.gov', safety: CARCAMP,
  }),

  // ───────────── Tennessee side ─────────────
  p({
    id: 'sugarlands', name: 'Sugarlands Visitor Center', area: 'Tennessee side', category: 'visitor', tags: ['history'], inPark: true,
    summary: 'Main Tennessee visitor center: maps, rangers, trail and road status, parking tags.', details: 'Ask rangers about current road closures and bear activity. Free natural-history exhibits and a short film.',
    cost: 0, durationMin: 25, parking: 'Large lot; often full by 11 am in peak season. ' + TAG_NOTE, accessibility: 'Fully accessible building and paved nature trail', reservations: 'None',
    link: 'https://www.nps.gov/grsm/planyourvisit/visitorcenters.htm',
  }),
  p({
    id: 'cataract', node: 'sugarlands', name: 'Cataract Falls walk', area: 'Tennessee side', category: 'hike', tags: ['waterfalls', 'hiking'], inPark: true, hiddenGem: true,
    summary: 'Easy, flat woodland walk from Sugarlands to a small cascade. Most visitors miss it.', details: 'Follow the Fighting Creek Nature Trail from behind the visitor center, then the Cove Mountain Trail spur. A good warm-up after a long drive.',
    cost: 0, durationMin: 45, hike: { trailId: 'cataract', miRT: 1.5, gainFt: 100, difficulty: 'Easy', source: 'Common trail-guide figure' },
    parking: 'Sugarlands Visitor Center lot. ' + TAG_NOTE, accessibility: 'Mostly flat dirt path with roots', reservations: 'None',
  }),
  p({
    id: 'alum', node: 'alum-th', name: 'Alum Cave Trail to Alum Cave Bluffs', area: 'Tennessee side', category: 'hike', tags: ['hiking', 'views', 'photography'], inPark: true,
    summary: 'The park\'s signature hike: log bridges, Arch Rock\'s stone stairs, Inspiration Point views and a huge overhanging bluff.', details: 'Turn around at the bluffs (2.3 mi) or continue 2.7 mi more to Mount LeConte for the full 10-mile day. Arrive before 8 am for parking.',
    cost: 0, durationMin: 240, hike: { trailId: 'alum', miRT: 4.6, gainFt: 1125, difficulty: 'Moderate', source: 'NPS trail figures' },
    parking: 'Two small lots on Newfound Gap Rd; full by 8–9 am most days. ' + TAG_NOTE, accessibility: 'Rocky, steep sections, stone steps', reservations: 'None',
    safety: ['Icy sections at Arch Rock in winter and early spring: microspikes recommended.', 'Steep drop-offs near Inspiration Point.', BEAR],
  }),
  p({
    id: 'chimneys', node: 'chimneys-th', name: 'Chimney Tops Trail (to observation point)', area: 'Tennessee side', category: 'hike', tags: ['hiking', 'views'], inPark: true,
    summary: 'Short but very steep climb to a viewpoint facing the rock pinnacles.', details: 'The summit pinnacles have been closed since the 2016 wildfire; the trail ends at an observation point. Count on stairs and lots of elevation in a short distance.',
    cost: 0, durationMin: 150, hike: { trailId: 'chimneys', miRT: 3.3, gainFt: 1400, difficulty: 'Strenuous', source: 'NPS trail figures' },
    parking: 'Trailhead lot on Newfound Gap Rd; fills early. ' + TAG_NOTE, accessibility: 'Steep, many steps', reservations: 'None',
    safety: ['Do not go past the barriers at the end of the trail.', 'Very steep: allow extra time.'],
  }),
  p({
    id: 'chimneys-picnic', name: 'Chimneys Picnic Area', area: 'Tennessee side', category: 'food', tags: ['food'], inPark: true, hiddenGem: true,
    summary: 'Riverside picnic tables beside cascading Little Pigeon River.', details: 'Bring lunch from the cooler. Restrooms and grills on site.',
    cost: 0, costNote: 'from groceries', durationMin: 45, meal: 'lunch', parking: 'Picnic area lot. ' + TAG_NOTE, accessibility: 'Some accessible tables', reservations: 'None',
    seasonal: { closedMonths: [12, 1, 2], note: 'Picnic area usually closed in winter.' }, safety: [BEAR],
  }),
  p({
    id: 'morton', name: 'Morton Overlook (sunset)', area: 'Tennessee side', category: 'overlook', tags: ['views', 'photography'], inPark: true, hiddenGem: true, bestTime: 'sunset',
    summary: 'Roadside pull-off with one of the best sunset views down the valley toward Gatlinburg.', details: 'Arrive 30–40 minutes before sunset; the pull-off is small. Bring a layer: it is often 10–15°F colder than Gatlinburg.',
    cost: 0, durationMin: 40, parking: 'Small pull-off, ~15 cars', accessibility: 'Viewable from the car', reservations: 'None',
    safety: ['Drive Newfound Gap Rd carefully after dark; watch for wildlife.'],
  }),
  p({
    id: 'newfound', name: 'Newfound Gap overlook', area: 'Tennessee side', category: 'overlook', tags: ['views', 'history', 'photography'], inPark: true,
    summary: 'State line on the crest of the Smokies with the Appalachian Trail crossing and the Rockefeller Memorial.', details: 'Stand with one foot in Tennessee and one in North Carolina. Walk a few hundred feet up the Appalachian Trail for a taste of it.',
    cost: 0, durationMin: 30, parking: 'Large lot; busy midday. ' + TAG_NOTE, accessibility: 'Paved overlook and restrooms', reservations: 'None',
    seasonal: { note: 'Newfound Gap Road can close temporarily for snow and ice from November to March.' },
  }),
  p({
    id: 'kuwohi', name: 'Kuwohi (Clingmans Dome) observation tower', area: 'Tennessee side', category: 'hike', tags: ['views', 'hiking', 'photography'], inPark: true, bestTime: 'sunset',
    summary: 'Highest point in the park (6,643 ft): a paved but steep half-mile walk to a spiral observation tower.', details: 'On clear days you can see over 100 miles. The road is 7 miles off Newfound Gap Rd. It can be cloudy and 15–20°F colder than the valley.',
    cost: 0, durationMin: 75, hike: { trailId: 'kuwohi-tower', miRT: 1.0, gainFt: 330, difficulty: 'Moderate', source: 'NPS trail figures' },
    parking: 'Large lot at the end of Kuwohi Rd; busy at sunset. ' + TAG_NOTE, accessibility: 'Paved but steep (up to 12% grade)', reservations: 'None',
    seasonal: { closedMonths: [12, 1, 2, 3], note: 'Kuwohi Road is closed to cars every year Dec 1 – Mar 31, and in bad weather.' },
    safety: ['Temperatures can drop fast; bring a jacket even in summer.'],
  }),
  p({
    id: 'andrews', node: 'kuwohi', name: 'Andrews Bald', area: 'Tennessee side', category: 'hike', tags: ['hiking', 'views', 'photography'], inPark: true, hiddenGem: true,
    summary: 'Grassy mountain meadow with sweeping views, famous for June azalea blooms.', details: 'Starts at the Kuwohi parking lot. Rocky trail downhill out, uphill on the way back.',
    cost: 0, durationMin: 150, hike: { trailId: 'andrews', miRT: 3.6, gainFt: 900, difficulty: 'Moderate', source: 'NPS trail figures' },
    parking: 'Kuwohi lot. ' + TAG_NOTE, accessibility: 'Rocky, uneven', reservations: 'None',
    seasonal: { closedMonths: [12, 1, 2, 3], note: 'Reached via Kuwohi Road (closed Dec 1 – Mar 31).' },
  }),
  p({
    id: 'ogle', name: 'Noah "Bud" Ogle Place & nature trail', area: 'Tennessee side', category: 'history', tags: ['history', 'hiking'], inPark: true, hiddenGem: true,
    summary: 'Pioneer homestead with a log cabin, barn and tub mill on a short loop.', details: 'On Cherokee Orchard Road at the start of the Roaring Fork area. A quick, quiet history stop.',
    cost: 0, durationMin: 40, hike: { trailId: 'ogle-nature', miRT: 0.75, difficulty: 'Easy', source: 'NPS', loop: true },
    parking: 'Small lot. ' + TAG_NOTE, accessibility: 'Uneven dirt trail', reservations: 'None',
  }),
  p({
    id: 'grotto', node: 'trillium-th', name: 'Grotto Falls (Roaring Fork Motor Nature Trail)', area: 'Tennessee side', category: 'hike', tags: ['waterfalls', 'hiking', 'photography'], inPark: true,
    summary: 'The only waterfall in the park you can walk behind, on a scenic one-way loop road.', details: 'The Roaring Fork Motor Nature Trail is a narrow one-way 5.5-mile road with old cabins and cascades. Grotto Falls is via the Trillium Gap Trail.',
    cost: 0, durationMin: 120, hike: { trailId: 'grotto', miRT: 2.6, gainFt: 585, difficulty: 'Moderate', source: 'NPS trail figures' },
    parking: 'Roadside lot that fills by mid-morning. ' + TAG_NOTE, accessibility: 'Rocky, roots, wet behind the falls', reservations: 'None',
    seasonal: { closedMonths: [12, 1, 2, 3], note: 'Roaring Fork Motor Nature Trail is closed in winter (usually Dec 1 to late March).' },
    safety: ['Rocks behind the falls are slippery.', 'Road is narrow and one-way; no RVs, but a Rogue Sport is fine.'],
  }),
  p({
    id: 'rainbow', node: 'rainbow-th', name: 'Rainbow Falls Trail', area: 'Tennessee side', category: 'hike', tags: ['waterfalls', 'hiking'], inPark: true,
    summary: 'An 80-foot waterfall at the end of a steady, rocky climb.', details: 'Rainbows appear in the mist on sunny afternoons. The trail continues to Mount LeConte.',
    cost: 0, durationMin: 210, hike: { trailId: 'rainbow', miRT: 5.4, gainFt: 1500, difficulty: 'Strenuous', source: 'NPS trail figures' },
    parking: 'Cherokee Orchard Rd lot, fills by 9 am. ' + TAG_NOTE, accessibility: 'Rocky and steep', reservations: 'None',
    seasonal: { closedMonths: [12, 1, 2], note: 'Cherokee Orchard Road access can close in winter; falls freeze in cold snaps.' },
    safety: ['Never climb on the falls: rocks are extremely slippery.'],
  }),
  p({
    id: 'porters', node: 'porters-th', name: 'Porters Creek Trail (Greenbrier)', area: 'Tennessee side', category: 'hike', tags: ['hiking', 'history', 'waterfalls'], inPark: true, hiddenGem: true,
    summary: 'Quiet "less crowded" alternative: old homesites, a cantilevered barn and Fern Branch Falls.', details: 'In the Greenbrier area east of Gatlinburg. Famous for spring wildflowers (late March–April). Last mile of the access road is good gravel.',
    cost: 0, durationMin: 150, hike: { trailId: 'porters', miRT: 4.0, gainFt: 700, difficulty: 'Moderate', source: 'NPS trail figures (to Fern Branch Falls)' },
    parking: 'Trailhead lot at the end of Greenbrier Rd. ' + TAG_NOTE, accessibility: 'Wide old roadbed, then rocky', reservations: 'None',
    safety: ['Greenbrier Road is unpaved for the last stretch; fine for a regular car when dry.'],
  }),
  p({
    id: 'ramsey', node: 'ramsey-th', name: 'Ramsey Cascades (challenge hike)', area: 'Tennessee side', category: 'hike', tags: ['hiking', 'waterfalls'], inPark: true,
    summary: 'The park\'s tallest waterfall (100 ft) through old-growth forest. A full, hard day.', details: 'Best for strong hikers who want one big day. Leave the trailhead by 9 am.',
    cost: 0, durationMin: 360, hike: { trailId: 'ramsey', miRT: 8.0, gainFt: 2190, difficulty: 'Strenuous', source: 'NPS trail figures' },
    parking: 'Small lot at the end of Ramsey Prong Rd (gravel). ' + TAG_NOTE, accessibility: 'Rocky, steep, stream crossings on logs', reservations: 'None',
    safety: ['People have died climbing on the cascades: stay off the rocks.', 'Bring plenty of water and a headlamp.'],
  }),
  p({
    id: 'laurel', node: 'laurel-th', name: 'Laurel Falls (check status)', area: 'Tennessee side', category: 'hike', tags: ['waterfalls', 'hiking'], inPark: true,
    summary: 'Popular paved trail to a two-tier waterfall.', details: 'This trail was closed for a major rehabilitation project in 2025. Check the NPS website before planning on it. Elkmont is a quieter alternative nearby.',
    cost: 0, durationMin: 120, hike: { trailId: 'laurel', miRT: 2.6, gainFt: 400, difficulty: 'Easy', source: 'NPS trail figures' },
    parking: 'Was converted to timed-entry parking reservations; confirm current rules. ' + TAG_NOTE, accessibility: 'Paved but uneven and steep in places', reservations: 'May require a timed parking reservation — check NPS',
    safety: ['Status unverified: confirm the trail is open.'],
  }),
  p({
    id: 'elkmont', name: 'Elkmont Historic District (Daisy Town)', area: 'Tennessee side', category: 'history', tags: ['history', 'photography', 'hiking'], inPark: true, hiddenGem: true,
    summary: 'Restored early-1900s vacation cabins in the woods, plus a walk up the Little River.', details: 'Explore Daisy Town\'s cabins, then walk the flat, wide Little River Trail along the river.',
    cost: 0, durationMin: 75, hike: { trailId: 'elkmont-walk', miRT: 2.4, gainFt: 150, difficulty: 'Easy', source: 'Estimate (Little River Trail out-and-back)' },
    parking: 'Several lots near the campground. ' + TAG_NOTE, accessibility: 'Flat, gravel and dirt paths', reservations: 'None',
  }),
  p({
    id: 'gatlinburg', name: 'Downtown Gatlinburg stroll & dinner', area: 'Tennessee side', category: 'town', tags: ['towns', 'food'], inPark: false,
    summary: 'Walk the Parkway, people-watch, try free candy-making demos and grab a casual dinner.', details: 'Busy and touristy but fun for an evening. Free trolley routes run on some lines; check the city trolley site.',
    cost: 18, costNote: 'casual dinner, est.', durationMin: 120, meal: 'dinner', parking: 'City garages and lots, est. $10–20 per visit', parkingCost: 12, accessibility: 'Sidewalks; crowded on weekends', reservations: 'None', example: true,
  }),
  p({
    id: 'pancakepantry', name: 'Pancake Pantry, Gatlinburg', area: 'Tennessee side', category: 'food', tags: ['food'], inPark: false,
    summary: 'Long-running breakfast spot; expect a line after 8 am.', details: 'A Gatlinburg tradition. Arrive at opening to skip the wait. Cash and cards (confirm).',
    cost: 15, costNote: 'est. per person', durationMin: 50, meal: 'breakfast', parking: 'Paid downtown lots', parkingCost: 5, accessibility: 'Ground floor', reservations: 'No reservations; line forms', link: 'https://www.pancakepantry.com/',
  }),
  p({
    id: 'oldmill', name: 'The Old Mill Restaurant, Pigeon Forge', area: 'Tennessee side', category: 'food', tags: ['food', 'history'], inPark: false,
    summary: 'Southern comfort food beside an 1830 working gristmill.', details: 'Big portions; splitting a plate saves money. The mill and pottery shops are fun to walk around even if you skip the meal.',
    cost: 24, costNote: 'est. per person', durationMin: 75, meal: 'dinner', parking: 'Free lot', accessibility: 'Accessible', reservations: 'Waits on weekends', link: 'https://www.old-mill.com/',
  }),
  p({
    id: 'pf-dinner', node: 'pigeonforge', name: 'Casual dinner — Pigeon Forge', area: 'Tennessee side', category: 'food', tags: ['food'], inPark: false,
    summary: 'Budget dinner near your motel after a long day.', details: 'Plenty of cheap options on the Parkway. Choose something close to the motel.',
    cost: 16, costNote: 'est.', durationMin: 50, meal: 'dinner', parking: 'Free', accessibility: 'Varies', reservations: 'None', example: true,
  }),
  p({
    id: 'groceries', node: 'pigeonforge', name: 'Grocery & cooler run — Pigeon Forge', area: 'Tennessee side', category: 'food', tags: ['food'], inPark: false,
    summary: 'Stock up for picnic lunches, trail snacks and simple breakfasts. Big money saver.', details: 'There is no food for sale inside most of the park and no gas stations. Buy sandwich supplies, fruit, water, ice and snacks for three days.',
    cost: 38, costNote: 'est. for 3 days of lunches/breakfasts', durationMin: 35, meal: 'groceries', parking: 'Free', accessibility: 'Accessible', reservations: 'None', example: true,
  }),
  p({
    id: 'groceries-townsend', node: 'townsend', name: 'Grocery, ice & firewood run — Townsend', area: 'Townsend & Cades Cove', category: 'food', tags: ['food'], inPark: false,
    summary: 'Last stop before camp: cooler food for 6 days, ice, water and a bundle of certified firewood.', details: 'Townsend has small markets and gas; for a full supermarket, shop in Maryville on the way in (about 20 min earlier on US-321). Plan simple no-cook breakfasts and sandwich lunches; cook dinners on a camp stove.',
    cost: 80, costNote: 'est. for 6 days of breakfasts, lunches and camp dinners', durationMin: 35, meal: 'groceries', parking: 'Free', accessibility: 'Accessible', reservations: 'None', example: true,
  }),
  p({
    id: 'skybridge', name: 'Gatlinburg SkyLift & SkyBridge (paid)', area: 'Tennessee side', category: 'paid', tags: ['paid', 'views', 'towns'], inPark: false,
    summary: 'Chairlift ride up Crockett Mountain and a long pedestrian suspension bridge with a glass panel.', details: 'One of the better-value paid attractions in town if you want one. Sunset rides are popular.',
    cost: 40, costNote: 'adult ticket, approx. — check current price', durationMin: 90, parking: 'Paid downtown lots', parkingCost: 10, accessibility: 'Chairlift; bridge is accessible from the top', reservations: 'Tickets online or at the gate', link: 'https://www.gatlinburgskylift.com/',
  }),
  p({
    id: 'anakeesta', name: 'Anakeesta (paid)', area: 'Tennessee side', category: 'paid', tags: ['paid', 'views'], inPark: false,
    summary: 'Mountaintop park with a treetop skywalk and an observation tower.', details: 'Pricier; worth it only if you want a full afternoon of town attractions.',
    cost: 40, costNote: 'adult ticket, approx. — check current price', durationMin: 150, parking: 'Paid downtown lots', parkingCost: 10, accessibility: 'Gondola/chondola access, mostly accessible', reservations: 'Tickets online', link: 'https://anakeesta.com/',
  }),

  // ───────────── Townsend & Cades Cove ─────────────
  p({
    id: 'cades-entry', node: 'cadescove-entrance', name: 'Cades Cove Loop — sunrise wildlife drive', area: 'Townsend & Cades Cove', category: 'scenic', tags: ['wildlife', 'views', 'photography', 'history'], inPark: true, bestTime: 'sunrise',
    summary: '11-mile one-way loop through a broad valley; best chance in the park to see deer, turkey and black bears.', details: 'Enter at sunrise to beat the traffic jams. The loop takes 2–4 hours with stops, longer if a bear shows up. Restrooms at the Cable Mill area halfway.',
    cost: 0, durationMin: 60, parking: 'Pull-offs along the loop. ' + TAG_NOTE, accessibility: 'Drive-through; many stops viewable from the car', reservations: 'None', cadesLoop: true,
    seasonal: { note: 'Loop is open sunrise to sunset. Vehicle-free Wednesdays have run May–September (2025 schedule) — confirm for your year.' },
    safety: ['Stay in your car or at least 50 yards from bears and elk.', 'Pull fully off the road to watch wildlife.'],
  }),
  p({
    id: 'oliver', name: 'John Oliver Cabin', area: 'Townsend & Cades Cove', category: 'history', tags: ['history', 'photography'], inPark: true,
    summary: 'The oldest log home in Cades Cove (1820s), a short walk from the loop road.', details: 'A classic photo stop with the mountains behind the cabin.',
    cost: 0, durationMin: 20, parking: 'Loop pull-off lot', accessibility: 'Short gravel path', reservations: 'None', cadesLoop: true,
  }),
  p({
    id: 'abrams', node: 'abrams-th', name: 'Abrams Falls Trail', area: 'Townsend & Cades Cove', category: 'hike', tags: ['waterfalls', 'hiking'], inPark: true,
    summary: 'A 20-foot waterfall with a huge pool, reached by a rolling trail along Abrams Creek.', details: 'The trailhead is on a short gravel spur off the Cades Cove Loop. Shorter but powerful falls.',
    cost: 0, durationMin: 180, hike: { trailId: 'abrams', miRT: 5.0, gainFt: 675, difficulty: 'Moderate', source: 'NPS trail figures' },
    parking: 'Lot at the end of a gravel spur off the loop. ' + TAG_NOTE, accessibility: 'Rocky, roots, ups and downs', reservations: 'None', cadesLoop: true,
    safety: ['Do not swim at the base of Abrams Falls: strong undercurrents have caused drownings.'],
  }),
  p({
    id: 'cablemill', name: 'Cable Mill & Cades Cove Visitor Center', area: 'Townsend & Cades Cove', category: 'history', tags: ['history', 'photography'], inPark: true,
    summary: 'Working gristmill, cantilever barn, restrooms and a small bookstore halfway around the loop.', details: 'Good spot for a picnic lunch. The mill grinds corn on some days in season.',
    cost: 0, durationMin: 45, parking: 'Large lot. ' + TAG_NOTE, accessibility: 'Accessible restrooms and paved paths', reservations: 'None', cadesLoop: true,
  }),
  p({
    id: 'cades-picnic', node: 'cablemill', name: 'Picnic lunch at Cable Mill', area: 'Townsend & Cades Cove', category: 'food', tags: ['food'], inPark: true,
    summary: 'Lunch from the cooler in the meadow near Cable Mill.', details: 'No restaurants in Cades Cove; bring lunch.',
    cost: 0, costNote: 'from groceries', durationMin: 30, meal: 'lunch', parking: 'Cable Mill lot', accessibility: 'Benches; grassy', reservations: 'None', cadesLoop: true, safety: [BEAR],
  }),
  p({
    id: 'spruceflat', node: 'tremont', name: 'Spruce Flat Falls (Tremont)', area: 'Townsend & Cades Cove', category: 'hike', tags: ['waterfalls', 'hiking'], inPark: true, hiddenGem: true,
    summary: 'Unmarked-on-most-maps trail to a beautiful 30-foot cascade. Far fewer people than Laurel or Grotto.', details: 'Starts near the Great Smoky Mountains Institute at Tremont. Short but rocky with a few steep pitches.',
    cost: 0, durationMin: 90, hike: { trailId: 'spruceflat', miRT: 2.0, gainFt: 400, difficulty: 'Moderate', source: 'Common trail-guide figure' },
    parking: 'Small lot at Tremont; do not block institute parking. ' + TAG_NOTE, accessibility: 'Rocky and narrow', reservations: 'None',
  }),
  p({
    id: 'sinks', name: 'The Sinks', area: 'Townsend & Cades Cove', category: 'overlook', tags: ['waterfalls', 'photography'], inPark: true,
    summary: 'Roaring roadside falls and a deep pool on the Little River.', details: 'A two-minute stop from the car. Short trail above the falls for another angle.',
    cost: 0, durationMin: 20, parking: 'Roadside lot, busy. ' + TAG_NOTE, accessibility: 'Viewing area near parking', reservations: 'None',
    safety: ['Swimming/jumping here is dangerous; people have died.'],
  }),
  p({
    id: 'meigs', name: 'Meigs Falls pull-off', area: 'Townsend & Cades Cove', category: 'overlook', tags: ['waterfalls'], inPark: true, hiddenGem: true,
    summary: 'A tall waterfall across the river visible from a roadside pull-off.', details: 'Easy to drive past; watch for the small pull-off on Little River Road.',
    cost: 0, durationMin: 10, parking: 'Tiny pull-off', accessibility: 'Viewable from the car', reservations: 'None',
  }),
  p({
    id: 'metcalf', name: 'Metcalf Bottoms picnic & river', area: 'Townsend & Cades Cove', category: 'food', tags: ['food', 'history'], inPark: true, hiddenGem: true,
    summary: 'Shady riverside picnic spot and a short walk to the Little Greenbrier School.', details: 'Calmer than the busier picnic areas.',
    cost: 0, costNote: 'from groceries', durationMin: 45, meal: 'lunch', parking: 'Picnic area lot. ' + TAG_NOTE, accessibility: 'Some accessible tables', reservations: 'None',
  }),
  p({
    id: 'townsend', name: 'Townsend casual dinner', area: 'Townsend & Cades Cove', category: 'food', tags: ['food', 'towns'], inPark: false,
    summary: 'Low-key "quiet side" town with a few casual restaurants and BBQ spots.', details: 'Eat here before the sunset drive. Hours are shorter than in Pigeon Forge, so check closing times.',
    cost: 15, costNote: 'casual dinner, est.', durationMin: 50, meal: 'dinner', parking: 'Free', accessibility: 'Varies', reservations: 'None', example: true,
  }),
  p({
    id: 'lookrock', name: 'Look Rock Tower (Foothills Parkway)', area: 'Townsend & Cades Cove', category: 'overlook', tags: ['views', 'photography'], inPark: true, bestTime: 'sunset', hiddenGem: true,
    summary: 'Paved path to a concrete observation tower with 360° views: one of the best sunsets in the region.', details: 'Drive the Foothills Parkway west from Walland. Bring a flashlight for the walk back after sunset.',
    cost: 0, durationMin: 60, hike: { trailId: 'lookrock-tower', miRT: 1.0, gainFt: 150, difficulty: 'Easy', source: 'NPS figure' },
    parking: 'Lot on the Foothills Parkway. ' + TAG_NOTE, accessibility: 'Paved, moderate grade; tower has a ramp', reservations: 'None',
  }),

  // ───────────── North Carolina side ─────────────
  p({
    id: 'oconaluftee', name: 'Oconaluftee Visitor Center & Mountain Farm Museum', area: 'North Carolina side', category: 'history', tags: ['history', 'wildlife'], inPark: true,
    summary: 'Historic log farm buildings beside fields where elk often graze at dawn and dusk.', details: 'Free museum and farm. Walk the flat Oconaluftee River Trail if you have time.',
    cost: 0, durationMin: 60, parking: 'Large lot. ' + TAG_NOTE, accessibility: 'Accessible visitor center and paths', reservations: 'None',
    safety: ['Elk are large and aggressive in fall rut (Sept–Oct) and calving season (May–June): stay 50 yards away.'],
  }),
  p({
    id: 'oconaluftee-picnic', node: 'oconaluftee', name: 'Picnic lunch at Oconaluftee', area: 'North Carolina side', category: 'food', tags: ['food'], inPark: true,
    summary: 'Cooler lunch at the visitor center with views of the elk fields.', details: 'Tables near the parking area.',
    cost: 0, costNote: 'from groceries', durationMin: 30, meal: 'lunch', parking: 'Visitor center lot', accessibility: 'Accessible', reservations: 'None',
  }),
  p({
    id: 'luftee-river', node: 'oconaluftee', name: 'Oconaluftee River Trail', area: 'North Carolina side', category: 'hike', tags: ['hiking', 'wildlife'], inPark: true,
    summary: 'One of only two park trails that allow dogs and bikes; flat walk along the river.', details: 'Turn around whenever you like.',
    cost: 0, durationMin: 75, hike: { trailId: 'oconaluftee-river', miRT: 3.0, gainFt: 50, difficulty: 'Easy', source: 'NPS trail figures (1.5 mi each way)' },
    parking: 'Oconaluftee lot', accessibility: 'Flat, packed gravel', reservations: 'None',
  }),
  p({
    id: 'mingus', name: 'Mingus Mill', area: 'North Carolina side', category: 'history', tags: ['history', 'photography'], inPark: true, hiddenGem: true,
    summary: '1886 turbine-powered gristmill fed by a long wooden flume.', details: 'A miller demonstrates grinding on most days in season.',
    cost: 0, durationMin: 30, parking: 'Small lot. ' + TAG_NOTE, accessibility: 'Short gravel path', reservations: 'None',
    seasonal: { note: 'Mill operates mid-March to mid-November; grounds open year-round.' },
  }),
  p({
    id: 'mingo', name: 'Mingo Falls', area: 'North Carolina side', category: 'hike', tags: ['waterfalls', 'photography'], inPark: false,
    summary: 'One of the tallest waterfalls in the southern Appalachians (120 ft), a few minutes up a staircase.', details: 'On the Qualla Boundary (Eastern Band of Cherokee Indians land), just outside the park. Free.',
    cost: 0, durationMin: 45, hike: { trailId: 'mingo', miRT: 0.4, gainFt: 160, difficulty: 'Moderate', source: 'Common figure (about 160 steps)' },
    parking: 'Free lot at Mingo Falls Campground; no park tag needed', accessibility: 'Steep stairs', reservations: 'None',
  }),
  p({
    id: 'museumcherokee', name: 'Museum of the Cherokee People (paid)', area: 'North Carolina side', category: 'paid', tags: ['history', 'paid'], inPark: false,
    summary: 'Thoughtful museum on 13,000 years of Cherokee history, in downtown Cherokee.', details: 'The best paid history stop on the trip. Formerly the Museum of the Cherokee Indian.',
    cost: 14, costNote: 'adult ticket, approx. — check current price', durationMin: 90, parking: 'Free lot', accessibility: 'Accessible', reservations: 'None', link: 'https://motcp.org/',
  }),
  p({
    id: 'peters', name: "Peter's Pancakes & Waffles, Cherokee", area: 'North Carolina side', category: 'food', tags: ['food'], inPark: false,
    summary: 'Classic breakfast spot overlooking the Oconaluftee River.', details: 'Arrive early on weekends.',
    cost: 14, costNote: 'est. per person', durationMin: 45, meal: 'breakfast', parking: 'Free lot', accessibility: 'Accessible', reservations: 'None',
  }),
  p({
    id: 'soco', name: 'Soco Falls', area: 'North Carolina side', category: 'overlook', tags: ['waterfalls', 'photography'], inPark: false, hiddenGem: true,
    summary: 'Double waterfall (two streams meeting) from a short viewing platform off US-19.', details: 'The pull-off is easy to miss; look for cars on the shoulder.',
    cost: 0, durationMin: 25, parking: 'Roadside pull-off', accessibility: 'Short, steep path to platform', reservations: 'None',
    safety: ['The scramble to the base is steep and dangerous; stay on the platform.'],
  }),
  p({
    id: 'waterrock', name: 'Waterrock Knob (Blue Ridge Parkway)', area: 'North Carolina side', category: 'overlook', tags: ['views', 'photography', 'hiking'], inPark: false, bestTime: 'sunset',
    summary: 'Parkway overlook at nearly 6,000 ft with layered blue ridges to the horizon.', details: 'Views from the parking lot; a steep 1.2-mile round-trip trail climbs to the summit.',
    cost: 0, durationMin: 60, parking: 'Free Blue Ridge Parkway lot (no park tag)', accessibility: 'Overlook from the parking lot', reservations: 'None',
    seasonal: { closedMonths: [12, 1, 2], note: 'Parkway sections close for ice and snow in winter; check the BRP road status map.' },
  }),
  p({
    id: 'cataloochee', name: 'Cataloochee Valley elk (gravel road)', area: 'North Carolina side', category: 'scenic', tags: ['wildlife', 'history', 'photography'], inPark: true, hiddenGem: true, bestTime: 'evening',
    summary: 'Remote valley with historic buildings and the park\'s best elk viewing.', details: 'About 1.5 hours from Cherokee. The last part of Cove Creek Road is narrow, winding gravel: fine for a regular car like the Rogue Sport when dry, but slow.',
    cost: 0, durationMin: 120, parking: 'Pull-offs in the valley. ' + TAG_NOTE, accessibility: 'Viewable from the car', reservations: 'None',
    safety: ['Narrow gravel road with drop-offs: drive slowly, yield to oncoming cars.', 'Elk: stay 50 yards away.'],
  }),
  p({
    id: 'maggie-gas', node: 'maggie', name: 'Maggie Valley gas & restroom (US-19)', area: 'North Carolina side', category: 'roadstop', tags: [], inPark: false,
    summary: 'Last gas, restrooms and snacks before Cataloochee: there are no services in the valley.', details: 'Fill the tank and use the restroom here. From Maggie Valley it is about an hour to the valley: US-276 to I-40, then Cove Creek Road, whose last few miles are narrow, winding gravel.',
    cost: 0, durationMin: 15, parking: 'Free at gas stations', accessibility: 'Varies by station', reservations: 'None', example: true,
    safety: ['Cove Creek Road: narrow gravel with blind curves. Drive slowly, use low gear downhill and pull over for oncoming cars.'],
  }),
  p({
    id: 'palmer-house', name: 'Palmer House (Cataloochee)', area: 'North Carolina side', category: 'history', tags: ['history', 'photography'], inPark: true, hiddenGem: true,
    summary: 'Log-and-frame farmhouse at the head of the valley, the first historic building you reach.', details: 'The Palmer family home dates from the 1800s. In season it often has small exhibits about the families who farmed Cataloochee before it became part of the park. Good spot to eat a packed lunch.',
    cost: 0, durationMin: 40, parking: 'Small lot beside the house. ' + TAG_NOTE, accessibility: 'Short gravel walk', reservations: 'None',
  }),
  p({
    id: 'palmer-chapel', node: 'cataloochee', name: 'Palmer Chapel & cemetery', area: 'North Carolina side', category: 'history', tags: ['history', 'photography'], inPark: true,
    summary: 'White frame Methodist church from the late 1800s, one of the most photographed buildings in the park.', details: 'Former residents and their families still gather here for reunions. Walk up to the small cemetery behind the chapel.',
    cost: 0, durationMin: 20, parking: 'Roadside pull-off', accessibility: 'Grass and gravel', reservations: 'None',
  }),
  p({
    id: 'beech-grove', name: 'Beech Grove School', area: 'North Carolina side', category: 'history', tags: ['history'], inPark: true,
    summary: 'Early-1900s schoolhouse a short walk from the road.', details: 'Peek inside to see the old desks and chalkboard. Elk often graze in the fields across the road.',
    cost: 0, durationMin: 20, parking: 'Roadside pull-off', accessibility: 'Short grassy path', reservations: 'None',
  }),
  p({
    id: 'caldwell-house', node: 'caldwell', name: 'Hiram Caldwell House & barn', area: 'North Carolina side', category: 'history', tags: ['history', 'photography'], inPark: true,
    summary: 'Painted early-1900s farmhouse and a huge barn near the end of the valley road.', details: 'Walk through the house and around the barn. The open fields here are prime elk habitat, so look for them along the edges of the woods.',
    cost: 0, durationMin: 35, parking: 'Small lot. ' + TAG_NOTE, accessibility: 'Gravel and grass; house has steps', reservations: 'None',
    safety: ['Elk weigh up to 700 lb: stay at least 50 yards (half a football field) away and never get between them or approach calves.'],
  }),
  p({
    id: 'woody', node: 'woody-th', name: 'Rough Fork Trail to the Steve Woody Place', area: 'North Carolina side', category: 'hike', tags: ['hiking', 'history'], inPark: true, hiddenGem: true,
    summary: 'Easy, mostly flat walk along Rough Fork past footlog bridges to a restored homestead.', details: 'Starts at the end of the valley road. The Woody house and springhouse sit in a clearing about a mile in; turn around there.',
    cost: 0, durationMin: 75, hike: { trailId: 'woody', miRT: 2.0, gainFt: 150, difficulty: 'Easy', source: 'Common trail-guide figure (about 1 mi each way)' },
    parking: 'Lot at the end of the road. ' + TAG_NOTE, accessibility: 'Dirt trail with footlog bridges', reservations: 'None',
  }),
  p({
    id: 'catal-elk', node: 'catal-fields', name: 'Elk viewing — Cataloochee fields (dusk)', area: 'North Carolina side', category: 'scenic', tags: ['wildlife', 'photography'], inPark: true, bestTime: 'evening',
    summary: 'Park in a pull-off along the big fields and wait: the elk herd usually comes out in the last couple of hours before dark.', details: 'Sit in your car or at the edge of the pull-off with binoculars. Bulls bugle in fall; in spring you may see cows with yearlings. Leave by sunset so you drive the gravel road out in daylight.',
    cost: 0, durationMin: 75, parking: 'Roadside pull-offs; pull fully off the road', accessibility: 'Viewable from the car', reservations: 'None',
    safety: ['Elk weigh up to 700 lb: stay at least 50 yards (half a football field) away and never get between them or approach calves.', 'Do not drive the gravel road out after full dark if you can avoid it.'],
  }),
  p({
    id: 'road-to-nowhere', node: 'rtn', name: 'Road to Nowhere & tunnel (Lakeview Drive)', area: 'North Carolina side', category: 'scenic', tags: ['history', 'views', 'photography'], inPark: true, hiddenGem: true,
    summary: 'A scenic road above Fontana Lake that stops at a 1,200-foot tunnel: the leftover piece of a highway that was never finished.', details: 'The road was promised to families whose land was flooded for Fontana Lake in the 1940s, then abandoned after this tunnel. Stop at the lake overlooks on the way out, then walk from the end-of-road lot through the tunnel and back. The tunnel is dark inside, so bring your headlamp.',
    cost: 0, durationMin: 45, hike: { trailId: 'rtn-tunnel', miRT: 0.7, gainFt: 50, difficulty: 'Easy', source: 'Measured on the OpenStreetMap trail (estimate)' },
    parking: 'Lot at the end of Lakeview Drive. ' + TAG_NOTE, accessibility: 'Wide, mostly flat gravel path; tunnel floor is paved', reservations: 'None',
    safety: ['Tunnel is unlit: use a headlamp or phone light.'],
  }),
  p({
    id: 'deepcreek', node: 'deepcreek-th', name: 'Deep Creek waterfalls (Tom Branch & Indian Creek)', area: 'North Carolina side', category: 'hike', tags: ['waterfalls', 'hiking'], inPark: true,
    summary: 'Two waterfalls on an easy creekside walk near Bryson City; add Juney Whank Falls for a third.', details: 'Tom Branch Falls is a quarter mile in; Indian Creek Falls under a mile. In summer this is the park\'s tubing area.',
    cost: 0, durationMin: 90, hike: { trailId: 'deepcreek-loop', miRT: 1.8, gainFt: 200, difficulty: 'Easy', source: 'NPS trail figures (out-and-back)' },
    parking: 'Deep Creek trailhead lot. ' + TAG_NOTE, accessibility: 'Wide, gentle gravel road-trail', reservations: 'None',
  }),
  p({
    id: 'brysoncity', name: 'Downtown Bryson City dinner', area: 'North Carolina side', category: 'food', tags: ['food', 'towns'], inPark: false,
    summary: 'Small-town main street with casual restaurants, a brewery and the historic depot.', details: 'Walk past the Great Smoky Mountains Railroad depot after dinner.',
    cost: 18, costNote: 'casual dinner, est.', durationMin: 75, meal: 'dinner', parking: 'Free street parking', accessibility: 'Sidewalks', reservations: 'None', example: true,
  }),
]

export const PLACE_INDEX: Record<string, Place> = Object.fromEntries(PLACES.map((pl) => [pl.id, pl]))

export const PREF_LABELS: Record<string, string> = {
  waterfalls: 'Waterfalls',
  views: 'Big views',
  hiking: 'Hiking',
  wildlife: 'Wildlife',
  history: 'History',
  towns: 'Mountain towns',
  food: 'Local food',
  photography: 'Photography',
  paid: 'Paid adventures',
}

export const CATEGORY_LABELS: Record<string, string> = {
  home: 'Home',
  roadstop: 'Road-trip stop',
  hike: 'Hike / walk',
  overlook: 'Overlook / roadside',
  scenic: 'Scenic drive',
  history: 'History',
  visitor: 'Visitor center',
  food: 'Food',
  lodging: 'Lodging',
  town: 'Town',
  paid: 'Paid attraction',
}
