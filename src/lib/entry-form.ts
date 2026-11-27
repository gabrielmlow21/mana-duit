import { z } from 'zod'
import {
  formatShortDate,
  fromDateTimeInput,
  toDateKey,
  toDateTimeInput,
} from './dates'
import { parseRinggit, senToInput } from './money'
import {
  MAX_EVERY,
  REPEAT_UNITS,
  describeRepeat,
  nextOccurrenceAfter,
} from './recurrence'
import type { Repeat, RepeatUnit } from './recurrence'
import { isIncomeKind } from './entries.schema'
import type { EntryInput, EntryKind } from './entries.schema'

// What the Add / Edit entry form holds while you type (React Hook Form
// values), how it's checked, and how it becomes an EntryInput.

export type Direction = 'spent' | 'received'
export type From = 'salary' | 'other' | 'refund'
export type Frequency = 'week' | 'month' | 'year' | 'custom'

export type EntryFormValues = {
  direction: Direction
  /** Received only: where the money came from. */
  from: From | null
  amount: string
  /** Spent: the category. Refund: which spending it was for. */
  categoryId: string | null
  note: string
  /** datetime-local value in Malaysia time; null means "now, when saved". */
  when: string | null
  repeat: boolean
  frequency: Frequency
  customEvery: string
  customUnit: RepeatUnit
}

export function emptyEntryValues(): EntryFormValues {
  return {
    direction: 'spent',
    from: null,
    amount: '',
    categoryId: null,
    note: '',
    when: null,
    repeat: false,
    frequency: 'month',
    customEvery: '2',
    customUnit: 'week',
  }
}

export function kindOf(values: {
  direction: Direction
  from: From | null
}): EntryKind | null {
  if (values.direction === 'spent') return 'expense'
  switch (values.from) {
    case 'refund':
      return 'paid_back'
    case 'salary':
      return 'salary'
    case 'other':
      return 'other'
    case null:
      return null
  }
}

/** Form fields for an existing entry's kind. */
export function directionFields(kind: EntryKind): {
  direction: Direction
  from: From | null
} {
  switch (kind) {
    case 'expense':
      return { direction: 'spent', from: null }
    case 'paid_back':
      return { direction: 'received', from: 'refund' }
    case 'salary':
      return { direction: 'received', from: 'salary' }
    case 'other':
      return { direction: 'received', from: 'other' }
  }
}

const presets: Record<Exclude<Frequency, 'custom'>, Repeat> = {
  week: { every: 1, unit: 'week' },
  month: { every: 1, unit: 'month' },
  year: { every: 1, unit: 'year' },
}

/** The form's repeat choice, or null when Repeat isn't ticked or is invalid. */
export function repeatOf(values: EntryFormValues): Repeat | null {
  if (!values.repeat) return null
  if (values.frequency !== 'custom') return presets[values.frequency]
  const every = Number(values.customEvery.trim())
  if (!Number.isInteger(every) || every < 1 || every > MAX_EVERY) return null
  return { every, unit: values.customUnit }
}

/** Form fields that show an existing repeat. */
export function repeatFields(
  repeat: Repeat,
): Pick<EntryFormValues, 'frequency' | 'customEvery' | 'customUnit'> {
  const preset = (Object.keys(presets) as Array<keyof typeof presets>).find(
    (key) =>
      presets[key].every === repeat.every && presets[key].unit === repeat.unit,
  )
  return {
    frequency: preset ?? 'custom',
    customEvery: String(repeat.every),
    customUnit: repeat.unit,
  }
}

/** The instant the entry is for: the chosen time, or now. */
export function occurredAtOf(
  values: Pick<EntryFormValues, 'when'>,
  now: number,
): number | null {
  return values.when === null ? now : fromDateTimeInput(values.when)
}

export function entryFormSchema(
  now: () => number = Date.now,
  { allowFutureIncome = false }: { allowFutureIncome?: boolean } = {},
) {
  return z
    .object({
      direction: z.enum(['spent', 'received']),
      from: z.enum(['salary', 'other', 'refund']).nullable(),
      amount: z.string(),
      categoryId: z.string().nullable(),
      note: z.string().max(200, 'Keep the note under 200 characters'),
      when: z.string().nullable(),
      repeat: z.boolean(),
      frequency: z.enum(['week', 'month', 'year', 'custom']),
      customEvery: z.string(),
      customUnit: z.enum(REPEAT_UNITS),
    })
    .superRefine((values, ctx) => {
      const issue = (path: keyof EntryFormValues, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message })

      if (parseRinggit(values.amount) === null) {
        issue('amount', 'Enter an amount')
      }
      const kind = kindOf(values)
      if (kind === null) issue('from', 'Pick where it’s from')
      if (kind === 'expense' && !values.categoryId) {
        issue('categoryId', 'Pick a category')
      }
      if (kind === 'paid_back' && !values.categoryId) {
        issue('categoryId', 'Pick which spending it was for')
      }
      const at = occurredAtOf(values, now())
      if (at === null) issue('when', 'Check the date')
      else if (
        !allowFutureIncome &&
        kind !== null &&
        isIncomeKind(kind) &&
        toDateKey(at) > toDateKey(now())
      ) {
        issue('when', 'Income can’t be dated in the future')
      }
      if (
        values.repeat &&
        values.frequency === 'custom' &&
        repeatOf(values) === null
      ) {
        issue('customEvery', `Use a whole number from 1 to ${MAX_EVERY}`)
      }
    })
}

/** Turns checked form values into an EntryInput. Returns null if invalid. */
export function toEntryInput(
  values: EntryFormValues,
  now: number = Date.now(),
): EntryInput | null {
  const kind = kindOf(values)
  const amountSen = parseRinggit(values.amount)
  const occurredAt = occurredAtOf(values, now)
  if (kind === null || amountSen === null || occurredAt === null) return null
  return {
    kind,
    amountSen,
    categoryId: isIncomeKind(kind) ? null : values.categoryId,
    note: values.note,
    occurredAt,
    repeat: repeatOf(values),
  }
}

/** Values for editing an entry. */
export function valuesFromEntry(entry: {
  kind: EntryKind
  amountSen: number
  note: string | null
  at: number
  category: { id: string } | null
}): EntryFormValues {
  return {
    ...emptyEntryValues(),
    ...directionFields(entry.kind),
    amount: senToInput(entry.amountSen),
    categoryId: entry.category?.id ?? null,
    note: entry.note ?? '',
    when: toDateTimeInput(entry.at),
  }
}

/** The line under Repeat: when the next one will show up. */
export function repeatHint(
  values: EntryFormValues,
  now: number,
  { forRule = false }: { forRule?: boolean } = {},
): string | null {
  const repeat = repeatOf(values)
  const at = occurredAtOf(values, now)
  if (!repeat || at === null) return null
  const todayKey = toDateKey(now)
  const startKey = toDateKey(at)
  const next = formatShortDate(
    nextOccurrenceAfter(startKey, repeat, startKey),
    todayKey,
  )
  if (forRule) {
    // On a rule, the chosen date is itself the next one.
    return `Shows up as “To confirm” on ${formatShortDate(startKey, todayKey)}, then ${next}, and ${describeRepeat(repeat).toLowerCase()} after that.`
  }
  const kind = kindOf(values)
  if (values.frequency === 'custom') {
    return `${describeRepeat(repeat)} from ${formatShortDate(startKey, todayKey)}. Next one shows up as “To confirm” on ${next}.`
  }
  const tail =
    kind !== null && isIncomeKind(kind) ? '' : ' It’s listed on Recurring.'
  return `Next one shows up as “To confirm” on ${next}, so you only check the amount.${tail}`
}
