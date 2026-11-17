import { addDays, dayInMonth, daysBetween, previousDateKey } from './dates'

// Pay cycles. A cycle starts on the day a salary is received and runs until the
// day before the next salary. Everything here works on "YYYY-MM-DD" keys in
// Malaysia time and is pure, so it can be tested without a database.

export type Cycle = {
  /** First day of the cycle. */
  start: string
  /** Last day, or null while the cycle is still running. */
  end: string | null
  /** False for the stretch before the first salary was ever entered. */
  hasSalary: boolean
}

/** A salary this close before the usual payday still counts for that payday. */
const EARLY_SALARY_DAYS = 7
/** The next payday is at least this far after a cycle starts. */
const MIN_CYCLE_DAYS = 15

/**
 * All cycles, newest first. Salary dates after today are ignored. Spending
 * logged before the first salary gets its own cycle without a salary, which
 * is also the only cycle until a salary is entered.
 */
export function buildCycles({
  salaryDates,
  firstSpendingDate,
  todayKey,
}: {
  salaryDates: Array<string>
  firstSpendingDate: string | null
  todayKey: string
}): Array<Cycle> {
  const starts = [...new Set(salaryDates)].filter((d) => d <= todayKey).sort()

  const cycles: Array<Cycle> = starts.map((start, i) => {
    const next = starts.at(i + 1)
    return {
      start,
      end: next ? previousDateKey(next) : null,
      hasSalary: true,
    }
  })

  const firstSalary = starts.at(0)
  if (!firstSalary) {
    cycles.push({
      start: firstSpendingDate ?? todayKey,
      end: null,
      hasSalary: false,
    })
  } else if (firstSpendingDate && firstSpendingDate < firstSalary) {
    cycles.unshift({
      start: firstSpendingDate,
      end: previousDateKey(firstSalary),
      hasSalary: false,
    })
  }
  return cycles.reverse()
}

/**
 * When the next salary is expected after a cycle that started on `start`:
 * the first payday at least MIN_CYCLE_DAYS later. So a salary on 27 Oct
 * (payday 25) or an early one on 23 Oct both expect the next on 25 Nov.
 */
export function expectedNextPayday(start: string, paydayDay: number): string {
  let year = Number(start.slice(0, 4))
  let month = Number(start.slice(5, 7))
  for (;;) {
    const candidate = dayInMonth(year, month, paydayDay)
    if (daysBetween(start, candidate) >= MIN_CYCLE_DAYS) return candidate
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
}

/**
 * How far through the running cycle today is, from 0 to 1, measured against
 * the expected next payday. Counts today as elapsed. Null for finished cycles
 * and cycles without a salary, which show no pace marker.
 */
export function cyclePace(
  cycle: Cycle,
  paydayDay: number,
  todayKey: string,
): number | null {
  if (cycle.end !== null || !cycle.hasSalary) return null
  const length = daysBetween(
    cycle.start,
    expectedNextPayday(cycle.start, paydayDay),
  )
  const elapsed = daysBetween(cycle.start, todayKey) + 1
  return Math.min(1, Math.max(0, elapsed / length))
}

export type BarTone = 'ok' | 'ahead' | 'over'

/**
 * The bar's colour: green while spending is behind the pace marker, amber
 * when it's ahead, red once it passes 100% of income.
 */
export function barTone(
  spentSen: number,
  incomeSen: number,
  pace: number | null,
): BarTone {
  if (incomeSen <= 0) return 'ok'
  const ratio = spentSen / incomeSen
  if (ratio > 1) return 'over'
  if (pace !== null && ratio > pace) return 'ahead'
  return 'ok'
}

/** The most recent usual payday on or before today. */
export function lastPayday(paydayDay: number, todayKey: string): string {
  const year = Number(todayKey.slice(0, 4))
  const month = Number(todayKey.slice(5, 7))
  const thisMonth = dayInMonth(year, month, paydayDay)
  if (thisMonth <= todayKey) return thisMonth
  return month === 1
    ? dayInMonth(year - 1, 12, paydayDay)
    : dayInMonth(year, month - 1, paydayDay)
}

/**
 * Whether to show the "add your salary" banner: no salary entered yet, or
 * payday has come and no salary arrived since shortly before it.
 */
export function salaryReminder(
  latestSalary: string | null,
  paydayDay: number,
  todayKey: string,
): 'first' | 'due' | null {
  if (latestSalary === null) return 'first'
  const payday = lastPayday(paydayDay, todayKey)
  return latestSalary < addDays(payday, -EARLY_SALARY_DAYS) ? 'due' : null
}
