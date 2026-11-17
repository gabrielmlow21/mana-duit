import { z } from 'zod'
import { isDateKey } from './dates'
import { MAX_SEN } from './money'
import { noteInput } from './transactions.schema'

export const incomeInput = z.object({
  type: z.enum(['salary', 'other']),
  amountSen: z.number().int().positive().max(MAX_SEN),
  /** "YYYY-MM-DD", Malaysia time. */
  receivedOn: z.string().refine(isDateKey, 'Check the date'),
  note: noteInput,
})

export const updateIncomeInput = incomeInput.extend({
  id: z.string().min(1),
})

export type IncomeInput = z.input<typeof incomeInput>
export type UpdateIncomeInput = z.input<typeof updateIncomeInput>
