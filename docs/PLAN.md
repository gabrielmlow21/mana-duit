# Mana Duit? — plan

## Context

Gabriel (iPhone) and XH (Samsung) want to know how much they spend each pay cycle, and how much of their salary is left, with as little logging effort as possible.

About 90% of payments are DuitNow QR through **TNG eWallet / ShopeePay**. These apps leave no notification, email or API trail, so nothing can capture them from the outside.

**Direction:**

- **v1 is a manual dashboard.** Everything is entered by hand in the web app. Adding a payment has to be as fast as possible: the home-screen icon opens straight on the Add keypad. Subscriptions and bills log themselves as recurring entries.
- **v2 starts automatic input.**
  - **Android:** our own app, built by us and installed from a file. It shows a pop-up when TNG/ShopeePay closes, then reads the "payment successful" screen to fill the amount in.
  - **iPhone:** a pop-up through Apple's built-in Shortcuts.
  - Receipt reading with Claude.
- **No third-party apps** on the phones (for example, no MacroDroid). Only what ships with the phone, plus apps we build ourselves.

**v1 principles:**

- Web app only (responsive: phone layout and desktop layout from one codebase). It can be added to the home screen on both phones.
- No AI, no WhatsApp, no custom domain.
- Each person's data is private in the app. Gabriel, as the admin, can technically see the database, and XH knows this.
- English UI, follows the phone's light/dark mode.

## Decisions

| Topic                | Decision                                                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Capture (v1)         | Manual, in the web app's Add page. The home-screen icon opens on Add                                                                                                                                           |
| Capture (v2)         | Android: our own app (pop-up when TNG/ShopeePay closes, then screen reading). iPhone: Shortcuts automation pop-up. No third-party apps                                                                         |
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
| Backend shape        | Logic lives in shared server modules. v1's server functions call them, and v2's public API routes will call the same code                                                                                      |

## Stack (same conventions as ~/issue-tracker)

- **App:** TanStack Start + React 19, Tailwind 4 + shadcn/radix, TanStack Query/Form/Table, zod, `#/*` imports, eslint/prettier.
- **Hosting:** Cloudflare Workers (free `*.workers.dev` address), **D1 + Drizzle** (drizzle-kit migrations), **Cron Triggers** (recurring entries, backups), **R2** (backup files only).
- **Auth:** better-auth with email + password. Accounts are created on a sign-up page that needs an invite code (a Worker secret), so strangers can't join. Removing the secret closes sign-up. Long sessions, so the home-screen app stays logged in.
- **PWA:** manifest, icons, `theme-color` for light and dark, `start_url` → Add. A shortcut entry opens the dashboard.

## Data model (amounts as integer sen, dates in Asia/Kuala_Lumpur)

- **`user_profile`**: user_id, payday_day (default 25), ingest_token_hash, token_created_at (the token is for v2).
- **`categories`**: id, user_id, name, emoji, sort, archived. The 9 defaults are seeded per user.
- **`transactions`**:
  - id, user_id, `kind` (expense | paid_back), amount_sen, category_id, note, occurred_at.
  - `status` (confirmed | pending): pending = a variable recurring entry waiting for confirmation.
  - `source` (web | recurring in v1; popup_ios | popup_android from v2), recurring_rule_id, `client_id`, created_at.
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
7. **Recurring.**
   - CRUD page.
   - A daily cron (00:05 MYT) posts fixed rules due today as confirmed and variable rules as pending, once per rule per due date, guarded by `last_posted_on`.
   - Dashboard "Confirm electric bill: RM__" card.
   - Committed amounts feed into the bar.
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
2. **Android feasibility test.** A throwaway app on XH's phone that shows what an accessibility service can read from the TNG and ShopeePay "payment successful" screens. It decides whether auto-fill is possible.
3. **Android app** (Kotlin, installed from an APK file).
   - Accessibility service: notices TNG/ShopeePay closing and shows a pop-up (amount → category → optional note; Cancel = not a payment; "↩ Got paid back").
   - Then, if the test worked: reads the amount and merchant from the success screen and pre-fills the pop-up.
   - Queues entries offline and resends them with the same `client_id`.
   - Open decision: capture helper only (XH uses the web app for the dashboard), or the web app shown inside the Android app.
   - Check Google's sideloading/developer-verification rules for Malaysia before starting.
4. **iPhone Shortcut "Mana Duit".**
   - Apple Shortcuts automation: App → TNG eWallet + Shopee → Is Closed → Run Immediately.
   - Steps: resend any queued entries, ask for amount, choose a category (cached list), optional note, POST to the API, and queue on failure.
   - Shared as an iCloud link whose install question asks for the token.
5. **Receipt reading** (Claude API): photo → total and items pre-filled.
6. Also on the list: TNG/ShopeePay history screenshot import with dedupe; payday phone notifications.

## Later

- **v3:** category budgets + alerts; WhatsApp bot (logging, receipts, summaries).
- **v4:** shared pot (weekly top-up account, both can see it, transfers in from personal ledgers).
- **Write-up:** a Medium post about building the app, drafted from [JOURNEY.md](JOURNEY.md).
- **Maybe:** a native iPhone app (React Native/Expo) for lock-screen or widget quick-add. A free Apple ID means reinstalling every 7 days; some features need the paid account.

## Verification (v1)

- **Unit tests (Vitest):**
  - Cycle function: salary on the 27th; spending on the 25th/26th stays in the old cycle; multiple incomes; paid_back subtracts from its category; no salary → empty bar; pace marker maths.
  - Recurring cron: runs twice in a day → posted once; variable → pending; committed totals.
- **Privacy:** every server function rejects other users' rows.
- **Manual, on both phones:**
  - Tap the icon → Add opens → RM1, Food → shows on the dashboard.
  - Paid back reduces the category.
- **Cycle check:** add a salary dated the 27th → the bar appears, and the 25th/26th spending stays in the previous cycle.
- **Safety:** the CSV opens correctly in Numbers/Excel; a backup file appears in R2 after a manually triggered cron.
