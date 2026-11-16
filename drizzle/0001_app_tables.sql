CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`emoji` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_user_name` ON `categories` (`user_id`,`name`);--> statement-breakpoint
CREATE TABLE `incomes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`amount_sen` integer NOT NULL,
	`received_on` text NOT NULL,
	`note` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "incomes_amount_positive" CHECK("incomes"."amount_sen" > 0),
	CONSTRAINT "incomes_type" CHECK("incomes"."type" in ('salary', 'other')),
	CONSTRAINT "incomes_received_on_format" CHECK("incomes"."received_on" glob '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]')
);
--> statement-breakpoint
CREATE INDEX `incomes_user_received` ON `incomes` (`user_id`,`received_on`);--> statement-breakpoint
CREATE TABLE `recurring_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`category_id` text NOT NULL,
	`amount_sen` integer NOT NULL,
	`variable` integer DEFAULT false NOT NULL,
	`day_of_month` integer NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`last_posted_on` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "recurring_amount_positive" CHECK("recurring_rules"."amount_sen" > 0),
	CONSTRAINT "recurring_day_range" CHECK("recurring_rules"."day_of_month" between 1 and 31)
);
--> statement-breakpoint
CREATE INDEX `recurring_rules_user` ON `recurring_rules` (`user_id`);--> statement-breakpoint
CREATE TABLE `transaction_items` (
	`id` text PRIMARY KEY NOT NULL,
	`transaction_id` text NOT NULL,
	`name` text NOT NULL,
	`qty` integer DEFAULT 1 NOT NULL,
	`amount_sen` integer NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "transaction_items_qty_positive" CHECK("transaction_items"."qty" > 0),
	CONSTRAINT "transaction_items_amount_nonneg" CHECK("transaction_items"."amount_sen" >= 0)
);
--> statement-breakpoint
CREATE INDEX `transaction_items_transaction` ON `transaction_items` (`transaction_id`);--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text DEFAULT 'expense' NOT NULL,
	`amount_sen` integer NOT NULL,
	`category_id` text NOT NULL,
	`note` text,
	`occurred_at` integer NOT NULL,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`source` text NOT NULL,
	`recurring_rule_id` text,
	`client_id` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recurring_rule_id`) REFERENCES `recurring_rules`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "transactions_amount_positive" CHECK("transactions"."amount_sen" > 0),
	CONSTRAINT "transactions_kind" CHECK("transactions"."kind" in ('expense', 'paid_back')),
	CONSTRAINT "transactions_status" CHECK("transactions"."status" in ('confirmed', 'pending')),
	CONSTRAINT "transactions_source" CHECK("transactions"."source" in ('web', 'popup_ios', 'popup_android', 'recurring'))
);
--> statement-breakpoint
CREATE INDEX `transactions_user_occurred` ON `transactions` (`user_id`,`occurred_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `transactions_user_client` ON `transactions` (`user_id`,`client_id`);--> statement-breakpoint
CREATE TABLE `user_profile` (
	`user_id` text PRIMARY KEY NOT NULL,
	`payday_day` integer DEFAULT 25 NOT NULL,
	`ingest_token_hash` text,
	`ingest_token_created_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "payday_day_range" CHECK("user_profile"."payday_day" between 1 and 31)
);
