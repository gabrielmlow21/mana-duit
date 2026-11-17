import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import { categoriesQuery } from '#/lib/categories.functions'
import { addTransaction, removeTransaction } from '#/lib/transactions.functions'
import type { Transaction } from '#/lib/transactions.functions'
import { emptyFormValues } from '#/lib/transaction-form'
import { formatRinggit } from '#/lib/money'
import { TransactionForm } from '#/components/transaction-form'
import { Button } from '#/components/ui/button'

export const Route = createFileRoute('/_app/add')({
  head: () => ({ meta: [{ title: 'Add · Mana Duit?' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(categoriesQuery),
  component: AddPage,
})

function AddPage() {
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const queryClient = useQueryClient()
  const [values, setValues] = useState(emptyFormValues)
  // One id per entry, so a double tap or retry can't save it twice.
  const [clientId, setClientId] = useState(() => crypto.randomUUID())
  const [saved, setSaved] = useState<Transaction | null>(null)
  const [undone, setUndone] = useState(false)

  const add = useMutation({
    mutationFn: addTransaction,
    onSuccess: async (transaction) => {
      setSaved(transaction)
      setUndone(false)
      setValues(emptyFormValues())
      setClientId(crypto.randomUUID())
      await queryClient.invalidateQueries({ queryKey: ['transactions'] })
    },
  })

  // The "Saved" notice floats over the page (so the keypad doesn't jump) and
  // fades after a few seconds, which is also the window to undo.
  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(() => setSaved(null), undone ? 2500 : 6000)
    return () => clearTimeout(timer)
  }, [saved, undone])

  const undo = useMutation({
    mutationFn: removeTransaction,
    onSuccess: async () => {
      setUndone(true)
      await queryClient.invalidateQueries({ queryKey: ['transactions'] })
    },
  })

  const banner = add.error ? (
    <p
      role="alert"
      className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
    >
      Couldn't save: {add.error.message}. Your entry is still here, try again.
    </p>
  ) : null

  const notice = saved && (
    <div
      role="status"
      className="fixed inset-x-4 top-[max(0.75rem,env(safe-area-inset-top))] z-30 mx-auto flex max-w-md animate-in items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm shadow-lg fade-in slide-in-from-top-2"
    >
      <CircleCheck className="size-4 shrink-0 text-pace-ok" />
      <span className="min-w-0 flex-1 truncate">
        {undone ? 'Removed ' : 'Saved '}
        {saved.kind === 'paid_back' && '+'}
        {formatRinggit(saved.amountSen)} · {saved.category.emoji}{' '}
        {saved.category.name}
      </span>
      {!undone && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={undo.isPending}
            onClick={() => undo.mutate({ data: { id: saved.id } })}
          >
            Undo
          </Button>
          <Button asChild variant="ghost" size="xs">
            <Link to="/transactions/$id" params={{ id: saved.id }}>
              Edit
            </Link>
          </Button>
        </>
      )}
    </div>
  )

  return (
    <>
      <h1 className="sr-only">Add</h1>
      {notice}
      <TransactionForm
        categories={categories}
        values={values}
        onChange={(next) => {
          setValues(next)
          if (add.error) add.reset()
        }}
        onSubmit={(input) => add.mutate({ data: { ...input, clientId } })}
        isSubmitting={add.isPending}
        submitLabel="Save"
        banner={banner}
      />
    </>
  )
}
