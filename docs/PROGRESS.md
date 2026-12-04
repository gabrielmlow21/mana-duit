# Progress and handoff

Where the build stands, so a new session can pick up without the old conversation. Update this at the end of each working session. The full plan is in [PLAN.md](PLAN.md); the story behind it is in [JOURNEY.md](JOURNEY.md).

_Last updated: 4 Dec 2026._

## Where we are

- **Design moved to Figma (4 Dec 2026):** https://www.figma.com/design/MuSbdaAvnaqVRRa3XR9ENE ("Mana Duit? — Design System & Screens (v2)", Gabriel's team, now on the Professional plan: 200 Figma MCP calls a day instead of Starter's 20 a month). Built fresh from `src/styles.css` and the screens canvas, not from the 26 Nov Figma file. Pages: Cover; Foundations (colour swatches in both modes, type, radius, spacing, shadows); Components (22 Lucide icons, the app icon, Button, Icon button, Badge, Chip, Cycle pill, Checkbox, Radio row, Text field, Select, Number input, Money input, Search, Entry tabs, Amount field, Category tile, Menu, Entry row, Category row, Section title, Spent card, Chart day, Side nav item, Budget switcher, Side nav); Screens · Desktop (13 screens, light, plus dark copies using the Dark mode); Screens · Proposed (the six Sharing screens and their notes). Variables: one Color collection with Light and Dark modes (OKLCH converted to sRGB, web code syntax `var(--…)`), Radius, Spacing. Text uses Inter in Figma; the app uses the system font. Known shortcuts: category-row share bars, the Spent card bars on the Sharing screens and the chart columns are detached instances (the plugin API can't resize layers inside an instance); field hints sit 20px under their input on the auth screens instead of 8px. Not reviewed by Gabriel yet.
- **Deploys (27 Nov 2026):** the redesign is committed, fast-forwarded into `main` and deployed; migration `0003` is applied to the live database (a backup was exported first). The code is on GitHub (public repo `gabrielmlow21/mana-duit`).
- **Auto-deploy works (30 Nov 2026):** `.github/workflows/deploy.yml` runs on every push to `main`: install, Worker types, build, lint, typecheck, format check, tests, then D1 migrations and deploy. The repository secrets `CLOUDFLARE_API_TOKEN` (a Cloudflare API token with Workers edit plus D1 edit) and `CLOUDFLARE_ACCOUNT_ID` are set. First good run: `dbc29bf`, deployed 30 Nov 02:53 UTC; checked live afterwards (sign-in loads, signed-out pages redirect to sign-in).
- **Signed-out handling (30 Nov 2026, not deployed yet):** any 401 from a query or save, or a missing session when the app comes back on screen, sends you to `/sign-in`. Leaving for sign-in (and Sign out) clears the cached server data and the UI state (Add draft, Saved notice), so the next person on a device sees nothing of the last. `leaveForSignIn` in `src/router.tsx`, on the router context. better-auth's cookie cache is off, so a removed session stops working at once. Checked locally: each case, by ending the session mid-page.
- **Redesign built (27 Nov 2026), on branch `feat/redesign`.** Built from the approved desktop screens on the canvas and the design system tokens. Gabriel asked for a new stack and chose (27 Nov): migrate everything; Redux holds UI state only; desktop screens now, mobile designed later; the whole canvas including the data changes.
  - Stack: Base UI replaces shadcn/Radix (`src/components/ui/`), React Hook Form replaces the hand-rolled form state (TanStack Form was installed but unused, now removed), Redux Toolkit for UI state (`src/store/`), Storybook 10 (`npm run storybook`, 21 stories, telemetry off).
  - Migration `0003_cycle_and_recurring` (hand-written for D1): `payday_day` → `cycle_start_day` (everyone moves to calendar months) + `cycle_amount_sen`; `recurring_rules` replaced (kind, every + unit, next_due_on; the old table was empty); `incomes` gets status, recurring_rule_id, client_id. Applied locally and to the live database.
  - Screens: dashboard (spent card with cycle picker, by category, recent including income), Add (Spent / Received, From, Repeat with custom), Edit entry for spending and income (`/transactions/$id`, `/income/$id`), Spending (month chart, day pick, flat list, month footer), Recurring + rule editor (`/recurring/$id`), Settings (cycle card), sign-in, sign-up. `/income` (Add income) is gone.
  - Repeats: the cron is in `src/server.ts` (wrangler `main` now points there; `triggers.crons` = 16:05 UTC). The dashboard also posts anything due when it loads.
  - Not in the designs, so decided while building (worth a look): saving a "To confirm" entry confirms it (with a hint on Edit entry); an entry posted by a rule shows "Repeats · edit on Recurring" instead of the Repeat tick; the rule editor's date is the next occurrence; income shows in Recent and opens Edit entry, but there's no list of past income anywhere else.
  - Checked in the browser (desktop light + dark, phone width): every screen, saving a repeating salary and bill, the bill's 26 Nov occurrence posting as "To confirm", confirming it, picking a chart day, switching the cycle to the 25th and back, past cycles.

