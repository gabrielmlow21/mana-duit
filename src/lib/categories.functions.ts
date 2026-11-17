import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { authMiddleware } from './auth.middleware'
import { listCategories } from './categories.server'

export type { Category } from './categories.server'

/** The signed-in user's active categories, in display order. */
export const fetchCategories = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => listCategories(context.user.id))

export const categoriesQuery = queryOptions({
  queryKey: ['categories'],
  queryFn: () => fetchCategories(),
  staleTime: 5 * 60_000,
})
