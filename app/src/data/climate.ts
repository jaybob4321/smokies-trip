// Typical monthly averages (°F) and precipitation (in), as published by the National Park Service
// for Gatlinburg (1,462 ft) and Mt. LeConte (6,593 ft). Approximate — for planning layers, not a forecast.
export const CLIMATE: { month: string; low: [number, number]; high: [number, number]; precip: [number, number] }[] = [
  { month: 'Jan', high: [51, 36], low: [27, 18], precip: [4.0, 6.0] },
  { month: 'Feb', high: [54, 37], low: [28, 20], precip: [4.2, 6.0] },
  { month: 'Mar', high: [63, 44], low: [35, 25], precip: [5.2, 7.5] },
  { month: 'Apr', high: [72, 52], low: [42, 34], precip: [4.4, 6.5] },
  { month: 'May', high: [79, 59], low: [50, 42], precip: [5.5, 7.8] },
  { month: 'Jun', high: [84, 65], low: [58, 49], precip: [5.9, 8.3] },
  { month: 'Jul', high: [87, 67], low: [61, 53], precip: [6.0, 8.6] },
  { month: 'Aug', high: [86, 66], low: [60, 52], precip: [5.4, 7.6] },
  { month: 'Sep', high: [81, 61], low: [55, 47], precip: [4.5, 6.8] },
  { month: 'Oct', high: [72, 53], low: [42, 37], precip: [2.9, 5.0] },
  { month: 'Nov', high: [62, 43], low: [33, 28], precip: [3.6, 6.0] },
  { month: 'Dec', high: [53, 38], low: [28, 22], precip: [4.6, 6.0] },
]

export const SEASON_NOTES: Record<number, string> = {
  1: 'Winter: Kuwohi Road and Roaring Fork are closed; Newfound Gap Road closes during snow. Quiet trails, icy high elevations.',
  2: 'Winter: Kuwohi Road and Roaring Fork closed. Cheapest lodging of the year.',
  3: 'Early spring: wildflowers start low; high-elevation roads still closed until April. Snow possible up high.',
  4: 'Spring wildflower peak (mid-late April). Kuwohi Road reopens April 1. Mild days, cold nights up high.',
  5: 'Late spring: great weather, rhododendron and mountain laurel begin; busier on weekends. Vehicle-free Wednesdays in Cades Cove may apply.',
  6: 'Summer: warm, humid, afternoon thunderstorms. Elkmont fireflies (lottery). Crowded.',
  7: 'Peak summer crowds and storms. Start hikes early.',
  8: 'Hot, humid, storms; crowds ease late in the month.',
  9: 'Early fall: elk rut begins, fewer crowds after Labor Day.',
  10: 'Fall color peak (mid-late Oct): the busiest, priciest month. Book lodging very early.',
  11: 'Late fall: color fading, cheaper lodging, first winter road closures Dec 1.',
  12: 'Winter: holiday crowds in Gatlinburg/Pigeon Forge; Kuwohi Road closed Dec 1.',
}
