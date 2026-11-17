# Progress and handoff

Where the build stands, so a new session can pick up without the old conversation. Update this at the end of each working session. The full plan is in [PLAN.md](PLAN.md); the story behind it is in [JOURNEY.md](JOURNEY.md).

_Last updated: 17 Nov 2026._

## Where we are

- **v1 steps 1–5 are done** (scaffold, auth, data model, Add + Spending, Income + cycle + Dashboard).
- **Step 6 (deploy + onboard) is half done.**
  - Live at **https://mana-duit.mana-duit.workers.dev** (Cloudflare Workers, free plan).
  - Live D1 database `mana-duit` (APAC region) with all migrations applied.
  - Worker secrets set: `BETTER_AUTH_SECRET` (random, never printed) and `SIGNUP_CODE` (the invite code; Gabriel set it himself and knows it).
  - `BETTER_AUTH_URL` is a plain var in `wrangler.jsonc`.
  - Accounts are created on `/sign-up` with the invite code (name, email, password, confirm password, invite code). better-auth's own sign-up stays disabled.
  - Checked live: signed-out pages redirect to sign-in, a wrong password is refused, better-auth sign-up is refused, the manifest opens on `/add`, the sign-up page shows the confirm-password field.
  - **No accounts exist on the live site yet.**

## Git

- No remote. Nothing has been pushed anywhere.
- `main` is at `3fe3cdb` (step 5).
- `feat/invite-signup` has three commits not yet on `main`: `078a0ba` (live D1 id + URL), `e4c458e` (invite-code sign-up), `2ec7afd` (confirm password), plus this docs commit. Everything on it is already deployed.
- Old branches that are fully merged and can be deleted: `feat/auth-shell`, `feat/data-model`, `feat/add-spending`, `feat/dashboard`.
- `mana-duit-plan.md` (untracked, repo root) is an old draft of the plan, superseded by `docs/PLAN.md`. Never commit it; delete it once Gabriel agrees.
- Rules from Gabriel: show the diff and exact commit message and wait for approval before every commit; pushing, tagging and deploying need approval too; no AI co-author lines.

## Next steps

1. Gabriel and XH each sign up on their phone at `/sign-up`, then add the app to the home screen (iPhone Safari: Share → Add to Home Screen; Samsung Chrome: ⋮ → Add to Home screen / Install app).
2. Confirm two users exist on the live database:
   `npx wrangler d1 execute mana-duit --remote --command "select count(*) from user"`
3. Close sign-up: `npx wrangler secret delete SIGNUP_CODE` (from the `mana-duit` folder).
4. Check on the real phones (never tested yet): the icon opens on Add, the native date picker opens from the hidden input on iOS, the app stays signed in, light/dark follows the phone.
5. Merge `feat/invite-signup` into `main`; mark step 6 ✅ in PLAN.md.
6. Step 7: recurring entries (CRUD page, daily cron, pending confirmations card on the dashboard, committed amounts in the bar).
7. Step 8: CSV export + backups. Then a 2-week trial on both phones before v2.

## Gotchas learned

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
- Local data: the test account has a few entries and a RM5,000 salary dated 27 Oct.

## Not verified yet

- Anything on a real phone (see next step 4).
- The server-side check that income can't be dated in the future (the form's check is tested).
- The duplicate-entry protection (`clientId`) has no automated test that actually sends an entry twice.