- **v1 steps 1–5 are done** (scaffold, auth, data model, Add + Spending, Income + cycle + Dashboard).
- **Step 6 (deploy + onboard) is half done.**
  - Live at **https://mana-duit.mana-duit.workers.dev** (Cloudflare Workers, free plan).
  - Live D1 database `mana-duit` (APAC region) with all migrations applied.
  - Worker secrets set: `BETTER_AUTH_SECRET` (random, never printed) and `SIGNUP_CODE` (the invite code; Gabriel set it himself and knows it).
  - `BETTER_AUTH_URL` is a plain var in `wrangler.jsonc`.
  - Accounts are created on `/sign-up` with the invite code (name, email, password, confirm password, invite code). better-auth's own sign-up stays disabled.
  - Checked live: signed-out pages redirect to sign-in, a wrong password is refused, better-auth sign-up is refused, the manifest opens on `/add`, the sign-up page shows the confirm-password field.
  - **One account exists on the live site (30 Nov 2026).** XH hasn't signed up yet.

- **Design system (26 Nov 2026):** a Claude Design System artifact built from the code: https://claude.ai/artifact/49ytiwHpYMuAedy1zA9PS7 (private to Gabriel). It holds the `src/styles.css` tokens (light + dark), the type scale, spacing, radii, shadows and control sizes from the Tailwind classes, the app icon and the 13 Lucide icons, a brand-book README (voice, money/date formats, colour rules, contrast gaps), and 16 components as static HTML previews (not built from the React code). It's a snapshot: when `src/styles.css` or a component changes, update the artifact too.

- **Figma design file (26 Nov 2026), in progress:** https://www.figma.com/design/5D5aLVMpcM5FAIxnn0XkXp (Gabriel's Starter team). Done: variables (Color / Light, Color / Dark, Spacing, Radius, Size), 17 text styles, 3 shadow styles, 17 Lucide icons, the app icon, and ~30 components in four groups on the Components page. Not done: the Foundations page (cover + specimens), all screens, the dark copies. Stopped because the Figma Starter plan's MCP tool-call limit was reached. Rule from Gabriel: review and adjust the designs before any UI code changes.

- **Screens canvas (26 Nov 2026):** https://claude.ai/artifact/FS7KDN11CYYRj5pXnRaUL6 (private). All app screens as they are today, phone light + dark and a desktop dashboard, built with the design system. Chosen over Figma because Figma's free plan caps tool calls. Desktop pages for every screen were added. Next: Gabriel reviews and asks for changes; then the approved changes go into code.
  - Approved so far (design only, not in code yet): 8px space under the Category label; **no on-screen keypad** on Add, Add after saving and Edit entry, on mobile and desktop (a typed amount field with `inputmode="decimal"` instead); on the mobile view, **a website header with a collapsible menu** (logo, an Add button, a menu button) instead of the app-style bottom tab bar. On the dashboard, **Spent this cycle is the top card**; the cycle header (‹ dates ›) is gone and a "25 Oct – now ▾" cycle picker sits in the card instead; the payday banner sits under the card.
  - Add page (design only): a **Money out / Money in** toggle replaces Spent / Paid back. Money in asks "Where is it from?" (Salary, Other income, Refund or split); only Refund or split then asks which spending category it was for. A **save bar** pinned to the bottom (summary + Save, riding above the phone keyboard) replaces the Save button at the end of the form; Edit entry uses the same bar with Delete. A visible "Add" title gives space under the header. Money in **replaces the Add income page** (decided): salary and other income are logged from Add and still stored in `incomes`; "Paid back" is renamed "Refund or split" everywhere (rows say "refund"). Add and Edit entry get a **Repeat** option next to the date ("Doesn't repeat" / "Every month"); repeating entries, including salary, are listed on the Recurring page and appear as "To confirm" on their day.

