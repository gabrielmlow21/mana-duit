import type { QueryClient } from '@tanstack/react-query'

/**
 * Refetches everything built from transactions and income. Call it after any
 * change to either, so the dashboard and lists never show stale totals.
 */
export function refreshMoney(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['transactions'] }),
    queryClient.invalidateQueries({ queryKey: ['incomes'] }),
    queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
  ])
}
