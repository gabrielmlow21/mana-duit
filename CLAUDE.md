# Mana Duit?

Expense tracker for two people (Gabriel on iPhone, XH on Samsung). Logs spending with as little effort as possible and shows how much of each pay cycle's salary has been spent. The full v1 plan and decisions are in [docs/PLAN.md](docs/PLAN.md). Read it before starting a build step.

## Stack

- TanStack Start (React 19), Router, Query, Form; shadcn/ui (new-york, zinc); Tailwind 4
- Cloudflare Workers via `@cloudflare/vite-plugin`; D1 + Drizzle (migrations in `drizzle/`, applied with wrangler)
- better-auth (email + password, sign-up disabled)
- Node 24 (`.nvmrc`)

## Conventions

- DB access only in server functions. The Drizzle client lives in `src/db/client.server.ts` and reads the `DB` binding from `cloudflare:workers`.
- Server functions go in `src/lib/*.functions.ts`. Every query is scoped to the signed-in user.
- TanStack Query is the single cache. Loaders call `ensureQueryData`, and components use `useSuspenseQuery`.
- Money is stored as integer sen. Dates use Asia/Kuala_Lumpur.
- Light/dark follows the system (`prefers-color-scheme`). There is no toggle.
- Conventional Commits. One logical change per commit.

## Commands

- `npm run dev` runs the local app at http://localhost:3000 with local D1.
- `npm run typecheck`, `npm run lint` and `npm run check` run the checks.
- `npm run db:generate` creates a new migration. `npm run db:migrate:local` applies it.
- After changing `wrangler.jsonc`, run `npm run cf-typegen` to regenerate binding types.
