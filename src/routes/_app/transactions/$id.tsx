import { useState } from 'react'
import {
  Link,
  createFileRoute,
  notFound,
  useCanGoBack,
  useRouter,
} from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { ChevronLeft, Trash2 } from 'lucide-react'
import { categoriesQuery } from '#/lib/categories.functions'
import {
  editTransaction,
  removeTransaction,
  transactionQuery,
} from '#/lib/transactions.functions'
import type { Transaction } from '#/lib/transactions.functions'
import { formValuesFromTransaction } from '#/lib/transaction-form'
import { TransactionForm } from '#/components/transaction-form'
import { Button } from '#/components/ui/button'

export const Route = createFileRoute('/_app/transactions/$id')({
  head: () => ({ meta: [{ title: 'Edit · Mana Duit?' }] }),
  loader: async ({ context, params }) => {
    const [, transaction] = await Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(transactionQuery(params.id)),
    ])
    if (!transaction) throw notFound()
  },
  notFoundComponent: () => (
    <div className="space-y-4 py-10 text-center">
      <p className="text-sm text-muted-foreground">
        This entry doesn't exist any more.
      </p>
      <Button asChild variant="outline">
        <Link to="/transactions">Back to Spending</Link>
      </Button>
    </div>
  ),
  component: EditPage,
})

function EditPage() {
  const { id } = Route.useParams()
  const { data: transaction } = useSuspenseQuery(transactionQuery(id))
  // The loader throws notFound() first, so this only guards the type.
  if (!transaction) return null
  return <EditForm key={transaction.id} transaction={transaction} />
}

function EditForm({ transaction }: { transaction: Transaction }) {
  const { data: activeCategories } = useSuspenseQuery(categoriesQuery)
  const queryClient = useQueryClient()
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const [values, setValues] = useState(() =>
    formValuesFromTransaction(transaction),
  )
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Keep an archived category selectable on entries that already use it.
  const categories = activeCategories.some(
    (c) => c.id === transaction.category.id,
  )
    ? activeCategories
    : [...activeCategories, transaction.category]

  const goBack = () =>
    canGoBack ? router.history.back() : router.navigate({ to: '/transactions' })

  const afterChange = async () => {
    await queryClient.invalidateQueries({ queryKey: ['transactions'] })
    goBack()
  }

  const save = useMutation({
    mutationFn: editTransaction,
    onSuccess: afterChange,
  })
  const remove = useMutation({
    mutationFn: removeTransaction,
    onSuccess: afterChange,
  })
  const error = save.error ?? remove.error

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Back"
          onClick={goBack}
        >
          <ChevronLeft />
        </Button>
        <h1 className="text-lg font-semibold">Edit entry</h1>
      </div>
      <TransactionForm
        categories={categories}
        values={values}
        onChange={(next) => {
          setValues(next)
          setConfirmingDelete(false)
        }}
        onSubmit={(input) =>
          save.mutate({ data: { ...input, id: transaction.id } })
        }
        isSubmitting={save.isPending}
        submitLabel="Save changes"
        banner={
          error ? (
            <p
              role="alert"
              className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
            >
              Couldn't save: {error.message}
            </p>
          ) : null
        }
        secondaryAction={
          <Button
            type="button"
            variant={confirmingDelete ? 'destructive' : 'outline'}
            size="lg"
            className="h-12"
            disabled={remove.isPending}
            onClick={() => {
              if (confirmingDelete) {
                remove.mutate({ data: { id: transaction.id } })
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
