import { createServerFn } from '@tanstack/react-start'
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { authMiddleware } from './auth.middleware'
import {
  createTransactionInput,
  listTransactionsInput,
  updateTransactionInput,
} from './transactions.schema'
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from './transactions.server'
import type { ListTransactionsInput } from './transactions.schema'

export type {
  Transaction,
  TransactionItem,
  TransactionPage,
} from './transactions.server'

const idInput = z.object({ id: z.string().min(1) })

export const fetchTransactions = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(listTransactionsInput)
  .handler(({ context, data }) => listTransactions(context.user.id, data))

export const fetchTransaction = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(idInput)
  .handler(({ context, data }) => getTransaction(context.user.id, data.id))

export const addTransaction = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(createTransactionInput)
  .handler(({ context, data }) => createTransaction(context.user.id, data))

export const editTransaction = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(updateTransactionInput)
  .handler(({ context, data }) => updateTransaction(context.user.id, data))

export const removeTransaction = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(idInput)
  .handler(({ context, data }) => deleteTransaction(context.user.id, data.id))

// --- queries (all transaction data sits under the 'transactions' key) ---

type Filters = Omit<ListTransactionsInput, 'cursor'>

export const transactionsQuery = (filters: Filters) =>
  infiniteQueryOptions({
    queryKey: ['transactions', 'list', filters],
    queryFn: ({ pageParam }) =>
      fetchTransactions({ data: { ...filters, cursor: pageParam } }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  })

export const transactionQuery = (id: string) =>
  queryOptions({
    queryKey: ['transactions', 'detail', id],
    queryFn: () => fetchTransaction({ data: { id } }),
  })
