import { and, desc, eq, gte, lt, min } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { categories, incomes, recurringRules, transactions } from '#/db/schema'
import { addMonths, monthOf, noonOf, startOfDayMs, toDateKey } from './dates'
import { UserFacingError } from './errors'
import { nextOccurrenceAfter } from './recurrence'
import {
  createEntryInput,
  isIncomeKind,
  needsCategory,
  updateEntryInput,
} from './entries.schema'
import type {
  CreateEntryInput,
  EntryKind,
  EntryRef,
  EntrySource,
  RepeatInput,
  UpdateEntryInput,
} from './entries.schema'

// Everything logged on Add, as one kind of row: spending and refunds live in
// `transactions`, salary and other income in `incomes`. Shared by the web
// app's server functions and (in v2) the public API. Every function takes the
// owner's userId and only touches their rows.

export type EntryCategory = {
  id: string
  name: string
  emoji: string
  archived: boolean
}

export type Entry = {
  source: EntrySource
  id: string
  kind: EntryKind
  amountSen: number
  note: string | null
  /** When it happened. Income has a date only, kept at noon that day. */
  at: number
  dateOnly: boolean
  /** pending = posted by a repeating rule, waiting to be checked. */
  status: 'confirmed' | 'pending'
  category: EntryCategory | null
  recurringRuleId: string | null
}

const transactionColumns = {
  id: transactions.id,
  kind: transactions.kind,
  amountSen: transactions.amountSen,
  note: transactions.note,
  occurredAt: transactions.occurredAt,
  status: transactions.status,
  recurringRuleId: transactions.recurringRuleId,
  category: {
    id: categories.id,
    name: categories.name,
    emoji: categories.emoji,
    archived: categories.archived,
  },
}

const incomeColumns = {
  id: incomes.id,
  type: incomes.type,
  amountSen: incomes.amountSen,
  note: incomes.note,
  receivedOn: incomes.receivedOn,
  status: incomes.status,
  recurringRuleId: incomes.recurringRuleId,
}

type TransactionRow = {
  id: string
  kind: 'expense' | 'paid_back'
  amountSen: number
  note: string | null
  occurredAt: Date
  status: 'confirmed' | 'pending'
  recurringRuleId: string | null
  category: EntryCategory
}

type IncomeRow = {
  id: string
  type: 'salary' | 'other'
  amountSen: number
  note: string | null
  receivedOn: string
  status: 'confirmed' | 'pending'
  recurringRuleId: string | null
}

function fromTransaction(row: TransactionRow): Entry {
  return {
    source: 'transaction',
    id: row.id,
    kind: row.kind,
    amountSen: row.amountSen,
    note: row.note,
    at: row.occurredAt.getTime(),
    dateOnly: false,
    status: row.status,
    category: row.category,
    recurringRuleId: row.recurringRuleId,
  }
}

function fromIncome(row: IncomeRow): Entry {
  return {
    source: 'income',
    id: row.id,
    kind: row.type,
    amountSen: row.amountSen,
    note: row.note,
    at: noonOf(row.receivedOn),
    dateOnly: true,
    status: row.status,
    category: null,
    recurringRuleId: row.recurringRuleId,
  }
}

export async function getEntry(
  userId: string,
  ref: EntryRef,
): Promise<Entry | null> {
  const db = getDb()
  if (ref.source === 'transaction') {
    const rows = await db
      .select(transactionColumns)
      .from(transactions)
      .innerJoin(categories, eq(categories.id, transactions.categoryId))
      .where(and(eq(transactions.id, ref.id), eq(transactions.userId, userId)))
    const row = rows.at(0)
    return row ? fromTransaction(row) : null
  }
  const rows = await db
    .select(incomeColumns)
    .from(incomes)
    .where(and(eq(incomes.id, ref.id), eq(incomes.userId, userId)))
  const row = rows.at(0)
  return row ? fromIncome(row) : null
}

/** A month is at most a few hundred entries, so it's sent whole. */
const MONTH_LIMIT = 2000

export type SpendingMonth = {
  /** "YYYY-MM". */
  month: string
  todayKey: string
  /** Spending and refunds in the month, newest first. */
  entries: Array<Entry>
  /** The month of the first entry ever, so the chart knows where to stop. */
  firstMonth: string
}

