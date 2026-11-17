import { eq } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { userProfile } from '#/db/schema'
import { DEFAULT_PAYDAY_DAY } from '#/db/defaults'

export type Profile = { paydayDay: number }

export async function getProfile(userId: string): Promise<Profile> {
  const row = (
    await getDb()
      .select({ paydayDay: userProfile.paydayDay })
      .from(userProfile)
      .where(eq(userProfile.userId, userId))
  ).at(0)
  return { paydayDay: row?.paydayDay ?? DEFAULT_PAYDAY_DAY }
}

/** The day of the month salary usually arrives (1–31). */
export async function setPaydayDay(
  userId: string,
  paydayDay: number,
): Promise<Profile> {
  await getDb()
    .insert(userProfile)
    .values({ userId, paydayDay })
    .onConflictDoUpdate({
      target: userProfile.userId,
      set: { paydayDay, updatedAt: new Date() },
    })
  return { paydayDay }
}
