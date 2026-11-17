import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { authMiddleware } from './auth.middleware'
import { getDashboard } from './dashboard.server'

export type { CategoryTotal, Dashboard } from './dashboard.server'

export const fetchDashboard = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(z.object({ cycle: z.string().max(10).optional() }))
  .handler(({ context, data }) => getDashboard(context.user.id, data.cycle))

/** `cycle` is the start day of a past cycle; leave it out for the current one. */
export const dashboardQuery = (cycle: string | undefined) =>
  queryOptions({
    queryKey: ['dashboard', cycle ?? 'current'],
    queryFn: () => fetchDashboard({ data: { cycle } }),
  })
