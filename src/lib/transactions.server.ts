import { and, asc, desc, eq, inArray, lt, or, sql } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { categories, transactionItems, transactions } from '#/db/schema'
import {
  createTransactionInput,
  updateTransactionInput,
} from './transactions.schema'
import type {
  CreateTransactionInput,
  ItemInput,
  ListTransactionsInput,
  UpdateTransactionInput,
} from './transactions.schema'

// Transaction logic, shared by the web app's server functions and (in v2) the
// public API. Every function takes the owner's userId and only touches their rows.

export const PAGE_SIZE = 50

export type TransactionItem = {
  id: string
  name: string
  qty: number
  amountSen: number
}

export type Transaction = {
  id: string
  kind: 'expense' | 'paid_back'
  amountSen: number
  note: string | null
  occurredAt: number
  status: 'confirmed' | 'pending'
  source: 'web' | 'popup_ios' | 'popup_android' | 'recurring'
  category: { id: string; name: string; emoji: string; archived: boolean }
  items: Array<TransactionItem>
}

export type TransactionPage = {
  rows: Array<Transaction>
  nextCursor: string | null
}

export class UserFacingError extends Error {}

const transactionColumns = {
  id: transactions.id,
  kind: transactions.kind,
  amountSen: transactions.amountSen,
  note: transactions.note,
  occurredAt: transactions.occurredAt,
  status: transactions.status,
  source: transactions.source,
  category: {
    id: categories.id,
    name: categories.name,
    emoji: categories.emoji,
    archived: categories.archived,
  },
}

type Row = Omit<Transaction, 'occurredAt' | 'items'> & { occurredAt: Date }

async function withItems(rows: Array<Row>): Promise<Array<Transaction>> {
  if (rows.length === 0) return []
  const items = await getDb()
    .select({
      id: transactionItems.id,
      transactionId: transactionItems.transactionId,
      name: transactionItems.name,
      qty: transactionItems.qty,
      amountSen: transactionItems.amountSen,
    })
    .from(transactionItems)
    .where(
      inArray(
        transactionItems.transactionId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(transactionItems.sort))

  const byTransaction = new Map<string, Array<TransactionItem>>()
  for (const { transactionId, ...item } of items) {
    const list = byTransaction.get(transactionId) ?? []
    list.push(item)
    byTransaction.set(transactionId, list)
  }
  return rows.map((r) => ({
    ...r,
    occurredAt: r.occurredAt.getTime(),
    items: byTransaction.get(r.id) ?? [],
  }))
}

function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, '\\$&')
}

function parseCursor(cursor: string) {
  const at = cursor.indexOf('_')
  const ms = Number(cursor.slice(0, at))
  const id = cursor.slice(at + 1)
  if (at < 1 || !Number.isSafeInteger(ms) || id === '') {
    throw new UserFacingError('Invalid page cursor')
  }
  return { occurredAt: new Date(ms), id }
}

/** Newest first, PAGE_SIZE at a time, optionally filtered by category or text. */
export async function listTransactions(
  userId: string,
  { categoryId, q, cursor }: ListTransactionsInput,
): Promise<TransactionPage> {
  const conditions: Array<SQL | undefined> = [eq(transactions.userId, userId)]
  if (categoryId) conditions.push(eq(transactions.categoryId, categoryId))
  if (q) {
    // Matches the note or any item name. SQLite's LIKE ignores ASCII case.
    const pattern = `%${escapeLike(q)}%`
    conditions.push(
      or(
        sql`${transactions.note} like ${pattern} escape '\\'`,
        sql`exists (select 1 from ${transactionItems} where ${transactionItems.transactionId} = ${transactions.id} and ${transactionItems.name} like ${pattern} escape '\\')`,
      ),
    )
  }
  if (cursor) {
    const c = parseCursor(cursor)
    conditions.push(
      or(
        lt(transactions.occurredAt, c.occurredAt),
        and(
          eq(transactions.occurredAt, c.occurredAt),
          lt(transactions.id, c.id),
        ),
      ),
    )
  }

  const rows = await getDb()
    .select(transactionColumns)
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(and(...conditions))
    .orderBy(desc(transactions.occurredAt), desc(transactions.id))
    .limit(PAGE_SIZE + 1)

  const page = rows.slice(0, PAGE_SIZE)
  const last = page.at(-1)
  return {
    rows: await withItems(page),
    nextCursor:
      rows.length > PAGE_SIZE && last
        ? `${last.occurredAt.getTime()}_${last.id}`
        : null,
  }
}

