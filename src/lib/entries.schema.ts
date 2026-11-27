import { z } from 'zod'
import { MAX_SEN } from './money'
import { MAX_EVERY, REPEAT_UNITS } from './recurrence'

// One input for everything logged on Add: spending and refunds (stored in
// `transactions`) and salary and other income (stored in `incomes`). Shared by
// the forms, the server functions and (in v2) the public API.

export const ENTRY_KINDS = ['expense', 'paid_back', 'salary', 'other'] as const
export type EntryKind = (typeof ENTRY_KINDS)[number]

/** Kinds that need a spending category (the others are income). */
export function needsCategory(kind: EntryKind): boolean {
  return kind === 'expense' || kind === 'paid_back'
}

export function isIncomeKind(kind: EntryKind): kind is 'salary' | 'other' {
  return kind === 'salary' || kind === 'other'
}

/** An optional note: trimmed, and blank becomes null. */
export const noteInput = z
  .string()
  .trim()
  .max(200)
  .transform((v) => (v === '' ? null : v))
  .nullable()

export const repeatInput = z.object({
  every: z.number().int().min(1).max(MAX_EVERY),
  unit: z.enum(REPEAT_UNITS),
})

const entryFields = {
  kind: z.enum(ENTRY_KINDS),
  amountSen: z.number().int().positive().max(MAX_SEN),
  categoryId: z.string().min(1).nullable(),
  note: noteInput,
  /** When it happened (epoch ms). Income only keeps the Malaysian date. */
  occurredAt: z.number().int().positive(),
  /** Set to repeat: later occurrences show up as "To confirm". */
  repeat: repeatInput.nullable(),
}

function categoryMatchesKind(
  value: { kind: EntryKind; categoryId: string | null },
  ctx: z.RefinementCtx,
) {
  if (needsCategory(value.kind) && value.categoryId === null) {
    ctx.addIssue({
      code: 'custom',
      path: ['categoryId'],
      message: 'Pick a category',
    })
  }
}

export const entryInput = z.object(entryFields).superRefine(categoryMatchesKind)

export const createEntryInput = z
  .object({
    ...entryFields,
    // Generated once per form, so a double tap or a retry can't log it twice.
    clientId: z.uuid(),
  })
  .superRefine(categoryMatchesKind)

export const entrySource = z.enum(['transaction', 'income'])
export type EntrySource = z.infer<typeof entrySource>

export const entryRef = z.object({
  source: entrySource,
  id: z.string().min(1),
})
export type EntryRef = z.infer<typeof entryRef>

export const updateEntryInput = z
  .object({ ...entryFields, ref: entryRef })
  .superRefine(categoryMatchesKind)

/** Editing a repeating rule: the next date it comes round, and how often. */
export const updateRuleInput = z
  .object({
    id: z.string().min(1),
    kind: entryFields.kind,
    amountSen: entryFields.amountSen,
    categoryId: entryFields.categoryId,
    note: entryFields.note,
    nextDueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    repeat: repeatInput,
  })
  .superRefine(categoryMatchesKind)

export const monthKeyInput = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)

export type EntryInput = z.input<typeof entryInput>
export type CreateEntryInput = z.input<typeof createEntryInput>
export type UpdateEntryInput = z.input<typeof updateEntryInput>
export type UpdateRuleInput = z.input<typeof updateRuleInput>
export type RepeatInput = z.infer<typeof repeatInput>
