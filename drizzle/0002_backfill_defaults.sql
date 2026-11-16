-- Gives every account created before this migration a profile and the
-- default categories. Safe to re-run: skips accounts that already have them.
-- Keep the category list in sync with src/db/defaults.ts.
-- (json_each instead of UNION ALL: D1 limits terms in a compound SELECT.)
INSERT INTO `user_profile` (`user_id`)
SELECT `id` FROM `user`
WHERE `id` NOT IN (SELECT `user_id` FROM `user_profile`);
--> statement-breakpoint
INSERT INTO `categories` (`id`, `user_id`, `name`, `emoji`, `sort`)
SELECT
  lower(hex(randomblob(16))),
  u.`id`,
  json_extract(d.value, '$[1]'),
  json_extract(d.value, '$[0]'),
  d.key + 1
FROM `user` u
CROSS JOIN json_each('[
  ["🍜", "Food & Drinks"],
  ["🛒", "Groceries"],
  ["🚗", "Transport"],
  ["✈️", "Travel"],
  ["🛍️", "Shopping"],
  ["🧾", "Bills"],
  ["🎬", "Fun"],
  ["💊", "Health"],
  ["💸", "Transfers & Others"]
]') d
WHERE NOT EXISTS (SELECT 1 FROM `categories` c WHERE c.`user_id` = u.`id`);
