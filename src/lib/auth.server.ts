import { env } from 'cloudflare:workers'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { getDb } from '#/db/client.server'
import * as schema from '#/db/schema'
import { hashPassword, verifyPassword } from './password'

const DAY = 60 * 60 * 24

function createAuth() {
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(getDb(), { provider: 'sqlite', schema }),
    emailAndPassword: {
      enabled: true,
      // Only the accounts made with `npm run user:create` can sign in.
      disableSignUp: true,
      password: {
        hash: hashPassword,
        verify: ({ hash, password }) => verifyPassword(password, hash),
      },
    },
    session: {
      // Long-lived so the home-screen app stays signed in.
      expiresIn: 90 * DAY,
      updateAge: DAY,
      // No cookie cache: every request checks the session in the database,
      // so a signed-out or removed session stops working at once rather
      // than after the cache runs out. Cheap with two people.
      cookieCache: { enabled: false },
    },
    plugins: [tanstackStartCookies()],
  })
}

let instance: ReturnType<typeof createAuth> | undefined

export function getAuth() {
  return (instance ??= createAuth())
}

export type SessionUser = { id: string; name: string; email: string }

export async function getSessionUser(): Promise<SessionUser | null> {
  const result = await getAuth().api.getSession({
    headers: getRequestHeaders(),
  })
  if (!result) return null
  const { id, name, email } = result.user
  return { id, name, email }
}

/** For server functions: the signed-in user, or throws 401. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) throw new Response('Unauthorized', { status: 401 })
  return user
}
