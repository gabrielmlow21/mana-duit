import { addDays, dayInMonth, daysBetween } from './dates'

// When a repeating entry comes round again. Occurrences are counted from the
// first date, so one on the 31st stays on the 31st (or the month's last day)
// instead of drifting to the 28th after February. Pure "YYYY-MM-DD" maths.

export const REPEAT_UNITS = ['day', 'week', 'month', 'year'] as const
export type RepeatUnit = (typeof REPEAT_UNITS)[number]

export type Repeat = { every: number; unit: RepeatUnit }

/** The longest gap a rule can have, in units (also the database's limit). */
export const MAX_EVERY = 366

/** The `n`th occurrence (0 is the start date itself). */
export function occurrence(startOn: string, repeat: Repeat, n: number): string {
  const step = repeat.every * n
  switch (repeat.unit) {
    case 'day':
      return addDays(startOn, step)
    case 'week':
      return addDays(startOn, step * 7)
    case 'month':
    case 'year': {
      const months = repeat.unit === 'year' ? step * 12 : step
      const year = Number(startOn.slice(0, 4))
      const month = Number(startOn.slice(5, 7))
      const day = Number(startOn.slice(8, 10))
      const index = year * 12 + (month - 1) + months
      return dayInMonth(Math.floor(index / 12), (index % 12) + 1, day)
    }
  }
}

/** The first occurrence strictly after `afterKey`. */
export function nextOccurrenceAfter(
  startOn: string,
  repeat: Repeat,
  afterKey: string,
): string {
  if (afterKey < startOn) return startOn
  // Jump close with an estimate that never overshoots (longest month and
  // year), then step forward to be exact.
  const unitDays = { day: 1, week: 7, month: 31, year: 366 }[repeat.unit]
  let n = Math.max(
    0,
    Math.floor(daysBetween(startOn, afterKey) / (unitDays * repeat.every)) - 1,
  )
  while (occurrence(startOn, repeat, n) <= afterKey) n += 1
  return occurrence(startOn, repeat, n)
}

/** Occurrences from `fromKey` to `toKey` (both inclusive), at most `limit`. */
export function occurrencesBetween(
  startOn: string,
  repeat: Repeat,
  fromKey: string,
  toKey: string,
  limit = 400,
): Array<string> {
  const dates: Array<string> = []
  let next = nextOccurrenceAfter(startOn, repeat, addDays(fromKey, -1))
  while (next <= toKey && dates.length < limit) {
    dates.push(next)
    next = nextOccurrenceAfter(startOn, repeat, next)
  }
  return dates
}

const unitWords: Record<RepeatUnit, [string, string]> = {
  day: ['day', 'days'],
  week: ['week', 'weeks'],
  month: ['month', 'months'],
  year: ['year', 'years'],
}

/** "Every month", "Every 2 weeks". */
export function describeRepeat({ every, unit }: Repeat): string {
  const [one, many] = unitWords[unit]
  return every === 1 ? `Every ${one}` : `Every ${every} ${many}`
}

export function unitLabel(unit: RepeatUnit, plural: boolean): string {
  return unitWords[unit][plural ? 1 : 0]
}

/**
 * What rules will still add to spending from `fromKey` to `toKey`: expenses
 * minus refunds, one per occurrence not posted yet. Income rules don't count.
 * Feeds the dashboard's "to confirm" amount.
 */
export function upcomingSpendingSen(
  rules: Array<{
    kind: 'expense' | 'paid_back' | 'salary' | 'other'
    amountSen: number
    startOn: string
    nextDueOn: string
    repeat: Repeat
  }>,
  fromKey: string,
  toKey: string,
): number {
  let total = 0
  for (const rule of rules) {
    if (rule.kind === 'salary' || rule.kind === 'other') continue
    const from = rule.nextDueOn > fromKey ? rule.nextDueOn : fromKey
    const count = occurrencesBetween(
      rule.startOn,
      rule.repeat,
      from,
      toKey,
    ).length
    total += (rule.kind === 'paid_back' ? -1 : 1) * rule.amountSen * count
  }
  return total
}