export async function getTransaction(
  userId: string,
  id: string,
): Promise<Transaction | null> {
  const rows = await getDb()
    .select(transactionColumns)
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
  return (await withItems(rows)).at(0) ?? null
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

function itemRows(transactionId: string, items: Array<ItemInput>) {
  return items.map((item, sort) => ({ ...item, transactionId, sort }))
}

/**
 * Logs a transaction. Sending the same clientId again returns the first one
 * instead of logging a duplicate, so retries are safe.
 */
export async function createTransaction(
  userId: string,
  raw: CreateTransactionInput,
  source: Transaction['source'] = 'web',
): Promise<Transaction> {
  const input = createTransactionInput.parse(raw)
  const db = getDb()

  const findExisting = async () => {
    const existing = (
      await db
        .select({ id: transactions.id })
        .from(transactions)
        .where(
          and(
            eq(transactions.userId, userId),
            eq(transactions.clientId, input.clientId),
          ),
        )
    ).at(0)
    return existing ? getTransaction(userId, existing.id) : null
  }

  const existing = await findExisting()
  if (existing) return existing

  await assertCategory(userId, input.categoryId)

  const id = crypto.randomUUID()
  const insertTransaction = db.insert(transactions).values({
    id,
    userId,
    kind: input.kind,
    amountSen: input.amountSen,
    categoryId: input.categoryId,
    note: input.note,
    occurredAt: new Date(input.occurredAt),
    source,
    clientId: input.clientId,
  })

  try {
    // A D1 batch runs as one transaction: all rows are saved, or none.
    if (input.items.length > 0) {
      await db.batch([
        insertTransaction,
        db.insert(transactionItems).values(itemRows(id, input.items)),
      ])
    } else {
      await insertTransaction
    }
  } catch (error) {
    // Two copies raced past the check above; the unique index kept one.
    const raced = await findExisting()
    if (raced) return raced
    throw error
  }

  const created = await getTransaction(userId, id)
  if (!created) throw new Error('Transaction vanished after insert')
  return created
}

export async function updateTransaction(
  userId: string,
  raw: UpdateTransactionInput,
): Promise<Transaction> {
  const input = updateTransactionInput.parse(raw)
  const current = await getTransaction(userId, input.id)
  if (!current) throw new UserFacingError('Transaction not found')
  await assertCategory(userId, input.categoryId, current.category.id)

  const db = getDb()
  const owned = and(
    eq(transactions.id, input.id),
    eq(transactions.userId, userId),
  )
  const update = db
    .update(transactions)
    .set({
      kind: input.kind,
      amountSen: input.amountSen,
      categoryId: input.categoryId,
      note: input.note,
      occurredAt: new Date(input.occurredAt),
      updatedAt: new Date(),
    })
    .where(owned)
  const clearItems = db
    .delete(transactionItems)
    .where(eq(transactionItems.transactionId, input.id))

  if (input.items.length > 0) {
    await db.batch([
      update,
      clearItems,
      db.insert(transactionItems).values(itemRows(input.id, input.items)),
    ])
  } else {
    await db.batch([update, clearItems])
  }

  const updated = await getTransaction(userId, input.id)
  if (!updated) throw new UserFacingError('Transaction not found')
  return updated
}

/** Deletes a transaction and its items. Returns false if it wasn't found. */
export async function deleteTransaction(
  userId: string,
  id: string,
): Promise<boolean> {
  const deleted = await getDb()
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .returning({ id: transactions.id })
  return deleted.length > 0
}
