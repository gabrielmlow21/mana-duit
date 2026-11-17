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
// dates (income received, recurring posts) are 'YYYY-MM-DD' in Malaysia time.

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
    paydayDay: integer('payday_day').notNull().default(25),
    // Hash of the token for the v2 API (phone pop-ups and Android app).
    ingestTokenHash: text('ingest_token_hash'),
    ingestTokenCreatedAt: integer('ingest_token_created_at', {
      mode: 'timestamp_ms',
    }),
    ...timestamps,
  },
  (t) => [check('payday_day_range', sql`${t.paydayDay} between 1 and 31`)],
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

export const recurringRules = sqliteTable(
  'recurring_rules',
  {
    id: id(),
    userId: userId(),
    name: text('name').notNull(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    amountSen: integer('amount_sen').notNull(),
    // Variable bills (phone, electric) are posted as pending and confirmed.
    variable: integer('variable', { mode: 'boolean' }).notNull().default(false),
    // 1–31; months that are shorter post on their last day.
    dayOfMonth: integer('day_of_month').notNull(),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    lastPostedOn: text('last_posted_on'),
    ...timestamps,
  },
  (t) => [
    index('recurring_rules_user').on(t.userId),
    check('recurring_amount_positive', sql`${t.amountSen} > 0`),
    check('recurring_day_range', sql`${t.dayOfMonth} between 1 and 31`),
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
    // A salary entry starts a new pay cycle; other income just adds to it.
    type: text('type', { enum: ['salary', 'other'] }).notNull(),
    amountSen: integer('amount_sen').notNull(),
    receivedOn: text('received_on').notNull(),
    note: text('note'),
    ...timestamps,
  },
  (t) => [
    index('incomes_user_received').on(t.userId, t.receivedOn),
    check('incomes_amount_positive', sql`${t.amountSen} > 0`),
    check('incomes_type', sql`${t.type} in ('salary', 'other')`),
    check(
      'incomes_received_on_format',
      sql`${t.receivedOn} glob '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'`,
    ),
  ],
)