export async function getSpendingMonth(
  userId: string,
  month: string,
): Promise<SpendingMonth> {
  const db = getDb()
  const todayKey = toDateKey(Date.now())
  const from = new Date(startOfDayMs(`${month}-01`))
  const to = new Date(startOfDayMs(`${addMonths(month, 1)}-01`))
  const [rows, first] = await Promise.all([
    db
      .select(transactionColumns)
      .from(transactions)
      .innerJoin(categories, eq(categories.id, transactions.categoryId))
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.occurredAt, from),
          lt(transactions.occurredAt, to),
        ),
      )
      .orderBy(desc(transactions.occurredAt), desc(transactions.id))
      .limit(MONTH_LIMIT),
    db
      .select({ at: min(transactions.occurredAt) })
      .from(transactions)
      .where(eq(transactions.userId, userId)),
  ])
  const firstAt = first.at(0)?.at
  const firstMonth = firstAt ? monthOf(toDateKey(firstAt.getTime())) : month
  return {
    month,
    todayKey,
    entries: rows.map(fromTransaction),
    firstMonth: firstMonth < month ? firstMonth : month,
  }
}

/** The latest entries of both kinds, newest first. */
export async function listRecent(
  userId: string,
  limit: number,
): Promise<Array<Entry>> {
  const db = getDb()
  const [spending, income] = await Promise.all([
    db
      .select(transactionColumns)
      .from(transactions)
      .innerJoin(categories, eq(categories.id, transactions.categoryId))
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.occurredAt), desc(transactions.id))
      .limit(limit),
    db
      .select(incomeColumns)
      .from(incomes)
      .where(eq(incomes.userId, userId))
      .orderBy(desc(incomes.receivedOn), desc(incomes.createdAt))
      .limit(limit),
  ])
  return [...spending.map(fromTransaction), ...income.map(fromIncome)]
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
}

/** The category must be the user's own; archived ones only if already in use. */
async function assertCategory(
  userId: string,
  categoryId: string,
  currentCategoryId?: string,
) {
  const category = (
    await getDb()
      .select({ archived: categories.archived })
      .from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
  ).at(0)
  if (!category) throw new UserFacingError('Category not found')
  if (category.archived && categoryId !== currentCategoryId) {
    throw new UserFacingError('That category has been archived')
  }
}

function assertIncomeDate(kind: EntryKind, occurredAt: number) {
  if (isIncomeKind(kind) && toDateKey(occurredAt) > toDateKey(Date.now())) {
    throw new UserFacingError('Income can’t be dated in the future')
  }
}

type EntryValues = {
  kind: EntryKind
  amountSen: number
  categoryId: string | null
  note: string | null
  occurredAt: number
}

function sourceOf(kind: EntryKind): EntrySource {
  return isIncomeKind(kind) ? 'income' : 'transaction'
}

/** A new rule that repeats an entry, starting from the entry's own date. */
function ruleInsert(userId: string, values: EntryValues, repeat: RepeatInput) {
  const startOn = toDateKey(values.occurredAt)
  const id = crypto.randomUUID()
  return {
    id,
    query: getDb()
      .insert(recurringRules)
      .values({
        id,
        userId,
        kind: values.kind,
        amountSen: values.amountSen,
        categoryId: needsCategory(values.kind) ? values.categoryId : null,
        note: values.note,
        startOn,
        every: repeat.every,
        unit: repeat.unit,
        nextDueOn: nextOccurrenceAfter(startOn, repeat, startOn),
      }),
  }
}

function entryInsert(
  userId: string,
  id: string,
  values: EntryValues,
  extra: { clientId: string | null; recurringRuleId: string | null },
) {
  const db = getDb()
  if (isIncomeKind(values.kind)) {
    return db.insert(incomes).values({
      id,
      userId,
      type: values.kind,
      amountSen: values.amountSen,
      receivedOn: toDateKey(values.occurredAt),
      note: values.note,
      ...extra,
    })
  }
  if (values.categoryId === null) throw new UserFacingError('Pick a category')
  return db.insert(transactions).values({
    id,
    userId,
    kind: values.kind,
    amountSen: values.amountSen,
    categoryId: values.categoryId,
    note: values.note,
    occurredAt: new Date(values.occurredAt),
    source: 'web',
    ...extra,
  })
}

async function findByClientId(
  userId: string,
  source: EntrySource,
  clientId: string,
): Promise<Entry | null> {
  const db = getDb()
  const table = source === 'income' ? incomes : transactions
  const row = (
    await db
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.userId, userId), eq(table.clientId, clientId)))
  ).at(0)
  return row ? getEntry(userId, { source, id: row.id }) : null
}

/**
 * Logs an entry (and its repeating rule, if set to repeat). Sending the same
 * clientId again returns the first one instead of logging a duplicate.
 */
