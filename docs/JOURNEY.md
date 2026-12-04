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

## A design system, after the fact (26 Nov)

- We never designed the look up front: it's shadcn's zinc defaults plus four colours of our own for the salary bar. Writing it down as a design system afterwards made that visible.
- Surprise: the app's "brand" green and gold coin only exist in the icon and the splash screen. Inside, everything is grey with one black (or white, in dark mode) button per screen, and colour only means something about money.
- Checking contrast found real gaps in light mode: the green "+RM" amounts and the amber warning are too faint as small text. They stay as they are for now, but the bar always says its state in words too.

## Reviewing the screens, and dropping the app (26 Nov)

- Drew every screen on a canvas (phone light, phone dark, desktop) before changing any UI code, so we could comment on the designs first.
- The on-screen number keypad on Add went. It was built so the phone keyboard never covers the categories, but it took about 200px and felt odd on a desktop. Now it's a normal amount field with the phone's own decimal keyboard, on both views.
- Asked "what's the point of Spent and Paid back?" Paid back is money returning for something already paid (a split bill, a refund) and lowers that category. Ang pow or a side job is income, not paid back.
- Pivot: no mobile app of our own for now. The product is one website with a mobile view and a desktop view. The Android pop-up app moved to "on hold".
- "Paid back" was too specific. Add became Money out / Money in, and Money in covers salary, other income and refunds, so the separate Add income page went away. That immediately raised the next need: a Repeat option on Add, since salary and bills come every month.
- Rethinking the pay cycle: tying the cycle to the salary only works for people paid on a fixed day. The redesign makes it a calendar month by default, with an optional start day and an optional amount to measure against, so it suits irregular income too.
- Following from that, the mobile view stopped pretending to be a phone app: the bottom tab bar became a normal website header with a collapsible menu.

## Building the redesign, and a new stack (27 Nov)

- Design source moved for good: Figma's free plan capped tool calls, so the screens and the design system live as Claude artifacts. Code was built from those, after the desktop screens were approved.
- Swapped the UI stack mid-project: Base UI instead of shadcn/Radix, React Hook Form, Redux Toolkit and Storybook. Before starting, the assistant asked four questions: migrate everything or only new code, what Redux is for when TanStack Query already caches server data, what to do about the not-yet-designed mobile view, and whether to include the data changes. Answers: everything; UI state only; desktop now; yes.
- Redux ended up small on purpose: the phone menu, the half-typed Add form (it survives leaving the page), the "Saved" notice and the picked day on the chart. Anything a page needs to load stays in the URL, so links and the back button keep working.
- The cycle stopped depending on the salary: calendar months by default, or a set start day, plus an optional amount to measure against. Most of the old cycle code was deleted rather than changed.
- Repeating entries arrived with it: tick Repeat on Add, and each occurrence shows up as "To confirm" on its day. Testing a bill dated a month back showed this month's copy appearing straight away.
- Surprises: TanStack Start picked up the custom server file for the cron, but Cloudflare's config still pointed at the default one, so the first build had no cron at all. And Cloudflare's database can't switch off foreign keys during a migration, so the migration was written by hand.

## Open source, and deploying on push (30 Nov)

- The code went on GitHub as a public repo. Before that felt safe, we checked what "public" exposes: no secrets were ever committed (they live in Cloudflare), and the data isn't in the code at all, it's in the database, still split by account. What did end up public: the commit author email, an old draft plan and these docs.
- A GitHub Action now checks and deploys every push to `main`. It took three tries: first the checks failed because two generated files never reach a fresh checkout; then the keys went in as GitHub "variables" instead of "secrets"; then Cloudflare refused the database step because the Workers token template doesn't include the database. Each failure stopped before anything live changed, which is the point of checks running first.

## Sharing, designed (30 Nov)

- Next feature: sharing budgets. It began as "share your budget with others" and two rounds of questions turned it into two things: letting people view your own budget, and joint budgets that several people log into, with an owner who picks who can edit and who can only look.
- One answer contradicted another ("view only", but also a joint budget everyone uses), and asking about it settled the roles.
- The Recurring page went to make room. A repeat is now changed or stopped from any of its entries, so there's one less screen to look after.

## Back to Figma (4 Dec)

- The designs moved back to Figma. A week earlier Figma's free plan had stopped the build at 20 assistant calls a month; on the paid Professional plan the limit is 200 a day, enough to rebuild the whole thing in one sitting (about 25 calls).
- It was rebuilt from scratch rather than resumed: the old file was from before the redesign, and the paid plan allows one colour collection with Light and Dark modes, so dark mode is a switch on a frame instead of a second copy of every colour.
- Gotcha: the plugin API wouldn't resize a layer inside a component instance, so bars whose length is data (category shares, the month chart) had to be detached.

- First real feedback after using it: "I need a visual to see which categories were spent most." The list already had bars, but each bar was measured against the biggest category, so it never showed what share of the money each one took. We chose a donut, kept every category as its own slice, and made the list under it the legend (same colours, plus a %), so there's no separate key to match up.
- Then a detour: "show the entries under the picked category" got designed as a row that opens on the dashboard, until we asked whether it just repeats the Spending page. It did. The dashboard stays an overview, and a click goes to Spending. Lesson: before adding a feature, check whether another page already does that job.

## Working with an AI coding assistant

- Built with Claude Code, step by step from a written plan (docs/PLAN.md).
- Ground rules that worked: every commit's diff and message is shown for approval first; nothing is pushed or deployed without a yes; secrets and passwords are typed by us, never by the assistant.
- It tested its own work in a browser at phone size and in dark and light mode, and made a throwaway second user to prove one person can't see the other's data.
- The biggest value wasn't the code: it was talking through trade-offs (manual vs automatic, PWA vs native, script vs invite code) before building.

## Ideas for the article

- Hook: "Our payment apps leave no trail, so we built our own."
- The over-engineered first plan vs the manual v1, and why shipping something small first was the right call.
- Free hosting on Cloudflare: what it took and the gotchas.
- Designing for one thumb on a phone: the keypad we built and then removed, the floating notice, the date label.
- What it's like building with an AI assistant: what it did well, where we stayed in control.
- Screenshots: Add page, Spending, dashboard bar in green/amber/red, sign-up page.
- Follow-up posts as v2 lands: the iPhone Shortcut, receipt reading. (The Android pop-up app is on hold.)
