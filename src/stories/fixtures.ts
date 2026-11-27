import type { Entry } from '#/lib/entries.functions'
import type { Category } from '#/lib/categories.functions'

// Made-up data for stories, shaped like the server's.

export const categories: Array<Category> = [
  { id: 'food', name: 'Food & Drinks', emoji: '🍜' },
  { id: 'groceries', name: 'Groceries', emoji: '🛒' },
  { id: 'transport', name: 'Transport', emoji: '🚗' },
  { id: 'travel', name: 'Travel', emoji: '✈️' },
  { id: 'shopping', name: 'Shopping', emoji: '🛍️' },
  { id: 'bills', name: 'Bills', emoji: '🧾' },
  { id: 'fun', name: 'Fun', emoji: '🎬' },
  { id: 'health', name: 'Health', emoji: '💊' },
  { id: 'other', name: 'Transfers & Others', emoji: '💸' },
]

const category = (id: string) => {
  const c = categories.find((x) => x.id === id) ?? categories[0]
  return { ...c, archived: false }
}

const at = (iso: string) => Date.parse(`${iso}+08:00`)

export const todayKey = '2026-11-26'

export const entries: Array<Entry> = [
  {
    source: 'transaction',
    id: 't1',
    kind: 'expense',
    amountSen: 1250,
    note: 'Nasi lemak + teh ais',
    at: at('2026-11-26T08:12:00'),
    dateOnly: false,
    status: 'confirmed',
    category: category('food'),
    recurringRuleId: null,
  },
  {
    source: 'transaction',
    id: 't2',
    kind: 'expense',
    amountSen: 12_900,
    note: 'Unifi',
    at: at('2026-11-25T09:00:00'),
    dateOnly: false,
    status: 'pending',
    category: category('bills'),
    recurringRuleId: 'r1',
  },
  {
    source: 'transaction',
    id: 't3',
    kind: 'paid_back',
    amountSen: 3000,
    note: 'Refund for the shoes',
    at: at('2026-11-08T16:40:00'),
    dateOnly: false,
    status: 'confirmed',
    category: category('shopping'),
    recurringRuleId: null,
  },
  {
    source: 'income',
    id: 'i1',
    kind: 'salary',
    amountSen: 500_000,
    note: null,
    at: at('2026-11-25T12:00:00'),
    dateOnly: true,
    status: 'confirmed',
    category: null,
    recurringRuleId: null,
  },
]
