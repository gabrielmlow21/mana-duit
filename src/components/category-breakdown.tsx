import { Link } from '@tanstack/react-router'
import { formatRinggit } from '#/lib/money'
import { cn } from '#/lib/utils'
import { EmptyState, ListGroup, SectionTitle } from '#/components/page-header'

export type CategoryTotal = {
  id: string
  name: string
  emoji: string
  spentSen: number
}

/** Spending per category, largest first, each with a bar against the largest. */
export function CategoryBreakdown({
  categories,
}: {
  categories: Array<CategoryTotal>
}) {
  const largest = Math.max(1, ...categories.map((c) => c.spentSen))
  return (
    <section aria-labelledby="by-category">
      <SectionTitle id="by-category">By category</SectionTitle>
      {categories.length === 0 ? (
        <EmptyState>Nothing spent in this cycle yet.</EmptyState>
      ) : (
        <ListGroup>
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                to="/transactions"
                search={{ category: c.id }}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-accent/50"
              >
                <span aria-hidden className="text-lg">
                  {c.emoji}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{c.name}</span>
                    <span
                      className={cn(
                        'font-semibold tabular-nums',
                        c.spentSen < 0 && 'text-pace-ok',
                      )}
                    >
                      {c.spentSen < 0
                        ? `+${formatRinggit(-c.spentSen)}`
                        : formatRinggit(c.spentSen)}
                    </span>
                  </span>
                  <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-primary/70"
                      style={{
                        width: `${(Math.max(0, c.spentSen) / largest) * 100}%`,
                      }}
                    />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ListGroup>
      )}
    </section>
  )
}
