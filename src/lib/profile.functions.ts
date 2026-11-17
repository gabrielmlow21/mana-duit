import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { authMiddleware } from './auth.middleware'
import { getProfile, setPaydayDay } from './profile.server'

export type { Profile } from './profile.server'

export const fetchProfile = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => getProfile(context.user.id))

export const updatePaydayDay = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ paydayDay: z.number().int().min(1).max(31) }))
  .handler(({ context, data }) => setPaydayDay(context.user.id, data.paydayDay))

export const profileQuery = queryOptions({
  queryKey: ['profile'],
  queryFn: () => fetchProfile(),
})
