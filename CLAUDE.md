# Mana Duit?

Expense tracker for two people (Gabriel on iPhone, XH on Samsung). Logs spending with as little effort as possible and shows how much of each pay cycle's salary has been spent. v1 is a manual web app; v2 adds automatic input (our own Android app, an iPhone Shortcut, receipt reading). No third-party apps on the phones. The full plan and decisions are in [docs/PLAN.md](docs/PLAN.md). Read it before starting a build step.

**Starting a session:** read [docs/PROGRESS.md](docs/PROGRESS.md) for where the build stands and what's next, and update it before finishing. Gabriel plans a Medium post about building the app: add key moments (decisions, pivots, surprises, lessons) to [docs/JOURNEY.md](docs/JOURNEY.md) as they happen.

## Stack

- TanStack Start (React 19), Router, Query, Form; shadcn/ui (new-york, zinc); Tailwind 4
- Cloudflare Workers via `@cloudflare/vite-plugin`; D1 + Drizzle (migrations in `drizzle/`, applied with wrangler)
- better-auth (email + password; its own sign-up is disabled, accounts come from the invite-code page)
- Node 24 (`.nvmrc`)

## Conventions

- DB access only on the server. Business logic lives in `src/lib/*.server.ts` modules that take a `userId`, so v1's server functions and v2's public API routes share the same code. The Drizzle client lives in `src/db/client.server.ts` and reads the `DB` binding from `cloudflare:workers`.
- Server functions go in `src/lib/*.functions.ts`. Every one that touches user data uses `.middleware([authMiddleware])` (`src/lib/auth.middleware.ts`) and filters by `context.user.id`.
- Parse and format money only with `parseRinggit` / `formatRinggit` (`src/lib/money.ts`).
- The database has CHECK constraints (positive amounts, valid kind/status/source, date format). Categories are archived, never deleted.
- New default data goes in `src/db/defaults.ts`, plus a backfill migration for existing accounts. D1 limits compound SELECTs, so use `json_each` rather than long `UNION ALL` chains.
- TanStack Query is the single cache. Loaders call `ensureQueryData`, and components use `useSuspenseQuery`.
- Money is stored as integer sen. Dates use Asia/Kuala_Lumpur.
- Light/dark follows the system (`prefers-color-scheme`). There is no toggle.
- Conventional Commits. One logical change per commit.

## Commands

- `npm run dev` runs the local app at http://localhost:3000 with local D1.
- `npm test` runs the unit tests (Vitest). `npm run typecheck`, `npm run lint` and `npm run check` run the other checks.
- `npm run db:generate` creates a new migration. `npm run db:migrate:local` applies it.
- After changing `wrangler.jsonc`, run `npm run cf-typegen` to regenerate binding types.
- First-time setup: copy `.dev.vars.example` to `.dev.vars` and fill in the secret.
- Accounts are made on `/sign-up` with the invite code in the `SIGNUP_CODE` secret (12+ characters; unset means sign-up is closed). Set it with `npx wrangler secret put SIGNUP_CODE`, close it with `npx wrangler secret delete SIGNUP_CODE`.
- `npm run user:create -- --email <email> --name <name> [--remote]` also creates an account. `--reset` instead of `--name` resets a password.
- Live: https://mana-duit.mana-duit.workers.dev. `npm run deploy` builds and deploys; `npm run db:migrate:remote` applies migrations to the live database.
- A local test account's credentials live in `.env.test-user` (gitignored).
- App icons: edit `scripts/icon/icon.svg`, then run `scripts/icon/build.sh` (macOS).

## Auth notes

- Passwords use PBKDF2 via Web Crypto (`src/lib/password.ts`), not better-auth's default scrypt, to stay within the Workers free plan's CPU limit.
- Sessions last 90 days so the home-screen app stays signed in.
- Pages under `src/routes/_app/` require sign-in. Server functions call `requireUser()` from `src/lib/auth.server.ts`.
