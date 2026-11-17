import { fromDateTimeInput, toDateTimeInput } from './dates'
import { parseRinggit, senToInput } from './money'
import type { Transaction } from './transactions.server'
import type { TransactionInput } from './transactions.schema'

// What the Add/Edit form holds while you type, and how it becomes an API input.

export type ItemDraft = {
  key: string
  name: string
  qty: string
  amount: string
}

export type FormValues = {
  kind: 'expense' | 'paid_back'
  amount: string
  categoryId: string | null
  note: string
  /** datetime-local value in Malaysia time; null means "now, when saved". */
  when: string | null
  items: Array<ItemDraft>
}

export function emptyFormValues(): FormValues {
  return {
    kind: 'expense',
    amount: '',
    categoryId: null,
    note: '',
    when: null,
    items: [],
  }
}

export function newItemDraft(): ItemDraft {
  return { key: crypto.randomUUID(), name: '', qty: '1', amount: '' }
}

export function formValuesFromTransaction(t: Transaction): FormValues {
  return {
    kind: t.kind,
    amount: senToInput(t.amountSen),
    categoryId: t.category.id,
    note: t.note ?? '',
    when: toDateTimeInput(t.occurredAt),
    items: t.items.map((item) => ({
      key: item.id,
      name: item.name,
      qty: String(item.qty),
      amount: item.amountSen === 0 ? '' : senToInput(item.amountSen),
    })),
  }
}

export type FormResult =
  { ok: true; input: TransactionInput } | { ok: false; error: string }

/** Checks the form and turns it into a TransactionInput. */
export function toTransactionInput(
  values: FormValues,
  now: number = Date.now(),
): FormResult {
  const amountSen = parseRinggit(values.amount)
  if (amountSen === null) return { ok: false, error: 'Enter an amount' }
  if (!values.categoryId) return { ok: false, error: 'Pick a category' }

  const occurredAt = values.when === null ? now : fromDateTimeInput(values.when)
  if (occurredAt === null) return { ok: false, error: 'Check the date' }

  const items: TransactionInput['items'] = []
  for (const [index, draft] of values.items.entries()) {
    const name = draft.name.trim()
    const blank = name === '' && draft.amount.trim() === ''
    if (blank) continue // an untouched row is ignored, not an error
    const label = `Item ${index + 1}`
    if (name === '') return { ok: false, error: `${label}: add a name` }
    const qty = Number(draft.qty.trim() || '1')
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) {
      return { ok: false, error: `${label}: quantity must be 1–999` }
    }
    const itemSen = draft.amount.trim() === '' ? 0 : parseRinggit(draft.amount)
    if (itemSen === null) {
      return { ok: false, error: `${label}: check the amount` }
    }
    items.push({ name, qty, amountSen: itemSen })
  }

  return {
    ok: true,
    input: {
      kind: values.kind,
      amountSen,
      categoryId: values.categoryId,
      note: values.note,
      occurredAt,
      items,
    },
  }
}

/** Sum of the item amounts typed so far (ignores ones that don't parse). */
export function itemsTotalSen(items: Array<ItemDraft>): number {
  return items.reduce((sum, item) => sum + (parseRinggit(item.amount) ?? 0), 0)
}