- **Canvas is desktop-only (26 Nov 2026):** all phone screens were deleted from the screens canvas and each desktop page now holds its own content (no shared mobile source). The mobile view will be designed from scratch once desktop is approved; earlier mobile decisions (header with collapsible menu, no keypad) are recorded below and in the canvas version history.
- **Design order (26 Nov 2026):** Gabriel finalises the **desktop view first**; the mobile view is reworked after every desktop screen is approved. Add page decided (option C): **Spent / Received** tabs at the top; Received asks "From" (Salary, Other income, Refund), and Refund then asks which spending it was for; then **Note** (labelled), then **When**: the date (defaults to now, so late entries and salary dates can be set) with a **Repeat** tick on the same line; ticking it shows a frequency dropdown (every week / month / year, or **Custom…**: every N days/weeks/months/years; recurring rules need an interval and a unit, not monthly only). Every section has a label in the same style; Save sits at the end of the form with extra space above it (right-aligned on desktop). No pinned save bar and no summary preview. **No items** (the per-item list with qty and totals is dropped from Add and Edit entry, and rows no longer say "· 2 items"; the app and database still have items, so removing them is a code decision for later). Edit entry follows the same layout with Delete and Save changes at the end. This replaces the earlier Money out / Money in toggle and save-bar notes below.

