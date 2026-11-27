import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

// --- better-auth tables (field names must match better-auth's models) ---

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
}

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' })
    .notNull()
    .default(false),
  image: text('image'),
  ...timestamps,
})

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  token: text('token').notNull().unique(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  ...timestamps,
})

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: integer('access_token_expires_at', {
    mode: 'timestamp_ms',
  }),
  refreshTokenExpiresAt: integer('refresh_token_expires_at', {
    mode: 'timestamp_ms',
  }),
  scope: text('scope'),
  password: text('password'),
  ...timestamps,
})

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  ...timestamps,
})

// --- Mana Duit tables ---
// Money is integer sen (RM8.50 = 850). Instants are epoch ms; calendar
// dates (income received, recurring dates) are 'YYYY-MM-DD' in Malaysia time.

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID())

const userId = () =>
  text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })

export const userProfile = sqliteTable(
  'user_profile',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    // The day each cycle starts. 1 = calendar months (the default); 25 = the
    // 25th to the 24th. Months without that day start on their last day.
    cycleStartDay: integer('cycle_start_day').notNull().default(1),
    // What the dashboard bar measures spending against. Null = the income
    // added in that cycle.
    cycleAmountSen: integer('cycle_amount_sen'),
    // Hash of the token for the v2 API (phone pop-ups and Android app).
    ingestTokenHash: text('ingest_token_hash'),
    ingestTokenCreatedAt: integer('ingest_token_created_at', {
      mode: 'timestamp_ms',
    }),
    ...timestamps,
  },
  (t) => [
    check('cycle_start_day_range', sql`${t.cycleStartDay} between 1 and 31`),
    check(
      'cycle_amount_positive',
      sql`${t.cycleAmountSen} is null or ${t.cycleAmountSen} > 0`,
    ),
  ],
)

export const categories = sqliteTable(
  'categories',
  {
    id: id(),
    userId: userId(),
    name: text('name').notNull(),
    emoji: text('emoji').notNull(),
    sort: integer('sort').notNull().default(0),
    // Archived instead of deleted, so old transactions keep their category.
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex('categories_user_name').on(t.userId, t.name)],
)

export const RECURRING_KINDS = [
  'expense',
  'paid_back',
  'salary',
  'other',
] as const
export const RECURRING_UNITS = ['day', 'week', 'month', 'year'] as const

// Anything set to repeat on Add. Each occurrence is posted as a pending
// ("To confirm") entry on its day, so the amount gets checked.
export const recurringRules = sqliteTable(
  'recurring_rules',
  {
    id: id(),
    userId: userId(),
    // expense / paid_back post to transactions; salary / other to incomes.
    kind: text('kind', { enum: RECURRING_KINDS }).notNull(),
    amountSen: integer('amount_sen').notNull(),
    // Required for expense / paid_back, empty for income.
    categoryId: text('category_id').references(() => categories.id),
    note: text('note'),
    // The first occurrence; later ones are counted from it, so a rule on the
    // 31st stays on the 31st (or the month's last day).
    startOn: text('start_on').notNull(),
    every: integer('every').notNull().default(1),
    unit: text('unit', { enum: RECURRING_UNITS }).notNull(),
    // The next occurrence that hasn't been posted yet.
    nextDueOn: text('next_due_on').notNull(),
    ...timestamps,
  },
  (t) => [
    index('recurring_rules_user').on(t.userId),
    index('recurring_rules_due').on(t.nextDueOn),
    check('recurring_amount_positive', sql`${t.amountSen} > 0`),
    check(
      'recurring_kind',
      sql`${t.kind} in ('expense', 'paid_back', 'salary', 'other')`,
    ),
    check('recurring_unit', sql`${t.unit} in ('day', 'week', 'month', 'year')`),
    check('recurring_every_range', sql`${t.every} between 1 and 366`),
    check(
      'recurring_category_matches_kind',
      sql`(${t.kind} in ('salary', 'other')) = (${t.categoryId} is null)`,
    ),
    check(
      'recurring_dates_format',
      sql`${t.startOn} glob '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' and ${t.nextDueOn} glob '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'`,
    ),
  ],
)

export const transactions = sqliteTable(
  'transactions',
  {
    id: id(),
    userId: userId(),
    kind: text('kind', { enum: ['expense', 'paid_back'] })
      .notNull()
      .default('expense'),
    amountSen: integer('amount_sen').notNull(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    note: text('note'),
    occurredAt: integer('occurred_at', { mode: 'timestamp_ms' }).notNull(),
    // pending = a variable recurring bill waiting for its real amount.
    status: text('status', { enum: ['confirmed', 'pending'] })
      .notNull()
      .default('confirmed'),
    source: text('source', {
      enum: ['web', 'popup_ios', 'popup_android', 'recurring'],
    }).notNull(),
    recurringRuleId: text('recurring_rule_id').references(
      () => recurringRules.id,
      { onDelete: 'set null' },
    ),
    // Set by the phone pop-ups so a resent entry isn't logged twice.
    clientId: text('client_id'),
    ...timestamps,
  },
  (t) => [
    index('transactions_user_occurred').on(t.userId, t.occurredAt),
    uniqueIndex('transactions_user_client').on(t.userId, t.clientId),
    check('transactions_amount_positive', sql`${t.amountSen} > 0`),
    check('transactions_kind', sql`${t.kind} in ('expense', 'paid_back')`),
    check('transactions_status', sql`${t.status} in ('confirmed', 'pending')`),
    check(
      'transactions_source',
      sql`${t.source} in ('web', 'popup_ios', 'popup_android', 'recurring')`,
    ),
  ],
)

export const transactionItems = sqliteTable(
  'transaction_items',
  {
    id: id(),
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    qty: integer('qty').notNull().default(1),
    amountSen: integer('amount_sen').notNull(),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [
    index('transaction_items_transaction').on(t.transactionId),
    check('transaction_items_qty_positive', sql`${t.qty} > 0`),
    check('transaction_items_amount_nonneg', sql`${t.amountSen} >= 0`),
  ],
)

export const incomes = sqliteTable(
  'incomes',
  {
    id: id(),
    userId: userId(),
    type: text('type', { enum: ['salary', 'other'] }).notNull(),
    amountSen: integer('amount_sen').notNull(),
    receivedOn: text('received_on').notNull(),
    note: text('note'),
    // pending = posted by a repeating rule, waiting for its amount to be checked.
    status: text('status', { enum: ['confirmed', 'pending'] })
      .notNull()
      .default('confirmed'),
    recurringRuleId: text('recurring_rule_id').references(
      () => recurringRules.id,
      { onDelete: 'set null' },
    ),
    // Set by repeating rules so an occurrence is never posted twice.
    clientId: text('client_id'),
    ...timestamps,
  },
  (t) => [
    index('incomes_user_received').on(t.userId, t.receivedOn),
    uniqueIndex('incomes_user_client').on(t.userId, t.clientId),
    check('incomes_amount_positive', sql`${t.amountSen} > 0`),
    check('incomes_type', sql`${t.type} in ('salary', 'other')`),
    check('incomes_status', sql`${t.status} in ('confirmed', 'pending')`),
    check(
      'incomes_received_on_format',
      sql`${t.receivedOn} glob '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'`,
    ),
  ],
)
