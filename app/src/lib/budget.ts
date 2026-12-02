import type { Trip } from '../types'
import type { DaySched } from './schedule'
import { scheduleTrip } from './schedule'

export interface BudgetItem { label: string; amount: number }
export interface BudgetLine { key: 'gas' | 'lodging' | 'food' | 'activities' | 'parking' | 'gear' | 'other' | 'reserve'; label: string; amount: number; note: string; items: BudgetItem[] }
export interface Budget {
  lines: BudgetLine[]
  planned: number
  remaining: number
  over: boolean
  parkDays: number
  tag: { amount: number; label: string }
  gallons: number
  totalMiles: number
}

export function parkingTag(trip: Trip, parkDays: number, parkSpan = trip.days.length): { amount: number; label: string } {
  const mode = trip.settings.parkingTag
  if (mode === 'have' || parkDays === 0) return { amount: 0, label: parkDays === 0 ? 'No park days' : 'Already have a tag' }
  const daily = 5 * parkDays
  // a weekly tag covers 7 consecutive days, counted from the first to the last day you park in the park
  const weeks = Math.ceil(parkSpan / 7)
  const weekly = 15 * weeks
  if (mode === 'daily') return { amount: daily, label: `Daily tags × ${parkDays}` }
  if (mode === 'weekly') return { amount: weekly, label: `Weekly tag${weeks > 1 ? ' × ' + weeks : ''}` }
  if (mode === 'annual') return { amount: 40, label: 'Annual tag' }
  const best = Math.min(daily, weekly, 40)
  return { amount: best, label: best === daily ? `Daily tags × ${parkDays} (cheapest)` : best === weekly ? 'Weekly tag (cheapest)' : 'Annual tag (cheapest)' }
}

export function computeBudget(trip: Trip, scheds: DaySched[]): Budget {
  const s = trip.settings
  const gasItems = scheds.map((d) => ({ label: `Day ${d.index + 1}: ${Math.round(d.driveMiles)} mi`, amount: d.costs.gas }))
  const lodgingItems = scheds.filter((d) => d.costs.lodging > 0).map((d) => ({ label: `Night ${d.index + 1}: ${d.endPlace.name}`, amount: d.costs.lodging }))
  const foodItems: BudgetItem[] = []
  const actItems: BudgetItem[] = []
  const parkItems: BudgetItem[] = []
  for (const d of scheds) {
    for (const st of d.stops) {
      const amt = st.stop.cost * s.travelers
      if (amt > 0) (st.place.meal || st.place.category === 'food' ? foodItems : actItems).push({ label: `Day ${d.index + 1}: ${st.place.name}`, amount: amt })
      if (st.place.parkingCost) parkItems.push({ label: `Day ${d.index + 1}: ${st.place.name}`, amount: st.place.parkingCost })
    }
  }
  if (s.snacksPerDay > 0) foodItems.push({ label: `Snacks & drinks × ${trip.days.length} days × ${s.travelers}`, amount: s.snacksPerDay * trip.days.length * s.travelers })
  const parkDays = scheds.filter((d) => d.inPark).length
  const parkIdx = scheds.filter((d) => d.inPark).map((d) => d.index)
  const parkSpan = parkIdx.length ? parkIdx[parkIdx.length - 1] - parkIdx[0] + 1 : 0
  const tag = parkingTag(trip, parkDays, parkSpan)
  if (tag.amount > 0) parkItems.unshift({ label: `Park parking tag — ${tag.label}`, amount: tag.amount })
  const gearItems = gearToBuy(trip).map((c) => ({ label: c.text, amount: c.price ?? 0 }))
  const sum = (a: BudgetItem[]) => a.reduce((x, y) => x + y.amount, 0)
  const totalMiles = scheds.reduce((a, d) => a + d.driveMiles, 0)
  const gallons = scheds.reduce((a, d) => a + d.milesHighway / s.mpgHighway + d.milesMountain / s.mpgMountain, 0)

  const lines: BudgetLine[] = [
    { key: 'gas', label: 'Gasoline', amount: sum(gasItems), note: `${Math.round(totalMiles)} mi ÷ ${s.mpgHighway} mpg highway / ${s.mpgMountain} mpg mountain × $${s.gasPrice.toFixed(2)}/gal`, items: gasItems },
    { key: 'lodging', label: 'Lodging', amount: sum(lodgingItems), note: `Estimated nightly rates${s.seasonalPricing ? ', seasonal & weekend pricing' : ''}, +${s.lodgingTaxPct}% tax (campgrounds untaxed)`, items: lodgingItems },
    { key: 'food', label: 'Food', amount: sum(foodItems), note: `Planned meals × ${s.travelers} traveler${s.travelers > 1 ? 's' : ''}; picnic lunches come from the grocery run`, items: foodItems },
    { key: 'activities', label: 'Attractions', amount: sum(actItems), note: 'Paid tickets only; most park sights are free', items: actItems },
    { key: 'parking', label: 'Parking', amount: sum(parkItems), note: 'Park parking tag (start it on your first day of sightseeing) + paid town lots', items: parkItems },
    { key: 'gear', label: 'Gear to buy', amount: s.gearInBudget === false ? 0 : sum(gearItems), note: s.gearInBudget === false ? 'Not counted (turned off on the Budget tab)' : 'Checklist items marked Buy (typical prices, estimates)', items: s.gearInBudget === false ? [] : gearItems },
    { key: 'other', label: 'Other', amount: sum(s.extras), note: 'Your own extra line items', items: s.extras.map((e) => ({ label: e.label, amount: e.amount })) },
    { key: 'reserve', label: 'Emergency reserve', amount: s.emergencyReserve, note: 'Held back for surprises: a tire, a pricier room, a tow', items: [] },
  ]
  const planned = lines.reduce((a, l) => a + l.amount, 0)
  return { lines, planned, remaining: s.budget - planned, over: planned > s.budget, parkDays, tag, gallons, totalMiles }
}

export function budgetFor(trip: Trip, lodgingOverride?: string[]): { budget: Budget; scheds: DaySched[] } {
  const scheds = scheduleTrip(trip, lodgingOverride)
  return { budget: computeBudget(trip, scheds), scheds }
}

export const usd = (n: number, digits = 0) => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

export function gearToBuy(trip: Trip) {
  return trip.checklist.filter((c) => c.kind === 'gear' && c.status === 'buy')
}
