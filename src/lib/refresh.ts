import type { QueryClient } from '@tanstack/react-query'

/**
 * Refetches everything built from entries and repeating rules. Call it after
 * any change to either, so the dashboard and lists never show stale totals.
 */
export function refreshMoney(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['entries'] }),
    queryClient.invalidateQueries({ queryKey: ['recurring'] }),
    queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
  ])
}
