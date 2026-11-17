import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { addIncome, incomesQuery } from '#/lib/incomes.functions'
import { newIncomeValues } from '#/lib/income-form'
import type { IncomeFormValues } from '#/lib/income-form'
import { toDateKey } from '#/lib/dates'
import { refreshMoney } from '#/lib/refresh'
import { BackHeader, useGoBack } from '#/components/back-header'
import { IncomeForm } from '#/components/income-form'
import { IncomeRow } from '#/components/income-row'

export const Route = createFileRoute('/_app/income/')({
  head: () => ({ meta: [{ title: 'Income · Mana Duit?' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(incomesQuery),
  component: IncomePage,
})

function IncomePage() {
  const { data: incomes } = useSuspenseQuery(incomesQuery)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const goBack = useGoBack('/')
  const todayKey = toDateKey(Date.now())
  const [prefill] = useState(() => newIncomeValues(incomes, todayKey))
  const [values, setValues] = useState(prefill)

  const add = useMutation({
    mutationFn: addIncome,
    onSuccess: async () => {
      await refreshMoney(queryClient)
      await navigate({ to: '/' })
    },
  })

  // The last salary is only a guess for salary; other income starts blank.
  const onChange = (next: IncomeFormValues) => {
    if (next.type !== values.type) {
      if (next.type === 'other' && next.amount === prefill.amount) {
        next = { ...next, amount: '' }
      } else if (next.type === 'salary' && next.amount === '') {
        next = { ...next, amount: prefill.amount }
      }
    }
    setValues(next)
    if (add.error) add.reset()
  }

  return (
    <>
      <BackHeader title="Add income" onBack={goBack} />
      <IncomeForm
        values={values}
        onChange={onChange}
        onSubmit={(input) => add.mutate({ data: input })}
        todayKey={todayKey}
        isSubmitting={add.isPending}
        submitLabel="Save"
        serverError={add.error?.message}
      />

      {incomes.length > 0 && (
        <section className="mt-10" aria-labelledby="income-history">
          <h2
            id="income-history"
            className="mb-1 px-1 text-xs font-medium text-muted-foreground"
          >
            Past income
          </h2>
          <ul className="divide-y rounded-xl border">
            {incomes.map((income) => (
              <li key={income.id}>
                <IncomeRow income={income} todayKey={todayKey} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
