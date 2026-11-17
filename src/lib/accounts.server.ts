import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '#/db/client.server'
import { DEFAULT_CATEGORIES } from '#/db/defaults'
import { account, categories, user, userProfile } from '#/db/schema'
import { inviteCodeMatches, isSignUpOpen } from './invite'
import { hashPassword } from './password'
import { UserFacingError } from './transactions.server'

// Account creation through the sign-up page, gated by the invite code.
// better-auth's own sign-up endpoint stays disabled; this writes the same
// rows as scripts/create-user.ts (user, password, profile, default categories).

export const signUpInput = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(50),
  email: z.string().trim().toLowerCase().pipe(z.email('Check the email')),
  password: z
    .string()
    .min(8, 'Use at least 8 characters for the password')
    .max(128),
  inviteCode: z.string().max(100),
})

export type SignUpInput = z.input<typeof signUpInput>

function configuredCode(): string | undefined {
  const code: string | undefined = env.SIGNUP_CODE
  return code
}

export function signUpOpen(): boolean {
  return isSignUpOpen(configuredCode())
}

/** Creates the account. The caller signs in afterwards with the same password. */
export async function createAccount(raw: SignUpInput): Promise<void> {
  const input = signUpInput.parse(raw)
  if (!signUpOpen()) throw new UserFacingError('Sign-up is closed.')
  // Check the code before the (slow) password hashing.
  if (!(await inviteCodeMatches(input.inviteCode, configuredCode()))) {
    throw new UserFacingError("That invite code isn't right.")
  }

  const db = getDb()
  const taken = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, input.email))
  if (taken.length > 0) {
    throw new UserFacingError(
      'There is already an account with this email. Sign in instead.',
    )
  }

  const userId = crypto.randomUUID()
  const now = new Date()
  try {
    await db.batch([
      db.insert(user).values({
        id: userId,
        name: input.name,
        email: input.email,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      }),
      db.insert(account).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: await hashPassword(input.password),
        createdAt: now,
        updatedAt: now,
      }),
      db.insert(userProfile).values({ userId }),
      db.insert(categories).values(
        DEFAULT_CATEGORIES.map((c, i) => ({
          userId,
          name: c.name,
          emoji: c.emoji,
          sort: i + 1,
        })),
      ),
    ])
  } catch (error) {
    // Two sign-ups with the same email raced past the check above.
    const raced = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, input.email))
    if (raced.length > 0) {
      throw new UserFacingError(
        'There is already an account with this email. Sign in instead.',
      )
    }
    throw error
  }
}
