import { defineConfig } from 'vitest/config'

// Unit tests run in Node without the Cloudflare plugin. Keep tested code free
// of `cloudflare:workers` imports (pure logic only).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
