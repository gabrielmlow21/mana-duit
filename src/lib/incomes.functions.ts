import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { authMiddleware } from './auth.middleware'
import { incomeInput, updateIncomeInput } from './incomes.schema'
import {
  createIncome,
  deleteIncome,
  getIncome,
  listIncomes,
  updateIncome,
} from './incomes.server'

export type { Income } from './incomes.server'

const idInput = z.object({ id: z.string().min(1) })

export const fetchIncomes = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => listIncomes(context.user.id))

export const fetchIncome = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(idInput)
  .handler(({ context, data }) => getIncome(context.user.id, data.id))

export const addIncome = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(incomeInput)
  .handler(({ context, data }) => createIncome(context.user.id, data))

export const editIncome = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(updateIncomeInput)
  .handler(({ context, data }) => updateIncome(context.user.id, data))

export const removeIncome = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(idInput)
  .handler(({ context, data }) => deleteIncome(context.user.id, data.id))

export const incomesQuery = queryOptions({
  queryKey: ['incomes', 'list'],
  queryFn: () => fetchIncomes(),
})

export const incomeQuery = (id: string) =>
  queryOptions({
    queryKey: ['incomes', 'detail', id],
    queryFn: () => fetchIncome({ data: { id } }),
  })
