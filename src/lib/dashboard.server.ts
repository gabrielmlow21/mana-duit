import { and, eq, gte, lt, lte, min, sql } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { categories, incomes, transactions } from '#/db/schema'
import { addDays, startOfDayMs, toDateKey } from './dates'
import { cycleProgress, cyclesUpTo } from './cycle'
import type { Cycle, CycleProgress } from './cycle'
import { upcomingSpendingSen } from './recurrence'
import { getProfile } from './profile.server'
import { listRecent } from './entries.server'
import type { Entry } from './entries.server'
import { listRules, postDue } from './recurring.server'

// Everything the dashboard shows for one cycle.

export type CategoryTotal = {
  id: string
  name: string
  emoji: string
  /** Net spending: expenses minus refunds. */
  spentSen: number
}

export type Dashboard = {
  todayKey: string
  cycleStartDay: number
  /** Newest first. */
  cycles: Array<Cycle>
  cycle: Cycle
  isCurrent: boolean
  /** Where today is in the cycle; null for past cycles. */
  progress: CycleProgress | null
  /** Confirmed spending minus refunds. */
  spentSen: number
  /** Still to come: "To confirm" entries plus repeats due later this cycle. */
  committedSen: number
  /** Confirmed income added in the cycle. */
  incomeSen: number
  /** What the bar measures against: the setting, else the cycle's income. */
  amountSen: number
  amountFrom: 'setting' | 'income'
  categories: Array<CategoryTotal>
  /** The latest entries (current cycle only). */
  recent: Array<Entry>
}

const RECENT_COUNT = 5

export async function getDashboard(
  userId: string,
  cycleStart: string | undefined,
): Promise<Dashboard> {
  const db = getDb()
  const todayKey = toDateKey(Date.now())
  // Catch up on repeats in case the daily cron hasn't run yet.
  await postDue(todayKey, userId)

  const [profile, firstSpending, firstIncome] = await Promise.all([
    getProfile(userId),
    db
      .select({ at: min(transactions.occurredAt) })
      .from(transactions)
      .where(eq(transactions.userId, userId)),
    db
      .select({ on: min(incomes.receivedOn) })
      .from(incomes)
      .where(eq(incomes.userId, userId)),
  ])

  const firstAt = firstSpending.at(0)?.at
  const firstKey =
    [firstAt ? toDateKey(firstAt.getTime()) : null, firstIncome.at(0)?.on]
      .filter((k): k is string => typeof k === 'string')
      .sort()
      .at(0) ?? null
  const cycles = cyclesUpTo(firstKey, todayKey, profile.cycleStartDay)
  const current = cycles[0]
  const cycle = cycles.find((c) => c.start === cycleStart) ?? current
  const isCurrent = cycle === current

  // Spending is matched by the Malaysian day it happened on.
  const from = new Date(startOfDayMs(cycle.start))
  const to = new Date(startOfDayMs(addDays(cycle.end, 1)))

  const [totals, incomeRows, rules, recent] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
        emoji: categories.emoji,
        sort: categories.sort,
        kind: transactions.kind,
        status: transactions.status,
        sumSen: sql<number>`sum(${transactions.amountSen})`,
      })
      .from(transactions)
      .innerJoin(categories, eq(categories.id, transactions.categoryId))
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.occurredAt, from),
          lt(transactions.occurredAt, to),
        ),
      )
      .groupBy(categories.id, transactions.kind, transactions.status),
    db
      .select({ sumSen: sql<number | null>`sum(${incomes.amountSen})` })
      .from(incomes)
      .where(
        and(
          eq(incomes.userId, userId),
          eq(incomes.status, 'confirmed'),
          gte(incomes.receivedOn, cycle.start),
          lte(incomes.receivedOn, cycle.end),
        ),
      ),
    isCurrent ? listRules(userId) : Promise.resolve([]),
    isCurrent ? listRecent(userId, RECENT_COUNT) : Promise.resolve([]),
  ])

  let spentSen = 0
  let pendingSen = 0
  const byCategory = new Map<string, CategoryTotal & { sort: number }>()
  for (const row of totals) {
    const signed = row.kind === 'paid_back' ? -row.sumSen : row.sumSen
    if (row.status === 'pending') {
      pendingSen += signed
      continue
    }
    spentSen += signed
    const entry = byCategory.get(row.id) ?? {
      id: row.id,
      name: row.name,
      emoji: row.emoji,
      sort: row.sort,
      spentSen: 0,
    }
    entry.spentSen += signed
    byCategory.set(row.id, entry)
  }

  const upcomingSen = isCurrent
    ? upcomingSpendingSen(rules, addDays(todayKey, 1), cycle.end)
    : 0
  const incomeSen = incomeRows.at(0)?.sumSen ?? 0
  const amountFrom = profile.cycleAmountSen !== null ? 'setting' : 'income'

  return {
    todayKey,
    cycleStartDay: profile.cycleStartDay,
    cycles,
    cycle,
    isCurrent,
    progress: isCurrent ? cycleProgress(cycle, todayKey) : null,
    spentSen,
    committedSen: Math.max(0, pendingSen + upcomingSen),
    incomeSen,
    amountSen: profile.cycleAmountSen ?? incomeSen,
    amountFrom,
    categories: [...byCategory.values()]
      .filter((c) => c.spentSen !== 0)
      .sort((a, b) => b.spentSen - a.spentSen || a.sort - b.sort)
      .map(({ sort: _sort, ...c }) => c),
    recent,
  }
}
