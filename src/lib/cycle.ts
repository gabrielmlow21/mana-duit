import { addDays, dayInMonth, daysBetween, formatShortDate } from './dates'

// Cycles: the stretch of time the dashboard adds up. A calendar month by
// default (start day 1), or from a set day each month (the 25th to the 24th).
// Months without that day start on their last day. Everything works on
// "YYYY-MM-DD" keys in Malaysia time and is pure, so it's easy to test.

export type Cycle = {
  /** First day of the cycle. */
  start: string
  /** Last day of the cycle (inclusive). */
  end: string
}

function shiftMonth(year: number, month: number, by: number) {
  const index = year * 12 + (month - 1) + by
  return { year: Math.floor(index / 12), month: (index % 12) + 1 }
}

/** The cycle that `key` falls in. */
export function cycleFor(key: string, startDay: number): Cycle {
  const year = Number(key.slice(0, 4))
  const month = Number(key.slice(5, 7))
  const thisMonth = dayInMonth(year, month, startDay)
  const from = key >= thisMonth ? { year, month } : shiftMonth(year, month, -1)
  const next = shiftMonth(from.year, from.month, 1)
  return {
    start: dayInMonth(from.year, from.month, startDay),
    end: addDays(dayInMonth(next.year, next.month, startDay), -1),
  }
}

export function previousCycle(cycle: Cycle, startDay: number): Cycle {
  return cycleFor(addDays(cycle.start, -1), startDay)
}

/**
 * Every cycle from the one holding `firstKey` up to the current one, newest
 * first. With no entries yet (`firstKey` null) that's just the current cycle.
 */
export function cyclesUpTo(
  firstKey: string | null,
  todayKey: string,
  startDay: number,
): Array<Cycle> {
  const cycles = [cycleFor(todayKey, startDay)]
  const first = firstKey && firstKey < todayKey ? firstKey : todayKey
  // A cap keeps a mistyped year from building thousands of cycles.
  let last = cycles[0]
  while (cycles.length < 240 && last.start > first) {
    last = previousCycle(last, startDay)
    cycles.push(last)
  }
  return cycles
}

export type CycleProgress = {
  /** Today's day number within the cycle, from 1. */
  day: number
  /** Days in the cycle. */
  of: number
  /** Days after today. */
  left: number
  /** 0–1: the share of the cycle gone, counting today. */
  pace: number
}

/** How far through the cycle today is; null when today isn't in it. */
export function cycleProgress(
  cycle: Cycle,
  todayKey: string,
): CycleProgress | null {
  if (todayKey < cycle.start || todayKey > cycle.end) return null
  const of = daysBetween(cycle.start, cycle.end) + 1
  const day = daysBetween(cycle.start, todayKey) + 1
  return { day, of, left: of - day, pace: day / of }
}

export type BarTone = 'ok' | 'ahead' | 'over'

/**
 * The bar's colour: green while spending is behind the pace marker, amber
 * when it's ahead, red once it passes 100% of the cycle amount.
 */
export function barTone(
  spentSen: number,
  amountSen: number,
  pace: number | null,
): BarTone {
  if (amountSen <= 0) return 'ok'
  const ratio = spentSen / amountSen
  if (ratio > 1) return 'over'
  if (pace !== null && ratio > pace) return 'ahead'
  return 'ok'
}

const monthFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  month: 'long',
})
const monthYearFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
})

/**
 * "November" (calendar months, this year), "November 2025" (other years),
 * or "25 Oct – 24 Nov" for cycles that start on a set day.
 */
export function cycleLabel(
  cycle: Cycle,
  startDay: number,
  todayKey: string,
): string {
  if (startDay === 1) {
    const date = new Date(`${cycle.start}T00:00:00Z`)
    return cycle.start.slice(0, 4) === todayKey.slice(0, 4)
      ? monthFormatter.format(date)
      : monthYearFormatter.format(date)
  }
  return `${formatShortDate(cycle.start, todayKey)} – ${formatShortDate(cycle.end, todayKey)}`
}
