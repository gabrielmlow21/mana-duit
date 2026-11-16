import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './schema'

// Server-only: the D1 binding exists only inside the Worker.
export function getDb() {
  return drizzle(env.DB, { schema })
}
