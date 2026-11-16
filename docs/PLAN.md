# Mana Duit? — v1 plan

## Context

Gabriel (iPhone) and XH (Samsung) want to know how much they spend each pay cycle, and how much of their salary is left, with as little logging effort as possible.

- About 90% of payments are DuitNow QR through **TNG eWallet / ShopeePay**. These apps leave no notification, email or API trail, so automatic capture isn't possible.
- The nudge comes instead **when you close TNG/ShopeePay**: a pop-up asks for amount → category → optional note.
- The remaining payments (card, bank app, cash) are added in a quick-add form on the web app. Subscriptions and bills log themselves as recurring entries.

**v1 principles:**

- No AI, no WhatsApp, no custom domain.
- Each person's data is private in the app. Gabriel, as the admin, can technically see the database, and XH knows this.
- English UI, follows the phone's light/dark mode.

## Decisions

| Topic                | Decision                                                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Capture              | Pop-up after closing TNG/ShopeePay (iPhone: Shortcuts; Samsung: MacroDroid) + web quick-add                                                                                                                    |
| Pop-up content       | Amount, category, optional note. Cancel = "Not a payment". "↩ Got paid back" option                                                                                                                            |
| Weak signal          | Pop-up entries are saved on the phone and resent later. A per-entry `client_id` prevents duplicates                                                                                                            |
| Categories           | 🍜 Food & Drinks, 🛒 Groceries, 🚗 Transport, ✈️ Travel, 🛍️ Shopping, 🧾 Bills, 🎬 Fun, 💊 Health, 💸 Transfers & Others (editable)                                                                            |
| Transfers to friends | Count as spending (Transfers & Others)                                                                                                                                                                         |
| Got paid back        | Subtracts from spending in its chosen category. Not income                                                                                                                                                     |
| Income               | Varies, so it's entered manually, possibly several entries per cycle (salary / other)                                                                                                                          |
| Pay cycle            | Starts on the date the **salary** entry is received (e.g. the 27th if the 25th fell on a weekend) and runs until the day before the next salary                                                                |
| Income reminder      | Dashboard banner from the 25th until this cycle's salary is entered. No phone notifications in v1                                                                                                              |
| Salary-spent bar     | Spent / salary with a pace marker (% of cycle elapsed). Green behind the marker, amber ahead, red over 100%. Empty until this cycle's salary is entered. Committed recurring amounts shown in a lighter colour |
| Recurring            | Fixed amounts auto-log on the due day. Variable ones show as committed at the usual amount and ask for confirmation on the due day (pre-filled)                                                                |
| Item lists           | Optional on any transaction, typed by hand in v1, can be added later                                                                                                                                           |
| Safety               | CSV export + automatic backups                                                                                                                                                                                 |

## Stack (same conventions as ~/issue-tracker)

- **App:** TanStack Start + React 19, Tailwind 4 + shadcn/radix, TanStack Query/Form/Table, zod, `#/*` imports, eslint/prettier.
- **Hosting:** Cloudflare Workers (free `*.workers.dev` address), **D1 + Drizzle** (drizzle-kit migrations), **Cron Triggers** (recurring entries, backups), **R2** (backup files only).
- **Auth:** better-auth with email + password. Sign-up is disabled, and the 2 accounts are created by a seed script. Long sessions, so the home-screen app stays logged in.
- **PWA:** manifest, icons, `theme-color` for light and dark, `start_url` → dashboard. A shortcut entry opens quick-add directly.

## Data model (amounts as integer sen, dates in Asia/Kuala_Lumpur)

- **`user_profile`**: user_id, payday_day (default 25), ingest_token_hash, token_created_at.
- **`categories`**: id, user_id, name, emoji, sort, archived. The 9 defaults are seeded per user.
- **`transactions`**:
  - id, user_id, `kind` (expense | paid_back), amount_sen, category_id, note, occurred_at.
  - `status` (confirmed | pending): pending = a variable recurring entry waiting for confirmation.
  - `source` (popup_ios | popup_android | web | recurring), recurring_rule_id, `client_id`, created_at.
  - Unique (user_id, client_id).
- **`transaction_items`**: id, transaction_id, name, qty, amount_sen.
- **`incomes`**: id, user_id, `type` (salary | other), amount_sen, received_on, note.
- **`recurring_rules`**: id, user_id, name, category_id, amount_sen, `variable` bool, day_of_month, active, last_posted_on.

**Cycle logic** (one pure function, heavily tested):

- Cycle _n_ = [salary _n_ `received_on`, salary _n+1_ `received_on` − 1 day]. The current cycle starts at the latest salary.
- Spending dated before a new salary stays in the previous cycle.
- Before any salary exists, show spending since the first transaction, with an empty bar.
- Cycle length for the pace marker: until the next expected payday (payday_day of next month).

**Bar maths:**

- spent = confirmed expenses − paid_back in the cycle.
- committed = active recurring rules due later in this cycle + pending variable entries.
- income = all incomes in the cycle. The bar shows only when a salary exists in the cycle.

## Build steps (v1)

