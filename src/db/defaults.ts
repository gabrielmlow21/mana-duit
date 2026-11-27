// Default categories every account starts with (editable later).
// Used by scripts/create-user.ts and the backfill migration
// (drizzle/0002_backfill_defaults.sql) — keep the two in sync.
export const DEFAULT_CATEGORIES = [
  { emoji: '🍜', name: 'Food & Drinks' },
  { emoji: '🛒', name: 'Groceries' },
  { emoji: '🚗', name: 'Transport' },
  { emoji: '✈️', name: 'Travel' },
  { emoji: '🛍️', name: 'Shopping' },
  { emoji: '🧾', name: 'Bills' },
  { emoji: '🎬', name: 'Fun' },
  { emoji: '💊', name: 'Health' },
  { emoji: '💸', name: 'Transfers & Others' },
] as const

// 1 = calendar months.
export const DEFAULT_CYCLE_START_DAY = 1
