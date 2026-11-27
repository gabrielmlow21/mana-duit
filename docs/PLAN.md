# Mana Duit? — plan

## Context

Gabriel (iPhone) and XH (Samsung) want to know how much they spend each pay cycle, and how much of their salary is left, with as little logging effort as possible.

About 90% of payments are DuitNow QR through **TNG eWallet / ShopeePay**. These apps leave no notification, email or API trail, so nothing can capture them from the outside.

**Direction:**

- **v1 is a manual dashboard.** Everything is entered by hand in the web app. Adding a payment has to be as fast as possible: the home-screen icon opens straight on Add. Subscriptions and bills log themselves as recurring entries.
- **The website is the only product for now** (decided 26 Nov 2026). One site with two views, mobile and desktop. Our own mobile app is on hold.
- **v2 starts automatic input**, without an app of our own:
  - **iPhone:** a pop-up through Apple's built-in Shortcuts.
  - Receipt reading with Claude.
  - On hold: our own Android app (pop-up when TNG/ShopeePay closes, then reading the "payment successful" screen). See Later.
- **No third-party apps** on the phones (for example, no MacroDroid). Only what ships with the phone, plus apps we build ourselves.

**v1 principles:**

- Web app only (responsive: phone layout and desktop layout from one codebase). It can be added to the home screen on both phones.
- No AI, no WhatsApp, no custom domain.
- Each person's data is private in the app. Gabriel, as the admin, can technically see the database, and XH knows this.
- English UI, follows the phone's light/dark mode.

## Decisions

| Topic                | Decision                                                                                                                                                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Capture (v1)         | Manual, in the web app's Add page. The home-screen icon opens on Add                                                                                                                                                                                                                                           |
| Capture (v2)         | iPhone: Shortcuts automation pop-up. Receipt reading. Our own Android app is on hold (26 Nov 2026). No third-party apps                                                                                                                                                                                        |
| Categories           | 🍜 Food & Drinks, 🛒 Groceries, 🚗 Transport, ✈️ Travel, 🛍️ Shopping, 🧾 Bills, 🎬 Fun, 💊 Health, 💸 Transfers & Others (editable)                                                                                                                                                                            |
| Transfers to friends | Count as spending (Transfers & Others)                                                                                                                                                                                                                                                                         |
| Refund or split      | Logged on Add as Money in → "Refund or split" (was "Got paid back"). Subtracts from spending in its chosen category. Not income                                                                                                                                                                                |
| Income               | Logged on Add as Money in → Salary or Other income (no separate Add income page, decided 26 Nov 2026). Can repeat monthly; the repeat appears as "To confirm" so the amount is checked. Several entries per cycle are fine                                                                                     |
| Cycle                | **Redesign, 27 Nov 2026:** a calendar month (1st to last day) by default, so it works without a fixed salary. Settings can instead start it on a set day each month (e.g. the 25th to the 24th). v1 as built starts a cycle on the date the salary arrives                                                     |
| Income reminder      | v1 as built: dashboard banner from payday until the salary is entered. Redesign: a repeating salary shows as "To confirm" on its day instead, so there is no separate payday setting                                                                                                                           |
| Spent bar            | Spent / the cycle amount, with a pace marker (% of the cycle elapsed). Green behind the marker, amber ahead, red over 100%. **Redesign:** the cycle amount is an optional figure set in Settings; if empty, the bar uses the income added in that cycle. Committed recurring amounts shown in a lighter colour |
| Recurring            | Set with Repeat on Add (every week / month / year, or every N days/weeks/months/years). Every occurrence, salary included, is posted as "To confirm" on its day at the usual amount; saving it confirms it. Built 27 Nov 2026                                                                                  |
| Item lists           | Dropped (26 Nov 2026): too detailed. Gone from the UI and the code (27 Nov); the `transaction_items` table and its old rows stay until a later clean-up                                                                                                                                                        |
| Safety               | CSV export + automatic backups                                                                                                                                                                                                                                                                                 |
| Backend shape        | Logic lives in shared server modules. v1's server functions call them, and v2's public API routes will call the same code                                                                                                                                                                                      |

