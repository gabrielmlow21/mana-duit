import { and, desc, eq, gte, lt, lte, min, sql } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { categories, incomes, transactions } from '#/db/schema'
import { addDays, startOfDayMs, toDateKey } from './dates'
import {
  buildCycles,
  cyclePace,
  expectedNextPayday,
  salaryReminder,
} from './cycle'
import type { Cycle } from './cycle'
import { getProfile } from './profile.server'
import type { Income } from './incomes.server'

// Everything the dashboard shows for one pay cycle.

export type CategoryTotal = {
  id: string
  name: string
  emoji: string
  /** Net spending: expenses minus what was paid back. */
  spentSen: number
}

export type Dashboard = {
  todayKey: string
  paydayDay: number
  /** Newest first. */
  cycles: Array<Cycle>
  cycle: Cycle
  isCurrent: boolean
  /** 0–1 through the running cycle; null when there's no marker. */
  pace: number | null
  /** When the next salary is expected (running cycles with a salary). */
  expectedPayday: string | null
  spentSen: number
  /** Pending entries waiting for confirmation (recurring rules join in step 7). */
  committedSen: number
  incomeSen: number
  incomes: Array<Income>
  categories: Array<CategoryTotal>
  salaryReminder: 'first' | 'due' | null
}

export async function getDashboard(
  userId: string,
  cycleStart: string | undefined,
): Promise<Dashboard> {
  const db = getDb()
  const todayKey = toDateKey(Date.now())

  const [profile, salaryRows, firstSpending] = await Promise.all([
    getProfile(userId),
    db
      .selectDistinct({ receivedOn: incomes.receivedOn })
      .from(incomes)
      .where(and(eq(incomes.userId, userId), eq(incomes.type, 'salary')))
      .orderBy(desc(incomes.receivedOn)),
    db
      .select({ at: min(transactions.occurredAt) })
      .from(transactions)
      .where(eq(transactions.userId, userId)),
  ])

  const salaryDates = salaryRows.map((r) => r.receivedOn)
  const firstAt = firstSpending.at(0)?.at
  const cycles = buildCycles({
    salaryDates,
    firstSpendingDate: firstAt ? toDateKey(firstAt.getTime()) : null,
    todayKey,
  })
  const current = cycles.at(0)
  if (!current) throw new Error('buildCycles always returns a cycle')
  const cycle = cycles.find((c) => c.start === cycleStart) ?? current
  const isCurrent = cycle === current

  // Spending is matched by the Malaysian day it happened on.
  const spendingRange: Array<SQL> = [
    eq(transactions.userId, userId),
    gte(transactions.occurredAt, new Date(startOfDayMs(cycle.start))),
  ]
  const incomeRange: Array<SQL> = [
    eq(incomes.userId, userId),
    gte(incomes.receivedOn, cycle.start),
  ]
  if (cycle.end !== null) {
    spendingRange.push(
      lt(
        transactions.occurredAt,
        new Date(startOfDayMs(addDays(cycle.end, 1))),
      ),
    )
    incomeRange.push(lte(incomes.receivedOn, cycle.end))
  }

  const [totals, cycleIncomes] = await Promise.all([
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
      .where(and(...spendingRange))
      .groupBy(categories.id, transactions.kind, transactions.status),
    db
      .select({
        id: incomes.id,
        type: incomes.type,
        amountSen: incomes.amountSen,
        receivedOn: incomes.receivedOn,
        note: incomes.note,
      })
      .from(incomes)
      .where(and(...incomeRange))
      .orderBy(desc(incomes.receivedOn), desc(incomes.createdAt)),
  ])

  let spentSen = 0
  let committedSen = 0
  const byCategory = new Map<string, CategoryTotal & { sort: number }>()
  for (const row of totals) {
    const signed = row.kind === 'paid_back' ? -row.sumSen : row.sumSen
    if (row.status === 'pending') {
      committedSen += signed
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

  const categoryTotals = [...byCategory.values()]
    .filter((c) => c.spentSen !== 0)
    .sort((a, b) => b.spentSen - a.spentSen || a.sort - b.sort)
    .map(({ sort: _sort, ...c }) => c)

  return {
    todayKey,
    paydayDay: profile.paydayDay,
    cycles,
    cycle,
    isCurrent,
    pace: cyclePace(cycle, profile.paydayDay, todayKey),
    expectedPayday:
      cycle.end === null && cycle.hasSalary
        ? expectedNextPayday(cycle.start, profile.paydayDay)
        : null,
    spentSen,
    committedSen: Math.max(0, committedSen),
    incomeSen: cycleIncomes.reduce((sum, i) => sum + i.amountSen, 0),
    incomes: cycleIncomes,
    categories: categoryTotals,
    salaryReminder: salaryReminder(
      salaryDates.at(0) ?? null,
      profile.paydayDay,
      todayKey,
    ),
  }
}
