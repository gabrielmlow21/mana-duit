import { createServerFn } from '@tanstack/react-start'
import { sql } from 'drizzle-orm'
import { getDb } from '#/db/client.server'

// Round-trips to D1 so the scaffold proves the database binding works.
export const getDbHealth = createServerFn({ method: 'GET' }).handler(
  async () => {
    const row = await getDb().get<{ ok: number }>(sql`select 1 as ok`)
    return { db: row.ok === 1 ? 'ok' : 'unexpected' }
  },
)
