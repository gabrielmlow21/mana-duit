import { and, asc, eq, lte } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { categories, incomes, recurringRules, transactions } from '#/db/schema'
import { startOfDayMs, toDateKey } from './dates'
import { UserFacingError } from './errors'
import { nextOccurrenceAfter, occurrencesBetween } from './recurrence'
import type { Repeat } from './recurrence'
import { isIncomeKind, needsCategory, updateRuleInput } from './entries.schema'
import type { EntryKind, UpdateRuleInput } from './entries.schema'
import type { EntryCategory } from './entries.server'

// Repeating entries. Each occurrence is posted as a pending ("To confirm")
// entry on its day: by the daily cron, and on demand when someone opens the
// dashboard, so a missed cron run catches up.

export type Rule = {
  id: string
  kind: EntryKind
  amountSen: number
  note: string | null
  category: EntryCategory | null
  startOn: string
  nextDueOn: string
  repeat: Repeat
}

const ruleColumns = {
  id: recurringRules.id,
  userId: recurringRules.userId,
  kind: recurringRules.kind,
  amountSen: recurringRules.amountSen,
  note: recurringRules.note,
  startOn: recurringRules.startOn,
  nextDueOn: recurringRules.nextDueOn,
  every: recurringRules.every,
  unit: recurringRules.unit,
  categoryId: recurringRules.categoryId,
  categoryName: categories.name,
  categoryEmoji: categories.emoji,
  categoryArchived: categories.archived,
}

type RuleRow = {
  id: string
  userId: string
  kind: EntryKind
  amountSen: number
  note: string | null
  startOn: string
  nextDueOn: string
  every: number
  unit: Repeat['unit']
  categoryId: string | null
  categoryName: string | null
  categoryEmoji: string | null
  categoryArchived: boolean | null
}

function toRule(row: RuleRow): Rule {
  return {
    id: row.id,
    kind: row.kind,
    amountSen: row.amountSen,
    note: row.note,
    category:
      row.categoryId !== null && row.categoryName !== null
        ? {
            id: row.categoryId,
            name: row.categoryName,
            emoji: row.categoryEmoji ?? '',
            archived: row.categoryArchived ?? false,
          }
        : null,
    startOn: row.startOn,
    nextDueOn: row.nextDueOn,
    repeat: { every: row.every, unit: row.unit },
  }
}

function selectRules() {
  return getDb()
    .select(ruleColumns)
    .from(recurringRules)
    .leftJoin(categories, eq(categories.id, recurringRules.categoryId))
}

/** A user's rules, soonest first. */
export async function listRules(userId: string): Promise<Array<Rule>> {
  const rows = await selectRules()
    .where(eq(recurringRules.userId, userId))
    .orderBy(asc(recurringRules.nextDueOn), asc(recurringRules.createdAt))
  return rows.map(toRule)
}

export async function getRule(
  userId: string,
  id: string,
): Promise<Rule | null> {
  const rows = await selectRules().where(
    and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)),
  )
  const row = rows.at(0)
  return row ? toRule(row) : null
}

/**
 * Saves a rule. The chosen date becomes its next occurrence and the new
 * anchor for later ones.
 */
export async function updateRule(
  userId: string,
  raw: UpdateRuleInput,
): Promise<Rule> {
  const input = updateRuleInput.parse(raw)
  const current = await getRule(userId, input.id)
  if (!current) throw new UserFacingError('Repeating entry not found')
  if (input.categoryId !== null && needsCategory(input.kind)) {
    const category = (
      await getDb()
        .select({ archived: categories.archived })
        .from(categories)
        .where(
          and(
            eq(categories.id, input.categoryId),
            eq(categories.userId, userId),
          ),
        )
    ).at(0)
    if (!category) throw new UserFacingError('Category not found')
    if (category.archived && input.categoryId !== current.category?.id) {
      throw new UserFacingError('That category has been archived')
    }
  }
  await getDb()
    .update(recurringRules)
    .set({
      kind: input.kind,
      amountSen: input.amountSen,
      categoryId: needsCategory(input.kind) ? input.categoryId : null,
      note: input.note,
      startOn: input.nextDueOn,
      nextDueOn: input.nextDueOn,
      every: input.repeat.every,
      unit: input.repeat.unit,
      updatedAt: new Date(),
    })
    .where(
      and(eq(recurringRules.id, input.id), eq(recurringRules.userId, userId)),
    )
  // A date of today or earlier is due straight away.
  await postDue(toDateKey(Date.now()), userId)
  const updated = await getRule(userId, input.id)
  if (!updated) throw new UserFacingError('Repeating entry not found')
  return updated
}

/** Stops a rule repeating. Entries it already posted stay. */
export async function deleteRule(userId: string, id: string): Promise<boolean> {
  const deleted = await getDb()
    .delete(recurringRules)
    .where(and(eq(recurringRules.id, id), eq(recurringRules.userId, userId)))
    .returning({ id: recurringRules.id })
  return deleted.length > 0
}

/** Posted entries are timed 9:00 am on their day. */
const POST_HOUR_MS = 9 * 60 * 60 * 1000
/** Most occurrences one rule posts in one run (a long-missed daily rule). */
const MAX_PER_RUN = 62

/**
 * Posts every occurrence due on or before `todayKey` as a pending entry and
 * moves each rule's next date on. Safe to run twice: each occurrence has a
 * client id the unique index refuses to repeat. Leave out `userId` to run it
 * for everyone (the cron).
 */
export async function postDue(
  todayKey: string,
  userId?: string,
): Promise<number> {
  const db = getDb()
  const due = await selectRules().where(
    and(
      lte(recurringRules.nextDueOn, todayKey),
      userId ? eq(recurringRules.userId, userId) : undefined,
    ),
  )

  let posted = 0
  for (const row of due) {
    const rule = toRule(row)
    const dates = occurrencesBetween(
      rule.startOn,
      rule.repeat,
      rule.nextDueOn,
      todayKey,
      MAX_PER_RUN,
    )
    const last = dates.at(-1) ?? todayKey
    const inserts = dates.map((date) => {
      const shared = {
        userId: row.userId,
        amountSen: rule.amountSen,
        note: rule.note,
        status: 'pending' as const,
        recurringRuleId: rule.id,
        clientId: `rule:${rule.id}:${date}`,
      }
      if (isIncomeKind(rule.kind)) {
        return db
          .insert(incomes)
          .values({ ...shared, type: rule.kind, receivedOn: date })
          .onConflictDoNothing()
      }
      if (!rule.category) throw new Error(`Rule ${rule.id} has no category`)
      return db
        .insert(transactions)
        .values({
          ...shared,
          kind: rule.kind,
          categoryId: rule.category.id,
          occurredAt: new Date(startOfDayMs(date) + POST_HOUR_MS),
          source: 'recurring',
        })
        .onConflictDoNothing()
    })
    // Only move on if nobody else moved this rule in the meantime.
    const advance = db
      .update(recurringRules)
      .set({ nextDueOn: nextOccurrenceAfter(rule.startOn, rule.repeat, last) })
      .where(
        and(
          eq(recurringRules.id, rule.id),
          eq(recurringRules.nextDueOn, rule.nextDueOn),
        ),
      )
    await db.batch([advance, ...inserts])
    posted += dates.length
  }
  return posted
}
