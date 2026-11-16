import { createMiddleware } from '@tanstack/react-start'
import { requireUser } from './auth.server'

/**
 * Add to every server function that touches user data:
 *   createServerFn().middleware([authMiddleware]).handler(({ context }) => …)
 * Rejects signed-out calls with 401 and puts the user in `context.user`,
 * so queries can always filter by `context.user.id`.
 */
export const authMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const user = await requireUser()
    return next({ context: { user } })
  },
)
