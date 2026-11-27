import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { categoriesQuery } from '#/lib/categories.functions'
import { editEntry, removeEntry } from '#/lib/entries.functions'
import type { Entry } from '#/lib/entries.functions'
import { valuesFromEntry } from '#/lib/entry-form'
import { refreshMoney } from '#/lib/refresh'
import { BackHeader, useGoBack } from '#/components/back-header'
import { EntryForm } from '#/components/entry-form'
import { Hint } from '#/components/ui/field'
import { Button } from '#/components/ui/button'

/** Edit entry: the Add form filled in, with Delete, Cancel and Save changes. */
export function EditEntry({ entry }: { entry: Entry }) {
  const { data: activeCategories } = useSuspenseQuery(categoriesQuery)
  const queryClient = useQueryClient()
  const goBack = useGoBack(entry.source === 'income' ? '/' : '/transactions')
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Keep an archived category selectable on entries that already use it.
  const categories =
    entry.category === null ||
    activeCategories.some((c) => c.id === entry.category?.id)
      ? activeCategories
      : [...activeCategories, entry.category]

  const afterChange = async () => {
    await refreshMoney(queryClient)
    goBack()
  }
  const save = useMutation({ mutationFn: editEntry, onSuccess: afterChange })
  const remove = useMutation({
    mutationFn: removeEntry,
    onSuccess: afterChange,
  })
  const error = save.error ?? remove.error
  const ref = { source: entry.source, id: entry.id }

  return (
    <>
      <BackHeader title="Edit entry" onBack={goBack} />
      {entry.status === 'pending' && (
        <Hint className="-mt-2 mb-4 text-sm">
          To confirm: check the amount and date, then save. Saving confirms it.
        </Hint>
      )}
      <EntryForm
        label="Edit entry"
        categories={categories}
        defaultValues={valuesFromEntry(entry)}
        onValuesChange={() => setConfirmingDelete(false)}
        repeatMode={
          entry.recurringRuleId
            ? {
                type: 'locked',
                note: (
                  <>
                    Repeats ·{' '}
                    <Link
                      to="/recurring/$id"
                      params={{ id: entry.recurringRuleId }}
                      className="font-medium text-foreground underline"
                    >
                      edit on Recurring
                    </Link>
                  </>
                ),
              }
            : { type: 'optional' }
        }
        onSubmit={(input) => save.mutate({ data: { ...input, ref } })}
        error={error ? `Couldn’t save: ${error.message}` : null}
        footer={
          <>
            <Button
              type="button"
              variant={confirmingDelete ? 'destructive' : 'ghost-destructive'}
              className="sm:mr-auto"
              disabled={remove.isPending}
              onClick={() => {
                if (confirmingDelete) remove.mutate({ data: ref })
                else setConfirmingDelete(true)
              }}
            >
              <Trash2 />
              {confirmingDelete ? 'Tap again to delete' : 'Delete'}
            </Button>
            <Button type="button" variant="ghost" onClick={goBack}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="min-w-40"
              disabled={save.isPending}
            >
              {save.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </>
        }
      />
    </>
  )
}

export function EntryNotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <p className="text-sm text-muted-foreground">
        This entry doesn’t exist any more.
      </p>
      <Link to="/transactions" className="text-sm font-medium underline">
        Back to Spending
      </Link>
    </div>
  )
}