1. **Scaffold.**
   - New repo `mana-duit` copying issue-tracker's config: TanStack Start, Tailwind, shadcn, eslint/prettier, tsr.
   - Add the Cloudflare Workers adapter, `wrangler.toml` (D1, R2, cron), and Drizzle with the D1 driver.
   - Local dev with `wrangler dev`.
2. **Auth + shell.**
   - better-auth (email/password, sign-up off), seed script for the 2 users.
   - App layout with bottom tabs on phone and sidebar on desktop: Dashboard · Transactions · Add · Recurring · Settings.
   - Light/dark via `prefers-color-scheme`. PWA manifest + icons.
3. **Schema + seed.** Drizzle schema above, migrations, and default categories per user. A `requireUser()` helper that every server function uses, so every query is scoped by user_id.
4. **Quick-add + Transactions.**
   - Add form: amount keypad first, category buttons, optional note, date (defaults to now), an expense/paid-back switch, and an optional "+ Add items" list.
   - Transactions page: grouped by day, category filter, search notes, tap to edit/delete, edit items.
5. **Income + cycle + Dashboard.**
   - Add-income form (salary/other, amount pre-filled with the last salary, received date).
   - Cycle function. Dashboard contents:
     - Salary-spent bar (pace marker, colours, committed segment).
     - Spent / income / saved.
     - Category breakdown.
     - Recent transactions.
     - Pending confirmations.
     - Income banner (shown from the 25th when there's no salary in the last ~20 days).
     - Cycle picker for past cycles.
6. **Recurring.**
   - CRUD page.
   - A daily cron (00:05 MYT) posts fixed rules due today as confirmed and variable rules as pending, once per rule per due date, guarded by `last_posted_on`.
   - Dashboard "Confirm electric bill: RM__" card.
   - Committed amounts feed into the bar.
7. **Pop-up API.**
   - Per-user ingest token: generate/rotate in Settings, only the hash is stored.
   - `POST /api/quick` with `{client_id, kind, amount, category, note?, occurred_at, source}`. Bearer token auth. Idempotent on client_id. `occurred_at` comes from the phone, so a late resend keeps the real payment time.
   - `GET /api/quick/categories`.
8. **iPhone Shortcut "Mana Duit".**
   - Steps:
     - First, resend any queued entries from `iCloud Drive/Shortcuts/ManaDuit/queue.txt`.
     - Ask for amount; Cancel = not a payment.
     - Choose a category. The list is fetched and cached in a file, falling back to the cache when offline, and ends with "↩ Got paid back…", which asks for the category next.
     - Optional note (blank → Done).
     - POST to the API.
     - On failure, append to the queue and show "Saved, will send later".
   - Shared as an iCloud link whose install question asks for the token.
   - Settings has a guide with screenshots: Automation → App → TNG eWallet + Shopee → Is Closed → Run Immediately → Mana Duit.
9. **Samsung MacroDroid macro.**
   - Trigger: application closed (TNG eWallet, Shopee; ShopeePay lives inside the Shopee app, so the pop-up also shows after Shopee shopping, which is fine). Confirm package names on her phone.
   - Same steps as the iPhone pop-up. Categories are built into the macro, and Settings warns "re-import" when categories change.
   - On failure, store the entry in a queue variable and resend on "connectivity restored".
   - Settings generates a `.macro` file with her token already embedded (built from a reference macro exported once and turned into a template).
   - Setup checklist: import, battery Unrestricted, add to Never sleeping apps, test.
10. **Safety.**
    - CSV export in Settings (transactions with items flattened, incomes; all time or by cycle).
    - Backups: D1 Time Travel (built in) + a weekly cron dumping all tables as JSON to R2, keeping the last 12.
11. **Deploy + onboard.** Deploy to Workers, set up both phones (home-screen app, pop-up, test run), then a 2-week trial before starting v2.

## Later versions (rough order, decided after the trial)

- **v2:** receipt photo → items read automatically (Claude API); TNG/ShopeePay history screenshot import with dedupe; payday phone notifications.
- **v3:** category budgets + alerts; WhatsApp bot (logging, receipts, summaries).
- **v4:** shared pot (weekly top-up account, both can see it, transfers in from personal ledgers).
- **Experiments:** Android screen-reading to pre-fill the amount on XH's phone; notification parsing for any bank app that does notify.

## Verification

- **Unit tests (Vitest):**
  - Cycle function: salary on the 27th; spending on the 25th/26th stays in the old cycle; multiple incomes; paid_back subtracts from its category; no salary → empty bar; pace marker maths.
  - Recurring cron: runs twice in a day → posted once; variable → pending; committed totals.
- **API tests:** missing or wrong token → 401; the same client_id twice → one transaction; user A's token can't touch user B's data; every server function rejects other users' rows.
- **Manual, on both phones:**
  - Close TNG → pop-up → RM1, Food → shows on the dashboard.
  - Cancel → nothing logged.
  - Airplane mode → entry queued → back online, next pop-up → sent once, with the original time.
  - Paid back reduces the category.
- **Cycle check:** add a salary dated the 27th → the bar appears, and the 25th/26th spending stays in the previous cycle.
- **Safety:** the CSV opens correctly in Numbers/Excel; a backup file appears in R2 after a manually triggered cron.
