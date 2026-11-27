import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { authMiddleware } from './auth.middleware'
import { updateRuleInput } from './entries.schema'
import { deleteRule, getRule, listRules, updateRule } from './recurring.server'

export type { Rule } from './recurring.server'

const idInput = z.object({ id: z.string().min(1) })

export const fetchRules = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => listRules(context.user.id))

export const fetchRule = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(idInput)
  .handler(({ context, data }) => getRule(context.user.id, data.id))

export const editRule = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(updateRuleInput)
  .handler(({ context, data }) => updateRule(context.user.id, data))

export const removeRule = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(idInput)
  .handler(({ context, data }) => deleteRule(context.user.id, data.id))

export const rulesQuery = queryOptions({
  queryKey: ['recurring', 'list'],
  queryFn: () => fetchRules(),
})

export const ruleQuery = (id: string) =>
  queryOptions({
    queryKey: ['recurring', 'detail', id],
    queryFn: () => fetchRule({ data: { id } }),
  })