## Stack

- **App:** TanStack Start + React 19, TanStack Router + Query, Tailwind 4, Base UI (unstyled parts styled with our tokens), React Hook Form + zod, Redux Toolkit (client-only UI state), Vitest, Storybook, `#/*` imports, eslint/prettier. Changed from shadcn/radix and TanStack Form on 27 Nov 2026.
- **Hosting:** Cloudflare Workers (free `*.workers.dev` address), **D1 + Drizzle** (drizzle-kit migrations), **Cron Triggers** (recurring entries, backups), **R2** (backup files only).
- **Auth:** better-auth with email + password. Accounts are created on a sign-up page that needs an invite code (a Worker secret), so strangers can't join. Removing the secret closes sign-up. Long sessions, so the home-screen app stays logged in.
- **PWA:** manifest, icons, `theme-color` for light and dark, `start_url` → Add. A shortcut entry opens the dashboard.

## Data model (amounts as integer sen, dates in Asia/Kuala_Lumpur)

- **`user_profile`**: user_id, `cycle_start_day` (1 = calendar months, the default; else the day each cycle starts), `cycle_amount_sen` (optional; empty = the cycle's income), ingest_token_hash, token_created_at (the token is for v2).
- **`categories`**: id, user_id, name, emoji, sort, archived. The 9 defaults are seeded per user.
- **`transactions`**:
  - id, user_id, `kind` (expense | paid_back), amount_sen, category_id, note, occurred_at.
  - `status` (confirmed | pending): pending = posted by a repeating rule, waiting to be checked.
  - `source` (web | recurring in v1; popup_ios | popup_android from v2), recurring_rule_id, `client_id`, created_at.
  - Unique (user_id, client_id).
- **`transaction_items`**: id, transaction_id, name, qty, amount_sen. No longer used (items were dropped).
- **`incomes`**: id, user_id, `type` (salary | other), amount_sen, received_on, note, `status` (confirmed | pending), recurring_rule_id, `client_id` (unique per user).
- **`recurring_rules`**: id, user_id, `kind` (expense | paid_back | salary | other), amount_sen, category_id (spending kinds only), note, `start_on`, `every` + `unit` (day | week | month | year), `next_due_on`. Occurrences count from `start_on`, so the 31st stays the 31st (or the month's last day).

**Cycle logic** (`src/lib/cycle.ts`, pure and tested). Built 27 Nov 2026; the first version started a cycle on the day the salary arrived.

- With `cycle_start_day` 1, a cycle is a calendar month. Otherwise it runs from that day to the day before it next month (25th → 24th); months without the day start on their last day.
- The dashboard lists every cycle from the one holding the first entry up to today's.
- Pace marker: days gone (counting today) / days in the cycle. "day 26 of 30 · 4 days left".

**Bar maths:**

- spent = confirmed expenses − refunds in the cycle.
- committed ("to confirm") = pending entries in the cycle + repeating spending still due later in this cycle.
- amount = `cycle_amount_sen` if set, else the confirmed income in the cycle. The bar shows when the amount is above zero.

## Build steps (v1)

1. **Scaffold.** ✅
2. **Auth + shell.** ✅
3. **Schema + seed.** ✅
4. **Add + Spending.** ✅
   - Add form: amount keypad first, category buttons, optional note, date (defaults to now), an expense/paid-back switch, and an optional "+ Add items" list.
   - Spending page: grouped by day, category filter, search notes, tap to edit/delete, edit items.
5. **Income + cycle + Dashboard.** ✅
   - Add-income form (salary/other, amount pre-filled with the last salary, received date), plus edit/delete.
   - Usual payday in Settings (default 25th).
   - Cycle function. Dashboard contents:
     - Salary-spent bar (pace marker, colours, committed segment).
     - Spent / income / saved.
     - Category breakdown.
     - Recent transactions.
     - Income banner (shown from payday until a salary arrives; a salary up to a week early counts).
     - Cycle picker for past cycles.
   - Pending confirmations moved to step 7, where recurring entries create them.
6. **Deploy + onboard.** Deploy to Workers right after steps 4–5, create both accounts, add to the home screen on both phones, and start using it while the rest is built.
7. **Redesign + Recurring.** ✅ (27 Nov 2026, built from the approved desktop screens)
   - New stack: Base UI, React Hook Form, Redux Toolkit (UI state), Storybook.
   - Add: Spent / Received tabs, typed amount, From (Salary, Other income, Refund), Note, When + Repeat. The Add income page is gone.
   - Cycle redesign (calendar month or a set day, optional amount) in Settings and on the dashboard.
   - Spending: month chart, flat list for one month, day picking.
   - Recurring page and rule editor; a daily cron (00:05 MYT) and dashboard load post due occurrences as "To confirm", once each (client id `rule:<id>:<date>`).
   - Committed amounts feed into the bar.
   - Still to do: the mobile view's own design.
8. **Safety.**
   - CSV export in Settings (transactions with items flattened, incomes; all time or by cycle).
   - Backups: D1 Time Travel (built in) + a weekly cron dumping all tables as JSON to R2, keeping the last 12.

After step 8: a 2-week trial on both phones before starting v2.

## v2 — automatic input (rough order, decided after the trial)

1. **Public API.**
   - Per-user token: generate/rotate in Settings, only the hash is stored.
   - `POST /api/transactions` with `{client_id, kind, amount, category, note?, occurred_at, source}`. Bearer token auth. Idempotent on client_id, so a phone can resend safely. `occurred_at` comes from the phone, so a late resend keeps the real payment time.
   - `GET /api/categories`.
   - Thin routes over the same server modules the web app uses.
2. **iPhone Shortcut "Mana Duit".**
   - Apple Shortcuts automation: App → TNG eWallet + Shopee → Is Closed → Run Immediately.
   - Steps: resend any queued entries, ask for amount, choose a category (cached list), optional note, POST to the API, and queue on failure.
   - Shared as an iCloud link whose install question asks for the token.
3. **Receipt reading** (Claude API): photo → total (and merchant as the note) pre-filled.
4. Also on the list: TNG/ShopeePay history screenshot import with dedupe; payday phone notifications.

## Later

- **v3:** category budgets + alerts; WhatsApp bot (logging, receipts, summaries).
- **v4:** shared pot (weekly top-up account, both can see it, transfers in from personal ledgers).
- **Write-up:** a Medium post about building the app, drafted from [JOURNEY.md](JOURNEY.md).
- **On hold (26 Nov 2026): our own Android app.** The website (mobile + desktop views) is the only product for now. If it comes back:
  - First a feasibility test: a throwaway app on XH's phone that shows what an accessibility service can read from the TNG and ShopeePay "payment successful" screens.
  - Then the app (Kotlin, installed from an APK file): notices TNG/ShopeePay closing and shows a pop-up (amount → category → optional note; Cancel = not a payment; "↩ Got paid back"), pre-fills the amount if the test worked, and queues entries offline with the same `client_id`.
  - Check Google's sideloading/developer-verification rules for Malaysia before starting.
- **Maybe:** a native iPhone app (React Native/Expo) for lock-screen or widget quick-add. A free Apple ID means reinstalling every 7 days; some features need the paid account.

## Verification (v1)

- **Unit tests (Vitest):**
  - Cycle function: salary on the 27th; spending on the 25th/26th stays in the old cycle; multiple incomes; paid_back subtracts from its category; no salary → empty bar; pace marker maths.
  - Repeat dates (`recurrence.ts`): month-end anchors, custom units, upcoming totals.
  - Recurring posting runs twice → posted once (guarded by a unique client id; not yet covered by an automated test).
- **Privacy:** every server function rejects other users' rows.
- **Manual, on both phones:**
  - Tap the icon → Add opens → RM1, Food → shows on the dashboard.
  - Paid back reduces the category.
- **Cycle check:** switch Settings to "starts on the 25th" → the dashboard shows 25 Nov – 24 Dec and the 24th's spending sits in the previous cycle.
- **Safety:** the CSV opens correctly in Numbers/Excel; a backup file appears in R2 after a manually triggered cron.
