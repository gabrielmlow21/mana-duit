import { useEffect, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { Plus, Search, X } from 'lucide-react'
import { z } from 'zod'
import { categoriesQuery } from '#/lib/categories.functions'
import { transactionsQuery } from '#/lib/transactions.functions'
import type { Transaction } from '#/lib/transactions.functions'
import { formatDayHeading, formatTime, toDateKey } from '#/lib/dates'
import { formatRinggit } from '#/lib/money'
import { cn } from '#/lib/utils'
import { PageHeader } from '#/components/page-header'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'

const searchSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  category: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_app/transactions/')({
  head: () => ({ meta: [{ title: 'Spending · Mana Duit?' }] }),
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureInfiniteQueryData(
        transactionsQuery({
          q: deps.q || undefined,
          categoryId: deps.category,
        }),
      ),
    ]),
  component: SpendingPage,
})

function SpendingPage() {
  const { q, category } = Route.useSearch()
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const list = useSuspenseInfiniteQuery(
    transactionsQuery({ q: q || undefined, categoryId: category }),
  )
  const rows = list.data.pages.flatMap((p) => p.rows)
  const days = groupByDay(rows)
  const todayKey = toDateKey(Date.now())
  const isFiltered = Boolean(q || category)

  return (
    <>
      <PageHeader title="Spending" />

      <div className="sticky top-0 z-10 -mx-4 space-y-3 bg-background/95 px-4 pt-1 pb-3 backdrop-blur">
        <SearchBox initial={q ?? ''} />
        <CategoryFilter categories={categories} selectedId={category} />
      </div>

      {days.length === 0 ? (
        <EmptyState isFiltered={isFiltered} />
      ) : (
        <div className="space-y-6">
          {days.map((day) => (
            <section
              key={day.key}
              aria-label={formatDayHeading(day.key, todayKey)}
            >
              <h2 className="mb-1 flex justify-between px-1 text-xs font-medium text-muted-foreground">
                <span>{formatDayHeading(day.key, todayKey)}</span>
                <span
                  className={cn(
                    'tabular-nums',
                    day.netSen < 0 && 'text-pace-ok',
                  )}
                >
                  {day.netSen < 0
                    ? `+${formatRinggit(-day.netSen)}`
                    : formatRinggit(day.netSen)}
                </span>
              </h2>
              <ul className="divide-y rounded-xl border">
                {day.rows.map((t) => (
                  <li key={t.id}>
                    <TransactionRow transaction={t} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {list.hasNextPage && (
        <Button
          variant="outline"
          className="mt-6 w-full"
          disabled={list.isFetchingNextPage}
          onClick={() => list.fetchNextPage()}
        >
          {list.isFetchingNextPage ? 'Loading…' : 'Show older'}
        </Button>
      )}
    </>
  )
}

function SearchBox({ initial }: { initial: string }) {
  const navigate = useNavigate({ from: Route.fullPath })
  const [text, setText] = useState(initial)

  // Update the URL (and so the list) once typing pauses.
  useEffect(() => {
    const trimmed = text.trim()
    if (trimmed === initial) return
    const timer = setTimeout(() => {
      void navigate({
        search: (prev) => ({ ...prev, q: trimmed || undefined }),
        replace: true,
      })
    }, 300)
    return () => clearTimeout(timer)
  }, [text, initial, navigate])

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search notes and items"
        aria-label="Search notes and items"
        className="h-10 pr-9 pl-9"
        enterKeyHint="search"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => setText('')}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

function CategoryFilter({
  categories,
  selectedId,
}: {
  categories: Array<{ id: string; name: string; emoji: string }>
  selectedId: string | undefined
}) {
  const chip = (active: boolean) =>
    cn(
      'shrink-0 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors',
      active
        ? 'border-primary bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:bg-accent',
    )

  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
      <Link
        from={Route.fullPath}
        search={(prev) => ({ ...prev, category: undefined })}
        replace
        className={chip(!selectedId)}
      >
        All
      </Link>
      {categories.map((c) => (
        <Link
          key={c.id}
          from={Route.fullPath}
          search={(prev) => ({
            ...prev,
            category: selectedId === c.id ? undefined : c.id,
          })}
          replace
          className={chip(selectedId === c.id)}
          aria-pressed={selectedId === c.id}
        >
          <span aria-hidden className="mr-1">
            {c.emoji}
          </span>
          {c.name}
        </Link>
      ))}
    </div>
  )
}

function TransactionRow({ transaction: t }: { transaction: Transaction }) {
  const isPaidBack = t.kind === 'paid_back'
  const title = t.note ?? t.category.name
  const details = [
    t.note ? t.category.name : null,
    formatTime(t.occurredAt),
    t.items.length > 0
      ? `${t.items.length} item${t.items.length === 1 ? '' : 's'}`
      : null,
    isPaidBack ? 'paid back' : null,
  ].filter(Boolean)

  return (
    <Link
      to="/transactions/$id"
      params={{ id: t.id }}
      className="flex items-center gap-3 px-3 py-2.5 hover:bg-accent/50"
    >
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-lg"
      >
        {t.category.emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {details.join(' · ')}
        </span>
      </span>
      <span className="flex flex-col items-end gap-0.5">
        <span
          className={cn(
            'text-sm font-semibold tabular-nums',
            isPaidBack && 'text-pace-ok',
          )}
        >
          {isPaidBack && '+'}
          {formatRinggit(t.amountSen)}
        </span>
        {t.status === 'pending' && (
          <span className="rounded bg-committed/30 px-1.5 text-[10px] font-medium">
            To confirm
          </span>
        )}
      </span>
    </Link>
  )
}

function EmptyState({ isFiltered }: { isFiltered: boolean }) {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
      {isFiltered ? (
        'Nothing matches. Try another search or category.'
      ) : (
        <div className="space-y-3">
          <p>Nothing logged yet.</p>
          <Button asChild size="sm">
            <Link to="/add">
              <Plus />
              Add your first spending
            </Link>
          </Button>
        </div>
      )}
    </div>
  )
}

type Day = { key: string; rows: Array<Transaction>; netSen: number }

/** Rows are newest first, so consecutive rows with the same day go together. */
function groupByDay(rows: Array<Transaction>): Array<Day> {
  const days: Array<Day> = []
  for (const t of rows) {
    const key = toDateKey(t.occurredAt)
    let day = days.at(-1)
    if (day?.key !== key) {
      day = { key, rows: [], netSen: 0 }
      days.push(day)
    }
    day.rows.push(t)
    if (t.status === 'confirmed') {
      day.netSen += t.kind === 'paid_back' ? -t.amountSen : t.amountSen
    }
  }
  return days
}
