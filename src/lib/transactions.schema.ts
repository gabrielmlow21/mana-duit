import { z } from 'zod'
import { MAX_SEN } from './money'

// Shared by the forms, the server functions and (in v2) the public API.

export const itemInput = z.object({
  name: z.string().trim().min(1, 'Name the item').max(100),
  qty: z.number().int().positive().max(999),
  // The line total as printed on the receipt, not the unit price.
  amountSen: z.number().int().nonnegative().max(MAX_SEN),
})

/** An optional note: trimmed, and blank becomes null. */
export const noteInput = z
  .string()
  .trim()
  .max(200)
  .transform((v) => (v === '' ? null : v))
  .nullable()

export const transactionInput = z.object({
  kind: z.enum(['expense', 'paid_back']),
  amountSen: z.number().int().positive().max(MAX_SEN),
  categoryId: z.string().min(1),
  note: noteInput,
  occurredAt: z.number().int().positive(),
  items: z.array(itemInput).max(50),
})

export const createTransactionInput = transactionInput.extend({
  // Generated once per form, so a double tap or a retry can't log it twice.
  clientId: z.uuid(),
})

export const updateTransactionInput = transactionInput.extend({
  id: z.string().min(1),
})

export const listTransactionsInput = z.object({
  categoryId: z.string().min(1).optional(),
  q: z.string().trim().max(100).optional(),
  // "<occurredAt>_<id>" of the last row on the previous page.
  cursor: z.string().max(100).optional(),
})

export type ItemInput = z.infer<typeof itemInput>
export type TransactionInput = z.input<typeof transactionInput>
export type CreateTransactionInput = z.input<typeof createTransactionInput>
export type UpdateTransactionInput = z.input<typeof updateTransactionInput>
export type ListTransactionsInput = z.infer<typeof listTransactionsInput>
