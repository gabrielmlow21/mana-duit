import { useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { categoriesQuery } from '#/lib/categories.functions'
import { editRule, removeRule, ruleQuery } from '#/lib/recurring.functions'
import type { Rule } from '#/lib/recurring.functions'
import { senToInput } from '#/lib/money'
import {
  directionFields,
  emptyEntryValues,
  repeatFields,
} from '#/lib/entry-form'
import type { EntryFormValues } from '#/lib/entry-form'
import { noonOf, toDateKey, toDateTimeInput } from '#/lib/dates'
import { refreshMoney } from '#/lib/refresh'
import { BackHeader, useGoBack } from '#/components/back-header'
import { EntryForm } from '#/components/entry-form'
import { Button } from '#/components/ui/button'
import { Hint } from '#/components/ui/field'

export const Route = createFileRoute('/_app/recurring/$id')({
  head: () => ({ meta: [{ title: 'Repeating entry · Mana Duit?' }] }),
  loader: async ({ context, params }) => {
    const [, rule] = await Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(ruleQuery(params.id)),
    ])
    if (!rule) throw notFound()
  },
  notFoundComponent: () => (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <p className="text-sm text-muted-foreground">
        This doesn’t repeat any more.
      </p>
      <Link to="/recurring" className="text-sm font-medium underline">
        Back to Recurring
      </Link>
    </div>
  ),
  component: RulePage,
})

function RulePage() {
  const { id } = Route.useParams()
  const { data: rule } = useSuspenseQuery(ruleQuery(id))
  if (!rule) return null
  return <RuleForm key={rule.id} rule={rule} />
}

function valuesFromRule(rule: Rule): EntryFormValues {
  return {
    ...emptyEntryValues(),
    ...directionFields(rule.kind),
    ...repeatFields(rule.repeat),
    repeat: true,
    amount: senToInput(rule.amountSen),
    categoryId: rule.category?.id ?? null,
    note: rule.note ?? '',
    when: toDateTimeInput(noonOf(rule.nextDueOn)),
  }
}

function RuleForm({ rule }: { rule: Rule }) {
  const { data: activeCategories } = useSuspenseQuery(categoriesQuery)
  const queryClient = useQueryClient()
  const goBack = useGoBack('/recurring')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const categories =
    rule.category === null ||
    activeCategories.some((c) => c.id === rule.category?.id)
      ? activeCategories
      : [...activeCategories, rule.category]

  const afterChange = async () => {
    await refreshMoney(queryClient)
    goBack()
  }
  const save = useMutation({ mutationFn: editRule, onSuccess: afterChange })
  const remove = useMutation({ mutationFn: removeRule, onSuccess: afterChange })
  const error = save.error ?? remove.error

  return (
    <>
      <BackHeader title="Repeating entry" onBack={goBack} />
      <Hint className="-mt-2 mb-4 text-sm">
        The date is when it next shows up as “To confirm”. Entries it already
        added stay as they are.
      </Hint>
      <EntryForm
        label="Repeating entry"
        categories={categories}
        defaultValues={valuesFromRule(rule)}
        repeatMode={{ type: 'always' }}
        onSubmit={(input) => {
          if (!input.repeat) return
          save.mutate({
            data: {
              id: rule.id,
              kind: input.kind,
              amountSen: input.amountSen,
              categoryId: input.categoryId,
              note: input.note,
              nextDueOn: toDateKey(input.occurredAt),
              repeat: input.repeat,
            },
          })
        }}
        error={error ? `Couldn’t save: ${error.message}` : null}
        footer={
          <>
            <Button
              type="button"
              variant={confirmingDelete ? 'destructive' : 'ghost-destructive'}
              className="sm:mr-auto"
              disabled={remove.isPending}
              onClick={() => {
                if (confirmingDelete) remove.mutate({ data: { id: rule.id } })
                else setConfirmingDelete(true)
              }}
            >
              <Trash2 />
              {confirmingDelete ? 'Tap again to stop it' : 'Stop repeating'}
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
