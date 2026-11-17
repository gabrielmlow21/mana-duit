import { and, desc, eq } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { incomes } from '#/db/schema'
import { toDateKey } from './dates'
import { incomeInput, updateIncomeInput } from './incomes.schema'
import type { IncomeInput, UpdateIncomeInput } from './incomes.schema'
import { UserFacingError } from './transactions.server'

// Income logic, shared by the web app's server functions and (in v2) the
// public API. Every function takes the owner's userId and only touches their rows.

export type Income = {
  id: string
  type: 'salary' | 'other'
  amountSen: number
  receivedOn: string
  note: string | null
}

const incomeColumns = {
  id: incomes.id,
  type: incomes.type,
  amountSen: incomes.amountSen,
  receivedOn: incomes.receivedOn,
  note: incomes.note,
}

function assertNotFuture(receivedOn: string) {
  if (receivedOn > toDateKey(Date.now())) {
    throw new UserFacingError("The received date can't be in the future")
  }
}

/** All income, newest first. A few entries a month, so no paging. */
export function listIncomes(userId: string): Promise<Array<Income>> {
  return getDb()
    .select(incomeColumns)
    .from(incomes)
    .where(eq(incomes.userId, userId))
    .orderBy(desc(incomes.receivedOn), desc(incomes.createdAt))
}

export async function getIncome(
  userId: string,
  id: string,
): Promise<Income | null> {
  const rows = await getDb()
    .select(incomeColumns)
    .from(incomes)
    .where(and(eq(incomes.id, id), eq(incomes.userId, userId)))
  return rows.at(0) ?? null
}

export async function createIncome(
  userId: string,
  raw: IncomeInput,
): Promise<Income> {
  const input = incomeInput.parse(raw)
  assertNotFuture(input.receivedOn)
  const rows = await getDb()
    .insert(incomes)
    .values({ ...input, userId })
    .returning(incomeColumns)
  const created = rows.at(0)
  if (!created) throw new Error('Income vanished after insert')
  return created
}

export async function updateIncome(
  userId: string,
  raw: UpdateIncomeInput,
): Promise<Income> {
  const { id, ...input } = updateIncomeInput.parse(raw)
  assertNotFuture(input.receivedOn)
  const rows = await getDb()
    .update(incomes)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(incomes.id, id), eq(incomes.userId, userId)))
    .returning(incomeColumns)
  const updated = rows.at(0)
  if (!updated) throw new UserFacingError('Income not found')
  return updated
}

/** Returns false if it wasn't found. */
export async function deleteIncome(
  userId: string,
  id: string,
): Promise<boolean> {
  const deleted = await getDb()
    .delete(incomes)
    .where(and(eq(incomes.id, id), eq(incomes.userId, userId)))
    .returning({ id: incomes.id })
  return deleted.length > 0
}
