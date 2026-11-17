import { useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { editIncome, incomeQuery, removeIncome } from '#/lib/incomes.functions'
import type { Income } from '#/lib/incomes.functions'
import { incomeValuesFrom } from '#/lib/income-form'
import { toDateKey } from '#/lib/dates'
import { refreshMoney } from '#/lib/refresh'
import { BackHeader, useGoBack } from '#/components/back-header'
import { IncomeForm } from '#/components/income-form'
import { Button } from '#/components/ui/button'

export const Route = createFileRoute('/_app/income/$id')({
  head: () => ({ meta: [{ title: 'Edit income · Mana Duit?' }] }),
  loader: async ({ context, params }) => {
    const income = await context.queryClient.ensureQueryData(
      incomeQuery(params.id),
    )
    if (!income) throw notFound()
  },
  notFoundComponent: () => (
    <div className="space-y-4 py-10 text-center">
      <p className="text-sm text-muted-foreground">
        This income entry doesn't exist any more.
      </p>
      <Button asChild variant="outline">
        <Link to="/income">Back to income</Link>
      </Button>
    </div>
  ),
  component: EditIncomePage,
})

function EditIncomePage() {
  const { id } = Route.useParams()
  const { data: income } = useSuspenseQuery(incomeQuery(id))
  // The loader throws notFound() first, so this only guards the type.
  if (!income) return null
  return <EditIncomeForm key={income.id} income={income} />
}

function EditIncomeForm({ income }: { income: Income }) {
  const queryClient = useQueryClient()
  const goBack = useGoBack('/income')
  const [values, setValues] = useState(() => incomeValuesFrom(income))
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const afterChange = async () => {
    await refreshMoney(queryClient)
    goBack()
  }
  const save = useMutation({ mutationFn: editIncome, onSuccess: afterChange })
  const remove = useMutation({
    mutationFn: removeIncome,
    onSuccess: afterChange,
  })

  return (
    <>
      <BackHeader title="Edit income" onBack={goBack} />
      <IncomeForm
        values={values}
        onChange={(next) => {
          setValues(next)
          setConfirmingDelete(false)
        }}
        onSubmit={(input) => save.mutate({ data: { ...input, id: income.id } })}
        todayKey={toDateKey(Date.now())}
        isSubmitting={save.isPending}
        submitLabel="Save changes"
        serverError={(save.error ?? remove.error)?.message}
        secondaryAction={
          <Button
            type="button"
            variant={confirmingDelete ? 'destructive' : 'outline'}
            size="lg"
            className="h-12"
            disabled={remove.isPending}
            onClick={() => {
              if (confirmingDelete) {
                remove.mutate({ data: { id: income.id } })
              } else {
                setConfirmingDelete(true)
              }
            }}
          >
            <Trash2 />
            {confirmingDelete ? 'Tap again to delete' : 'Delete'}
          </Button>
        }
      />
    </>
  )
}
