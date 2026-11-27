import { eq } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { userProfile } from '#/db/schema'
import { DEFAULT_CYCLE_START_DAY } from '#/db/defaults'
import { cycleSettingsInput } from './profile.schema'
import type { CycleSettingsInput } from './profile.schema'

export type Profile = {
  /** 1 = calendar months; otherwise the day each cycle starts. */
  cycleStartDay: number
  /** What the dashboard bar measures against; null = the cycle's income. */
  cycleAmountSen: number | null
}

export async function getProfile(userId: string): Promise<Profile> {
  const row = (
    await getDb()
      .select({
        cycleStartDay: userProfile.cycleStartDay,
        cycleAmountSen: userProfile.cycleAmountSen,
      })
      .from(userProfile)
      .where(eq(userProfile.userId, userId))
  ).at(0)
  return {
    cycleStartDay: row?.cycleStartDay ?? DEFAULT_CYCLE_START_DAY,
    cycleAmountSen: row?.cycleAmountSen ?? null,
  }
}

export async function setCycleSettings(
  userId: string,
  raw: CycleSettingsInput,
): Promise<Profile> {
  const settings = cycleSettingsInput.parse(raw)
  await getDb()
    .insert(userProfile)
    .values({ userId, ...settings })
    .onConflictDoUpdate({
      target: userProfile.userId,
      set: { ...settings, updatedAt: new Date() },
    })
  return settings
}
