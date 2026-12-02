// Links that open Google Maps (in a new tab or the Google Maps app). Nothing from Google is embedded.
type LL = [number, number]
const f = (ll: LL) => `${ll[0].toFixed(5)},${ll[1].toFixed(5)}`

/** Driving directions; Google accepts up to 9 stops in between, so longer days are cut to the first 9. */
export const gDirections = (origin: LL | null, dest: LL, stops: LL[] = []) => {
  const wp = stops.slice(0, 9).map(f).join('|')
  return `https://www.google.com/maps/dir/?api=1${origin ? `&origin=${f(origin)}` : ''}&destination=${f(dest)}${wp ? `&waypoints=${encodeURIComponent(wp)}` : ''}&travelmode=driving`
}
