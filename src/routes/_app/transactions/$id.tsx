import { createFileRoute, notFound } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { categoriesQuery } from '#/lib/categories.functions'
import { entryQuery } from '#/lib/entries.functions'
import { EditEntry, EntryNotFound } from '#/components/edit-entry'

export const Route = createFileRoute('/_app/transactions/$id')({
  head: () => ({ meta: [{ title: 'Edit entry · Mana Duit?' }] }),
  loader: async ({ context, params }) => {
    const [, entry] = await Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(
        entryQuery({ source: 'transaction', id: params.id }),
      ),
    ])
    if (!entry) throw notFound()
  },
  notFoundComponent: EntryNotFound,
  component: EditSpendingPage,
})

function EditSpendingPage() {
  const { id } = Route.useParams()
  const { data: entry } = useSuspenseQuery(
    entryQuery({ source: 'transaction', id }),
  )
  // The loader throws notFound() first, so this only guards the type.
  if (!entry) return null
  return <EditEntry key={entry.id} entry={entry} />
}
