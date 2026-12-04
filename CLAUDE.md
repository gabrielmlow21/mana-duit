# Mana Duit?

Expense tracker for two people (Gabriel on iPhone, XH on Samsung). Logs spending with as little effort as possible and shows how much of each pay cycle's salary has been spent. It's a website with two views, mobile and desktop; there is no mobile app of our own for now. v1 is manual entry; v2 adds automatic input (an iPhone Shortcut, receipt reading). No third-party apps on the phones. The full plan and decisions are in [docs/PLAN.md](docs/PLAN.md). Read it before starting a build step.

**Starting a session:** read [docs/PROGRESS.md](docs/PROGRESS.md) for where the build stands and what's next, and update it before finishing. Gabriel plans a Medium post about building the app: add key moments (decisions, pivots, surprises, lessons) to [docs/JOURNEY.md](docs/JOURNEY.md) as they happen.

## Stack

- TanStack Start (React 19), Router, Query; Tailwind 4
- Base UI (`@base-ui/react`) for interactive parts (tabs, toggles, checkbox, radio, select, menu, field), styled with Tailwind and the tokens in `src/styles.css`
- React Hook Form + zod (`@hookform/resolvers`) for forms; Redux Toolkit for client-only UI state
- Vitest for unit tests; Storybook 10 for components
- Cloudflare Workers via `@cloudflare/vite-plugin`; D1 + Drizzle (migrations in `drizzle/`, applied with wrangler); a daily Cron Trigger
- better-auth (email + password; its own sign-up is disabled, accounts come from the invite-code page)
- Node 24 (`.nvmrc`)

**Design source:** the Figma file "Mana Duit? — Design System & Screens (v2)" (https://www.figma.com/design/MuSbdaAvnaqVRRa3XR9ENE), since 4 Dec 2026. It holds the variables (colour with Light/Dark modes, radius, spacing), text and shadow styles, icons, components, the 13 approved desktop screens in light and dark, and the proposed Sharing screens. Gabriel approves design changes there before they go into code. The Claude artifacts (screens canvas, design system) are the older source, kept for history. The mobile view isn't designed yet; phones get a stacked version of the desktop screens under a header with a collapsible menu.

## Conventions

- DB access only on the server. Business logic lives in `src/lib/*.server.ts` modules that take a `userId`, so v1's server functions and v2's public API routes share the same code. The Drizzle client lives in `src/db/client.server.ts` and reads the `DB` binding from `cloudflare:workers`.
- Server functions go in `src/lib/*.functions.ts`. Every one that touches user data uses `.middleware([authMiddleware])` (`src/lib/auth.middleware.ts`) and filters by `context.user.id`.
- Shared input schemas live in `src/lib/*.schema.ts` (no server imports), so forms and server functions check the same rules.
- Entries: spending and refunds are stored in `transactions`, salary and other income in `incomes`. `src/lib/entries.server.ts` treats both as one `Entry` (create, edit, move between the two, delete).
- Repeating entries are `recurring_rules`. Each occurrence is posted as a pending ("To confirm") entry by the daily cron (`src/server.ts`, 00:05 Malaysia time) and on dashboard load; saving a pending entry confirms it.
- Parse and format money only with `parseRinggit` / `formatRinggit` (`src/lib/money.ts`).
- The database has CHECK constraints (positive amounts, valid kind/status/source/unit, date format). Categories are archived, never deleted.
- New default data goes in `src/db/defaults.ts`, plus a backfill migration for existing accounts. D1 limits compound SELECTs, so use `json_each` rather than long `UNION ALL` chains. D1 can't turn foreign keys off: a migration that rebuilds a table uses `PRAGMA defer_foreign_keys = on` (see `drizzle/0003_cycle_and_recurring.sql`).
- State has three homes: server data only in TanStack Query (loaders call `ensureQueryData`, components use `useSuspenseQuery`); anything a loader needs (dashboard cycle, Spending month, filters) in URL search params; client-only UI state in Redux (`src/store/ui-slice.ts`: phone menu, the Add draft, the Saved notice, the picked chart day). One Redux store per router, so server renders never share it.
- Forms use React Hook Form with a zod resolver. The pure part (values, checks, conversion to an input) lives in `src/lib/*-form.ts` and is unit-tested.
- UI primitives in `src/components/ui/` wrap Base UI. Router links styled as buttons use `buttonVariants` on `<Link>` (links keep link semantics).
- Logic worth testing goes in pure modules (`cycle.ts`, `recurrence.ts`, `spending.ts`, `entry-form.ts`) with a `*.test.ts` beside them. Components get a `*.stories.tsx` beside them, with sample data from `src/stories/fixtures.ts`.
- Money is stored as integer sen. Dates use Asia/Kuala_Lumpur.
- Light/dark follows the system (`prefers-color-scheme`). There is no toggle.
- Conventional Commits. One logical change per commit.

## Commands

- `npm run dev` runs the local app at http://localhost:3000 with local D1.
- `npm test` runs the unit tests (Vitest). `npm run typecheck`, `npm run lint` and `npm run check` run the other checks.
- `npm run storybook` opens Storybook at http://localhost:6006 (telemetry is off); `npm run build-storybook` builds it.
- `npm run db:generate` creates a new migration. `npm run db:migrate:local` applies it.
- After changing `wrangler.jsonc`, run `npm run cf-typegen` to regenerate binding types.
- First-time setup: copy `.dev.vars.example` to `.dev.vars` and fill in the secret.
- Accounts are made on `/sign-up` with the invite code in the `SIGNUP_CODE` secret (12+ characters; unset means sign-up is closed). Set it with `npx wrangler secret put SIGNUP_CODE`, close it with `npx wrangler secret delete SIGNUP_CODE`.
- `npm run user:create -- --email <email> --name <name> [--remote]` also creates an account. `--reset` instead of `--name` resets a password.
- Live: https://mana-duit.mana-duit.workers.dev. A push to `main` on GitHub deploys it: `.github/workflows/deploy.yml` runs lint, typecheck, format check and tests, then applies migrations and deploys (secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`). By hand: `npm run db:migrate:remote` applies migrations to the live database, then `npm run deploy` builds and deploys.
- A local test account's credentials live in `.env.test-user` (gitignored).
- App icons: edit `scripts/icon/icon.svg`, then run `scripts/icon/build.sh` (macOS).

## Auth notes

- Passwords use PBKDF2 via Web Crypto (`src/lib/password.ts`), not better-auth's default scrypt, to stay within the Workers free plan's CPU limit.
- Sessions last 90 days so the home-screen app stays signed in.
- Pages under `src/routes/_app/` require sign-in. Server functions call `requireUser()` from `src/lib/auth.server.ts`.