export async function createEntry(
  userId: string,
  raw: CreateEntryInput,
): Promise<Entry> {
  const input = createEntryInput.parse(raw)
  const source = sourceOf(input.kind)

  const existing = await findByClientId(userId, source, input.clientId)
  if (existing) return existing

  assertIncomeDate(input.kind, input.occurredAt)
  if (input.categoryId !== null && needsCategory(input.kind)) {
    await assertCategory(userId, input.categoryId)
  }

  const id = crypto.randomUUID()
  const rule = input.repeat ? ruleInsert(userId, input, input.repeat) : null
  const insert = entryInsert(userId, id, input, {
    clientId: input.clientId,
    recurringRuleId: rule?.id ?? null,
  })

  try {
    // A D1 batch runs as one transaction: both rows are saved, or neither.
    if (rule) await getDb().batch([rule.query, insert])
    else await insert
  } catch (error) {
    // Two copies raced past the check above; the unique index kept one.
    const raced = await findByClientId(userId, source, input.clientId)
    if (raced) return raced
    throw error
  }

  const created = await getEntry(userId, { source, id })
  if (!created) throw new Error('Entry vanished after insert')
  return created
}

/**
 * Saves changes to an entry. Saving a "To confirm" entry confirms it. Moving
 * between spending and income moves the row to the other table (new id).
 */
export async function updateEntry(
  userId: string,
  raw: UpdateEntryInput,
): Promise<Entry> {
  const input = updateEntryInput.parse(raw)
  const current = await getEntry(userId, input.ref)
  if (!current) throw new UserFacingError('Entry not found')

  assertIncomeDate(input.kind, input.occurredAt)
  if (input.categoryId !== null && needsCategory(input.kind)) {
    await assertCategory(userId, input.categoryId, current.category?.id)
  }

  const db = getDb()
  // An entry that already repeats keeps its rule (edited on Recurring).
  const rule =
    input.repeat && !current.recurringRuleId
      ? ruleInsert(userId, input, input.repeat)
      : null
  const recurringRuleId = rule?.id ?? current.recurringRuleId
  const target = sourceOf(input.kind)

  if (target === current.source) {
    const update =
      target === 'income'
        ? db
            .update(incomes)
            .set({
              type: input.kind as 'salary' | 'other',
              amountSen: input.amountSen,
              receivedOn: toDateKey(input.occurredAt),
              note: input.note,
              status: 'confirmed',
              recurringRuleId,
              updatedAt: new Date(),
            })
            .where(and(eq(incomes.id, current.id), eq(incomes.userId, userId)))
        : db
            .update(transactions)
            .set({
              kind: input.kind as 'expense' | 'paid_back',
              amountSen: input.amountSen,
              categoryId: input.categoryId ?? current.category?.id,
              note: input.note,
              occurredAt: new Date(input.occurredAt),
              status: 'confirmed',
              recurringRuleId,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(transactions.id, current.id),
                eq(transactions.userId, userId),
              ),
            )
    if (rule) await db.batch([rule.query, update])
    else await update
    const updated = await getEntry(userId, input.ref)
    if (!updated) throw new UserFacingError('Entry not found')
    return updated
  }

  // Spending ↔ income: replace the row in one transaction.
  const id = crypto.randomUUID()
  const remove = deleteQuery(userId, input.ref)
  const insert = entryInsert(userId, id, input, {
    clientId: null,
    recurringRuleId,
  })
  if (rule) await db.batch([rule.query, remove, insert])
  else await db.batch([remove, insert])
  const moved = await getEntry(userId, { source: target, id })
  if (!moved) throw new Error('Entry vanished after moving')
  return moved
}

function deleteQuery(userId: string, ref: EntryRef) {
  const db = getDb()
  return ref.source === 'income'
    ? db
        .delete(incomes)
        .where(and(eq(incomes.id, ref.id), eq(incomes.userId, userId)))
        .returning({ id: incomes.id })
    : db
        .delete(transactions)
        .where(
          and(eq(transactions.id, ref.id), eq(transactions.userId, userId)),
        )
        .returning({ id: transactions.id })
}

/** Deletes one entry (its rule keeps repeating). False if it wasn't found. */
export async function deleteEntry(
  userId: string,
  ref: EntryRef,
): Promise<boolean> {
  const deleted = await deleteQuery(userId, ref)
  return deleted.length > 0
}

/** The latest salary's amount, to pre-fill the next one. */
export async function lastSalarySen(userId: string): Promise<number | null> {
  const row = (
    await getDb()
      .select({ amountSen: incomes.amountSen })
      .from(incomes)
      .where(
        and(
          eq(incomes.userId, userId),
          eq(incomes.type, 'salary'),
          eq(incomes.status, 'confirmed'),
        ),
      )
      .orderBy(desc(incomes.receivedOn), desc(incomes.createdAt))
      .limit(1)
  ).at(0)
  return row?.amountSen ?? null
}