- **Spending page (27 Nov 2026, design):** a month chart at the top with one soft-blue bar per day (taller = more spent; blue is a new chart colour, oklch(0.6 0.14 250)) and a dashed average line; no special mark for today; a picked day stays full blue while the rest fade; hover shows the day and amount; click a bar to list that day, with "Show all" to clear. ‹ › moves between months. The list below is one flat list with date and time on each row; no day headings or day totals. The list shows only the chart's month and ends with "That’s everything in November · N entries" and a "‹ See October" button (no "Show older"). Search is notes only (items were dropped).
- **Cycle and Settings (27 Nov 2026, design):** the cycle is a **calendar month** by default; Settings has a Cycle card with "Calendar month" or "Starts on a set day" (day picker), plus an optional **amount for each cycle** that the dashboard bar measures against (empty = use the income added in that cycle). No Payday setting. The dashboard picker reads "November" and the bar caption "day 26 of 30 · 4 days left". The salary screen no longer says a salary starts the cycle. Settings order: Cycle, Categories, CSV export, then the account card with Sign out. Code impact: `payday_day` → `cycle_start_day` + optional `cycle_amount_sen`; the cycle function and its tests change (see PLAN.md).
- **Direction change (26 Nov 2026):** no mobile app of our own for now. The product is the website, with a mobile view and a desktop view. The Android app moved to "On hold" in PLAN.md; v2 is now the public API, the iPhone Shortcut and receipt reading.
- **Auto-decimal amounts (4 Dec 2026, code):** amount fields (Add, Edit entry, Recurring, Settings' cycle amount) fill digits in from the right like TNG eWallet: typing 1234 shows 12.34, so there's no "." to find. The fields use `inputmode="numeric"` (digit keypad) instead of `decimal`; a pasted "8.5" still reads as RM8.50. Logic in `digitsToInput` (`src/lib/money.ts`), wired with `autoDecimal()` (`src/components/ui/auto-decimal.ts`). Pre-filled amounts now show two decimals ("30.00").

## Git

- Remote: `origin` is the public GitHub repo https://github.com/gabrielmlow21/mana-duit. Everything in it is public, docs included.
- `main` is at `0dafd64`, pushed, and that commit is what's live (deployed 27 Nov 2026).
- Old branches that are fully merged into `main` and can be deleted: `feat/auth-shell`, `feat/data-model`, `feat/add-spending`, `feat/dashboard`, `feat/invite-signup`, `feat/redesign`.
- `mana-duit-plan.md` (repo root) is an old draft of the plan, superseded by `docs/PLAN.md`. It was committed by accident in `0dafd64`, so it's public; delete it once Gabriel agrees (it stays in the history).
- Commits so far use Gabriel's personal email as the author address, which is public on GitHub. Switching to GitHub's noreply address is Gabriel's call.
- Rules from Gabriel: show the diff and exact commit message and wait for approval before every commit; pushing, tagging and deploying need approval too; no AI co-author lines.

## Next steps

1. ~~Turn on auto-deploy.~~ Done 30 Nov 2026.
2. XH signs up on their phone at `/sign-up` (Gabriel already has an account); then both add the app to the home screen (iPhone Safari: Share → Add to Home Screen; Samsung Chrome: ⋮ → Add to Home screen / Install app).
3. Confirm two users exist on the live database:
   `npx wrangler d1 execute mana-duit --remote --command "select count(*) from user"`
4. Close sign-up: `npx wrangler secret delete SIGNUP_CODE` (from the `mana-duit` folder).
5. Check on the real phones (never tested yet): the icon opens on Add, the native date picker opens from the hidden input on iOS, the app stays signed in, light/dark follows the phone.
6. Mark step 6 ✅ in PLAN.md.
7. Design the mobile view on the canvas, then build it.
8. Step 8: CSV export + backups. Then a 2-week trial on both phones before v2.

## Gotchas learned

- **A server function that throws a `Response` rethrows that same `Response` in the browser**, so `error.message` is `undefined`. Check `error instanceof Response && error.status === 401` (`isUnauthorized` in `src/lib/session-lost.ts`).
- **Generated files are missing in CI.** `src/routeTree.gen.ts` and `worker-configuration.d.ts` are gitignored, so a fresh checkout has no route types and no secret names in `Env`, and typecheck fails. The workflow builds first (that writes the route tree) and runs `wrangler types` against a temporary copy of `.dev.vars.example` (that's where it gets the secret names). A new secret needs a key in `.dev.vars.example` too.
- **Cloudflare's "Edit Cloudflare Workers" token template has no D1 access.** Migrations fail with error 7403 ("not authorized") until the token also gets Account → D1 → Edit.
- **GitHub repository variables aren't secrets.** The workflow reads `secrets.…`; values saved under Variables aren't seen, and variables aren't hidden in the (public) Actions logs.
- **A custom Worker entry needs `main` changed too.** TanStack Start picks up `src/server.ts`, but wrangler's `main` pointed at `@tanstack/react-start/server-entry`, which skipped it (no `scheduled` export). `main` is now `src/server.ts`.
- **Base UI's checkbox and radio are `<span role=…>`**, so a wrapping `<label>` doesn't name them in Chrome's accessibility tree. They get `aria-labelledby` as well.
- **D1 migrations that rebuild a table** can't use `PRAGMA foreign_keys=OFF` (what drizzle-kit writes); use `PRAGMA defer_foreign_keys = on`. drizzle-kit also stops to ask about renames, so `npm run db:generate -- --custom` and writing the SQL by hand is the way when columns change.
- **tsconfig globs skip dot folders**: `.storybook` is listed in `include` by name.
- **Run wrangler from the `mana-duit` folder.** From anywhere else it can't find `wrangler.jsonc` ("Required Worker name missing") and `npx` may download a different wrangler version.
- **Local D1 data is keyed by `database_id`.** Changing the id in `wrangler.jsonc` makes local dev open a new empty database. The old local data was copied across under `.wrangler/state/v3/d1/` when the real id was added.
- **`wrangler login` times out** if Allow isn't clicked in the browser within about a minute; just run it again.
- **A brand-new workers.dev subdomain** fails TLS for a few minutes after the first deploy while the certificate is issued.
- **Restart `npm run dev` after changing `.dev.vars`.**
- **Server function errors reach the page as `error.message`.** Expected errors use `UserFacingError`; the public sign-up page turns anything else into a generic message so database details don't leak.
- **ESLint `no-unnecessary-condition`:** without `noUncheckedIndexedAccess`, destructured array items count as always defined. Use `.at(0)` instead.
- **Synthetic key events in browser tests** need small gaps between them, or React state is stale.

## Local dev

- `npm run dev` → http://localhost:3000 with local D1.
- Test account credentials: `.env.test-user` (gitignored). Local invite code: `SIGNUP_CODE` in `.dev.vars` (gitignored).
- Local data: the test account has a few entries, a RM5,000 salary on 27 Oct and another on 27 Nov (repeating monthly), and a repeating Unifi bill (RM129 from 26 Oct; its 26 Nov occurrence was confirmed at RM132.50). A backup of the local database from before the migration is in the session scratchpad only.

## Not verified yet

- The cron itself: the build exports `scheduled` and the posting logic ran through the dashboard path, but a real scheduled run hasn't been triggered (`npx wrangler dev --test-scheduled` then `curl "http://localhost:8787/__scheduled"`).
- The migration on the live database.
- Storybook's a11y checks were set to fail on violations but not run as a test suite.
- The design system page itself: it was published but not viewed (the browser used for checks wasn't signed in to claude.ai).

- Anything on a real phone (see next step 4), including the auto-decimal amount field on the iOS and Samsung digit keypads.
- The server-side check that income can't be dated in the future (the form's check is tested).
- The duplicate-entry protection (`clientId`) has no automated test that actually sends an entry twice.
