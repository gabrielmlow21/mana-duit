-- Cycle redesign and repeating entries (27 Nov 2026).
-- Written by hand (drizzle-kit only made the snapshot) so it runs on D1:
-- D1 can't turn foreign keys off, so they're deferred to the end instead.
PRAGMA defer_foreign_keys = on;
--> statement-breakpoint

-- user_profile: payday_day becomes cycle_start_day (1 = calendar months, the
-- new default for everyone) plus an optional amount for each cycle.
CREATE TABLE `__new_user_profile` (
	`user_id` text PRIMARY KEY NOT NULL,
	`cycle_start_day` integer DEFAULT 1 NOT NULL,
	`cycle_amount_sen` integer,
	`ingest_token_hash` text,
	`ingest_token_created_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cycle_start_day_range" CHECK("__new_user_profile"."cycle_start_day" between 1 and 31),
	CONSTRAINT "cycle_amount_positive" CHECK("__new_user_profile"."cycle_amount_sen" is null or "__new_user_profile"."cycle_amount_sen" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_user_profile` (`user_id`, `ingest_token_hash`, `ingest_token_created_at`, `created_at`, `updated_at`)
SELECT `user_id`, `ingest_token_hash`, `ingest_token_created_at`, `created_at`, `updated_at` FROM `user_profile`;
--> statement-breakpoint
DROP TABLE `user_profile`;
--> statement-breakpoint
ALTER TABLE `__new_user_profile` RENAME TO `user_profile`;
--> statement-breakpoint

-- recurring_rules: replaced. The old table was never written to (repeating
-- entries start with this migration), so nothing is copied.
DROP TABLE `recurring_rules`;
--> statement-breakpoint
CREATE TABLE `recurring_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`amount_sen` integer NOT NULL,
	`category_id` text,
	`note` text,
	`start_on` text NOT NULL,
	`every` integer DEFAULT 1 NOT NULL,
	`unit` text NOT NULL,
	`next_due_on` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "recurring_amount_positive" CHECK("recurring_rules"."amount_sen" > 0),
	CONSTRAINT "recurring_kind" CHECK("recurring_rules"."kind" in ('expense', 'paid_back', 'salary', 'other')),
	CONSTRAINT "recurring_unit" CHECK("recurring_rules"."unit" in ('day', 'week', 'month', 'year')),
	CONSTRAINT "recurring_every_range" CHECK("recurring_rules"."every" between 1 and 366),
	CONSTRAINT "recurring_category_matches_kind" CHECK(("recurring_rules"."kind" in ('salary', 'other')) = ("recurring_rules"."category_id" is null)),
	CONSTRAINT "recurring_dates_format" CHECK("recurring_rules"."start_on" glob '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' and "recurring_rules"."next_due_on" glob '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]')
);
--> statement-breakpoint
CREATE INDEX `recurring_rules_user` ON `recurring_rules` (`user_id`);
--> statement-breakpoint
CREATE INDEX `recurring_rules_due` ON `recurring_rules` (`next_due_on`);
--> statement-breakpoint

-- incomes: a status (repeating salary posts as "To confirm"), the rule it
-- came from, and a client id so a rule can't post the same day twice.
CREATE TABLE `__new_incomes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`amount_sen` integer NOT NULL,
	`received_on` text NOT NULL,
	`note` text,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`recurring_rule_id` text,
	`client_id` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recurring_rule_id`) REFERENCES `recurring_rules`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "incomes_amount_positive" CHECK("__new_incomes"."amount_sen" > 0),
	CONSTRAINT "incomes_type" CHECK("__new_incomes"."type" in ('salary', 'other')),
	CONSTRAINT "incomes_status" CHECK("__new_incomes"."status" in ('confirmed', 'pending')),
	CONSTRAINT "incomes_received_on_format" CHECK("__new_incomes"."received_on" glob '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]')
);
--> statement-breakpoint
INSERT INTO `__new_incomes` (`id`, `user_id`, `type`, `amount_sen`, `received_on`, `note`, `created_at`, `updated_at`)
SELECT `id`, `user_id`, `type`, `amount_sen`, `received_on`, `note`, `created_at`, `updated_at` FROM `incomes`;
--> statement-breakpoint
DROP TABLE `incomes`;
--> statement-breakpoint
ALTER TABLE `__new_incomes` RENAME TO `incomes`;
--> statement-breakpoint
CREATE INDEX `incomes_user_received` ON `incomes` (`user_id`,`received_on`);
--> statement-breakpoint
CREATE UNIQUE INDEX `incomes_user_client` ON `incomes` (`user_id`,`client_id`);
--> statement-breakpoint
PRAGMA defer_foreign_keys = off;
