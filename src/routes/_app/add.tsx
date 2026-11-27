import { useCallback, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { useStore } from 'react-redux'
import { categoriesQuery } from '#/lib/categories.functions'
import { addEntry, lastSalaryQuery } from '#/lib/entries.functions'
import type { Entry } from '#/lib/entries.functions'
import type { EntryFormValues } from '#/lib/entry-form'
import { formatRinggit } from '#/lib/money'
import { refreshMoney } from '#/lib/refresh'
import { useAppDispatch, useAppSelector } from '#/store'
import type { RootState } from '#/store'
import { addDraftChanged, entrySaved } from '#/store/ui-slice'
import { EntryForm } from '#/components/entry-form'
import { PageHeader } from '#/components/page-header'
import { SavedNotice } from '#/components/saved-notice'
import { Button } from '#/components/ui/button'

export const Route = createFileRoute('/_app/add')({
  head: () => ({ meta: [{ title: 'Add · Mana Duit?' }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(lastSalaryQuery),
    ]),
  component: AddPage,
})

const incomeName = { salary: '💼 Salary', other: '🎁 Other income' } as const

/** "RM12.50 · 🍜 Food & Drinks", for the Saved notice. */
function summarise(entry: Entry) {
  const amount = `${entry.kind === 'expense' ? '' : '+'}${formatRinggit(entry.amountSen)}`
  const what =
    entry.kind === 'salary' || entry.kind === 'other'
      ? incomeName[entry.kind]
      : `${entry.category?.emoji ?? ''} ${entry.category?.name ?? ''}`
  return `${amount} · ${what}`
}

function AddPage() {
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const { data: lastSalarySen } = useSuspenseQuery(lastSalaryQuery)
  const queryClient = useQueryClient()
  const dispatch = useAppDispatch()
  // Read once per form: the draft survives leaving the page and coming back.
  const store = useStore<RootState>()
  const clientId = useAppSelector((s) => s.ui.addClientId)
  // A new key after each save starts a fresh, empty form.
  const [formKey, setFormKey] = useState(0)

  const add = useMutation({
    mutationFn: addEntry,
    onSuccess: async (entry) => {
      dispatch(
        entrySaved({
          source: entry.source,
          id: entry.id,
          summary: summarise(entry),
        }),
      )
      setFormKey((k) => k + 1)
      await refreshMoney(queryClient)
    },
  })

  const saveDraft = useCallback(
    (values: EntryFormValues) => dispatch(addDraftChanged(values)),
    [dispatch],
  )

  return (
    <>
      <PageHeader title="Add" className="mb-1" />
      <SavedNotice />
      <EntryForm
        key={formKey}
        label="Add"
        categories={categories}
        defaultValues={store.getState().ui.addDraft}
        onValuesChange={saveDraft}
        lastSalarySen={lastSalarySen}
        repeatMode={{ type: 'optional' }}
        autoFocusAmount
        onSubmit={(input) => {
          if (!add.isPending) add.mutate({ data: { ...input, clientId } })
        }}
        error={
          add.error
            ? `Couldn’t save: ${add.error.message}. Your entry is still here, try again.`
            : null
        }
        footer={
          <Button
            type="submit"
            size="save"
            className="w-full sm:w-auto"
            disabled={add.isPending}
          >
            {add.isPending ? 'Saving…' : 'Save'}
          </Button>
        }
      />
    </>
  )
}
