# Journey log

Key points from building Mana Duit?, kept as raw material for a Medium post about the journey. Add new entries at the bottom as the app grows: what happened, what changed our minds, and what we learned.

## The problem (16 Nov 2026)

- XH asked a simple question: "How much do I actually spend in a month, and on what?"
- About 90% of our payments are DuitNow QR through TNG eWallet and ShopeePay. Those apps send no notification, no email and have no API, so nothing can read them from the outside. That one fact shaped almost every later decision.
- The goal: log spending with as little effort as possible, and see how much of each pay cycle's salary is gone.

## The first plan was too clever

- The first plan was a WhatsApp bot that understood "nasi lemak 8" and receipt photos using Claude, a phone automation app (MacroDroid) to pop up after paying with TNG, bank email parsing, Apple Pay Shortcuts and dedupe logic between all the sources.
- It looked great on paper but every piece needed setup on two different phones before we'd logged a single ringgit.

## The pivot: manual first, automatic later (17 Nov)

- **v1 became a manual web app.** Prove the habit first; automate once we know what we actually use.
- **v2 holds all the automatic input:** a public API, our own small Android app that pops up when TNG/ShopeePay closes (and later reads the "payment successful" screen), an iPhone Shortcut, and receipt reading with Claude.
- **No third-party apps on our phones.** MacroDroid was dropped. Only what ships with the phone, plus apps we build ourselves.
- We talked through Flutter / React Native vs a PWA + native Android app. Decision: web app now (responsive phone and desktop layouts from one codebase), Kotlin Android helper in v2, and maybe a native iPhone app much later.
- The backend was shaped for v2 from day one: all logic lives in shared server modules that take a user ID, so the future API reuses the same code instead of duplicating it.

## Stack choices and why

- TanStack Start (React 19) on **Cloudflare Workers' free plan**, with **D1** (SQLite) and Drizzle. Free, fast, no server to look after.
- better-auth for email + password sign-in. Its default password hashing (scrypt in JavaScript) can exceed the free plan's CPU limit, so passwords use PBKDF2 through the Worker's built-in Web Crypto instead.
- Sessions last 90 days so the home-screen app stays signed in.
- Money is stored as whole sen (RM8.50 = 850) so totals never drift. Malaysia is always UTC+8 with no daylight saving, so time-zone maths is plain arithmetic.

## Rules we decided

- A **pay cycle starts on the day the salary actually arrives** (the 27th if the 25th fell on a weekend) and ends the day before the next salary.
- **Getting paid back** by a friend subtracts from spending in that category; it isn't income.
- Transfers to friends count as spending.
- Each person's data is private in the app.

## Building the Add page (step 4)

- The amount keypad comes first; one tap on a category and Save is a complete entry.
- Small things that mattered on a phone:
  - The "Saved" message first pushed the keypad down 60px, which would cause mis-taps. It became a floating notice with Undo and Edit.
  - When editing, the old amount is highlighted so the first key replaces it instead of needing many backspaces.
  - A full-width date box squashed everything on a phone; it became a small "Yesterday, 8:30 pm" label that opens the phone's own date picker.
- Every entry gets an ID when the form opens, so a double tap or a retry on a bad connection can't save it twice.
- The Spending page groups by day, searches notes and item names, and filters by category chips.

## The dashboard (step 5)

- The salary-spent bar: green while spending is behind a "pace" marker (how far through the cycle we are), amber when it's ahead, red once it passes 100% of income.
- Payday reminders were trickier than expected: salary can come early or late. The final rule shows a banner from payday until a salary arrives, and a salary up to a week early still counts.
- Bugs found only by looking at it at phone size: totals cut off as "RM5,000.…", and "day 22 of 21" once payday had passed.

## Going live (step 6)

- The first `wrangler login` timed out because Allow wasn't clicked in time.
- A brand-new workers.dev address failed with TLS errors for a few minutes while Cloudflare issued its certificate.
- Surprise: adding the real database ID made local development open a brand-new empty database, because local data is stored under that ID.
- Accounts: the plan was a script on the laptop. We wanted to make our own accounts in the app instead, so we added a sign-up page that needs an invite code. The code lives only as a Cloudflare secret that Gabriel typed in himself. Deleting the secret closes sign-up again.
- Testing it showed a raw database error (including the typed email) on the public page. Now unexpected errors show a generic message and the details go to the server log.
- Added a "Confirm password" field after seeing the page on a phone.

## Working with an AI coding assistant

- Built with Claude Code, step by step from a written plan (docs/PLAN.md).
- Ground rules that worked: every commit's diff and message is shown for approval first; nothing is pushed or deployed without a yes; secrets and passwords are typed by us, never by the assistant.
- It tested its own work in a browser at phone size and in dark and light mode, and made a throwaway second user to prove one person can't see the other's data.
- The biggest value wasn't the code: it was talking through trade-offs (manual vs automatic, PWA vs native, script vs invite code) before building.

## Ideas for the article

- Hook: "Our payment apps leave no trail, so we built our own."
- The over-engineered first plan vs the manual v1, and why shipping something small first was the right call.
- Free hosting on Cloudflare: what it took and the gotchas.
- Designing for one thumb on a phone: the keypad, the floating notice, the date label.
- What it's like building with an AI assistant: what it did well, where we stayed in control.
- Screenshots: Add page, Spending, dashboard bar in green/amber/red, sign-up page.
- Follow-up posts as v2 lands: the Android pop-up app, the iPhone Shortcut, receipt reading.
