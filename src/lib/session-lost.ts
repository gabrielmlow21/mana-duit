/**
 * True when a server function was refused because no one is signed in.
 * `requireUser()` throws a 401 Response, and TanStack Start rethrows that
 * same Response in the browser.
 */
export function isUnauthorized(error: unknown): boolean {
  return error instanceof Response && error.status === 401
}
