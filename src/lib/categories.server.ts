import { and, asc, eq } from 'drizzle-orm'
import { getDb } from '#/db/client.server'
import { categories } from '#/db/schema'

export type Category = { id: string; name: string; emoji: string }

/** A user's active categories, in display order. */
export async function listCategories(userId: string): Promise<Array<Category>> {
  return getDb()
    .select({
      id: categories.id,
      name: categories.name,
      emoji: categories.emoji,
    })
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.archived, false)))
    .orderBy(asc(categories.sort), asc(categories.name))
}
