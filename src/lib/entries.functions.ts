import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { authMiddleware } from './auth.middleware'
import {
  createEntryInput,
  entryRef,
  monthKeyInput,
  updateEntryInput,
} from './entries.schema'
import type { EntryRef } from './entries.schema'
import {
  createEntry,
  deleteEntry,
  getEntry,
  getSpendingMonth,
  lastSalarySen,
  updateEntry,
} from './entries.server'

export type { Entry, EntryCategory, SpendingMonth } from './entries.server'

export const fetchEntry = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(entryRef)
  .handler(({ context, data }) => getEntry(context.user.id, data))

export const fetchSpendingMonth = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(z.object({ month: monthKeyInput }))
  .handler(({ context, data }) => getSpendingMonth(context.user.id, data.month))

export const fetchLastSalary = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => lastSalarySen(context.user.id))

export const addEntry = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(createEntryInput)
  .handler(({ context, data }) => createEntry(context.user.id, data))

export const editEntry = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(updateEntryInput)
  .handler(({ context, data }) => updateEntry(context.user.id, data))

export const removeEntry = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(entryRef)
  .handler(({ context, data }) => deleteEntry(context.user.id, data))

// --- queries (all entry data sits under the 'entries' key) ---

export const entryQuery = (ref: EntryRef) =>
  queryOptions({
    queryKey: ['entries', 'detail', ref.source, ref.id],
    queryFn: () => fetchEntry({ data: ref }),
  })

export const spendingMonthQuery = (month: string) =>
  queryOptions({
    queryKey: ['entries', 'month', month],
    queryFn: () => fetchSpendingMonth({ data: { month } }),
  })

export const lastSalaryQuery = queryOptions({
  queryKey: ['entries', 'last-salary'],
  queryFn: () => fetchLastSalary(),
})
