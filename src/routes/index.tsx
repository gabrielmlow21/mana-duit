import { createFileRoute } from '@tanstack/react-router'
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { getDbHealth } from '#/lib/health.functions'

const healthQuery = queryOptions({
  queryKey: ['health'],
  queryFn: () => getDbHealth(),
})

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(healthQuery),
  component: Home,
})

function Home() {
  const { data } = useSuspenseQuery(healthQuery)

  return (
    <main className="mx-auto flex max-w-md flex-col gap-2 px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Mana Duit?</h1>
      <p className="text-muted-foreground">
        Scaffold is running. Database: {data.db}
      </p>
    </main>
  )
}
