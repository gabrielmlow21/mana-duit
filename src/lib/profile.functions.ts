import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { authMiddleware } from './auth.middleware'
import { getProfile, setCycleSettings } from './profile.server'
import { cycleSettingsInput } from './profile.schema'

export type { Profile } from './profile.server'

export const fetchProfile = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => getProfile(context.user.id))

export const updateCycleSettings = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(cycleSettingsInput)
  .handler(({ context, data }) => setCycleSettings(context.user.id, data))

export const profileQuery = queryOptions({
  queryKey: ['profile'],
  queryFn: () => fetchProfile(),
})
