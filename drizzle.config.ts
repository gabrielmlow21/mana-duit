import { defineConfig } from 'drizzle-kit'

// Generates SQL migrations into ./drizzle. They're applied with wrangler
// (npm run db:migrate:local / db:migrate:remote), not drizzle-kit.
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
})
