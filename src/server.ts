import {
  createServerEntry,
  createStartHandler,
  defaultStreamHandler,
} from '@tanstack/react-start/server'
import { toDateKey } from './lib/dates'
import { postDue } from './lib/recurring.server'

// The Worker: TanStack Start answers requests, and the daily cron (00:05 in
// Malaysia, see wrangler.jsonc) posts repeating entries that are due.
const entry = createServerEntry({
  fetch: createStartHandler(defaultStreamHandler),
})

export default {
  ...entry,
  async scheduled(
    _controller: ScheduledController,
    _env: unknown,
    ctx: ExecutionContext,
  ) {
    ctx.waitUntil(
      postDue(toDateKey(Date.now())).then((posted) => {
        console.log(`Posted ${posted} repeating entries`)
      }),
    )
  },
}
