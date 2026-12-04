import { Link, createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { z } from 'zod'
import { dashboardQuery } from '#/lib/dashboard.functions'
import { monthOf } from '#/lib/dates'
import { CategoryBreakdown } from '#/components/category-breakdown'
import { EntryRow } from '#/components/entry-row'
import { SpentCard } from '#/components/spent-card'
import { buttonVariants } from '#/components/ui/button'

const searchSchema = z.object({
  // Start day of a past cycle; absent means the current one.
  cycle: z.string().max(10).optional().catch(undefined),
})

export const Route = createFileRoute('/_app/')({
  head: () => ({ meta: [{ title: 'Mana Duit?' }] }),
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ cycle: search.cycle }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(dashboardQuery(deps.cycle)),
  component: DashboardPage,
})

function DashboardPage() {
  const { cycle } = Route.useSearch()
  const { data } = useSuspenseQuery(dashboardQuery(cycle))

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">Home</h1>
      <SpentCard data={data} />
      <CategoryBreakdown
        categories={data.categories}
        // Spending shows months: a past cycle opens on the month it ends in.
        month={data.isCurrent ? undefined : monthOf(data.cycle.end)}
      />
      {data.isCurrent && (
        <section
          aria-labelledby="recent"
          className="overflow-hidden rounded-xl border"
        >
          <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-1">
            <h2 id="recent" className="font-semibold">
              Recent
            </h2>
            {data.recent.length > 0 && (
              <Link
                to="/transactions"
                className={buttonVariants({ variant: 'ghost', size: 'xs' })}
              >
                See all
              </Link>
            )}
          </div>
          {data.recent.length === 0 ? (
            <div className="flex flex-col items-center gap-3 p-6 text-center text-sm text-muted-foreground">
              <p>Nothing logged yet.</p>
              <Link to="/add" className={buttonVariants({ size: 'sm' })}>
                <Plus />
                Add your first spending
              </Link>
            </div>
          ) : (
            <ul className="divide-y">
              {data.recent.map((entry) => (
                <li key={`${entry.source}:${entry.id}`}>
                  <EntryRow entry={entry} todayKey={data.todayKey} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
