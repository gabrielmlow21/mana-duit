import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { and, asc, eq } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { categories } from '#/db/schema'
import { authMiddleware } from './auth.middleware'

export type Category = { id: string; name: string; emoji: string }

/** The signed-in user's active categories, in display order. */
export const listCategories = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<Array<Category>> => {
    return getDb()
      .select({
        id: categories.id,
        name: categories.name,
        emoji: categories.emoji,
      })
      .from(categories)
      .where(
        and(
          eq(categories.userId, context.user.id),
          eq(categories.archived, false),
        ),
      )
      .orderBy(asc(categories.sort), asc(categories.name))
  })

export const categoriesQuery = queryOptions({
  queryKey: ['categories'],
  queryFn: () => listCategories(),
  staleTime: 5 * 60_000,
})
