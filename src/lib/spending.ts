import { daysOfMonth, toDateKey } from './dates'

// The Spending page's month chart and filters. Pure, so it's tested without
// a browser.

type ChartEntry = {
  kind: 'expense' | 'paid_back' | 'salary' | 'other'
  amountSen: number
  at: number
  status: 'confirmed' | 'pending'
  note: string | null
  category: { id: string } | null
}

export type ChartDay = {
  key: string
  /** Confirmed spending minus refunds that day (never below zero). */
  spentSen: number
  /** "To confirm" spending that day. */
  pendingSen: number
  /** After today: drawn as an empty, dashed bar. */
  future: boolean
}

export type MonthChart = {
  days: Array<ChartDay>
  totalSen: number
  /** Average per day over the days so far (all days for past months). */
  averageSen: number
  /** The tallest bar, for scaling (at least 1). */
  maxSen: number
}

function signed(e: ChartEntry) {
  return e.kind === 'paid_back' ? -e.amountSen : e.amountSen
}

export function buildMonthChart(
  entries: Array<ChartEntry>,
  month: string,
  todayKey: string,
): MonthChart {
  const spent = new Map<string, number>()
  const pending = new Map<string, number>()
  for (const e of entries) {
    if (e.kind === 'salary' || e.kind === 'other') continue
    const key = toDateKey(e.at)
    const map = e.status === 'pending' ? pending : spent
    map.set(key, (map.get(key) ?? 0) + signed(e))
  }
  const days = daysOfMonth(month).map((key) => ({
    key,
    spentSen: Math.max(0, spent.get(key) ?? 0),
    pendingSen: Math.max(0, pending.get(key) ?? 0),
    future: key > todayKey,
  }))
  const totalSen = [...spent.values()].reduce((a, b) => a + b, 0)
  const elapsed = days.filter((d) => !d.future).length
  return {
    days,
    totalSen,
    averageSen: elapsed > 0 ? Math.round(totalSen / elapsed) : 0,
    maxSen: Math.max(1, ...days.map((d) => d.spentSen)),
  }
}

/** Which day numbers get a label under the chart: the 1st, every 5th, today and the last. */
export function chartLabel(key: string, todayKey: string, lastKey: string) {
  const day = Number(key.slice(8, 10))
  return day === 1 || day % 5 === 0 || key === todayKey || key === lastKey
    ? String(day)
    : ''
}

export type SpendingFilters = {
  categoryId?: string
  /** Matches notes, ignoring case. */
  q?: string
  /** "YYYY-MM-DD". */
  day?: string | null
}

export function filterEntries<T extends ChartEntry>(
  entries: Array<T>,
  { categoryId, q, day }: SpendingFilters,
): Array<T> {
  const needle = q?.trim().toLowerCase()
  return entries.filter(
    (e) =>
      (!categoryId || e.category?.id === categoryId) &&
      (!needle || (e.note ?? '').toLowerCase().includes(needle)) &&
      (!day || toDateKey(e.at) === day),
  )
}
