import { useEffect, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react'
import { z } from 'zod'
import { categoriesQuery } from '#/lib/categories.functions'
import { spendingMonthQuery } from '#/lib/entries.functions'
import {
  addMonths,
  formatMonthName,
  formatMonthYear,
  formatWeekdayDate,
  monthOf,
  toDateKey,
} from '#/lib/dates'
import { formatRinggit } from '#/lib/money'
import { buildMonthChart, filterEntries } from '#/lib/spending'
import { cn } from '#/lib/utils'
import { useAppDispatch, useAppSelector } from '#/store'
import { dayPicked } from '#/store/ui-slice'
import { EntryRow } from '#/components/entry-row'
import { EmptyState, ListGroup, PageHeader } from '#/components/page-header'
import { SpendingChart } from '#/components/spending-chart'
import { Button, buttonVariants } from '#/components/ui/button'
import { Input } from '#/components/ui/input'

const searchSchema = z.object({
  /** "YYYY-MM"; absent means this month. */
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  category: z.string().optional().catch(undefined),
})

const thisMonth = () => monthOf(toDateKey(Date.now()))

export const Route = createFileRoute('/_app/transactions/')({
  head: () => ({ meta: [{ title: 'Spending · Mana Duit?' }] }),
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ month: search.month }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(
        spendingMonthQuery(deps.month ?? thisMonth()),
      ),
    ]),
  component: SpendingPage,
})

function SpendingPage() {
  const search = Route.useSearch()
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const { data } = useSuspenseQuery(
    spendingMonthQuery(search.month ?? thisMonth()),
  )
  const dispatch = useAppDispatch()
  const storedDay = useAppSelector((s) => s.ui.pickedDay)

  const { month, todayKey, firstMonth } = data
  const currentMonth = monthOf(todayKey)
  const pickedDay = storedDay && monthOf(storedDay) === month ? storedDay : null
  const byCategory = filterEntries(data.entries, {
    categoryId: search.category,
  })
  const chart = buildMonthChart(byCategory, month, todayKey)
  const rows = filterEntries(byCategory, { q: search.q, day: pickedDay })
  const previousMonth = month > firstMonth ? addMonths(month, -1) : null
  const nextMonth = month < currentMonth ? addMonths(month, 1) : null
  const monthSearch = (m: string) => (prev: typeof search) => ({
    ...prev,
    month: m === currentMonth ? undefined : m,
  })

  return (
    <>
      <PageHeader title="Spending" />

      <SpendingChart
        title={formatMonthYear(month)}
        total={`${formatRinggit(chart.totalSen)} spent ${month === currentMonth ? 'this month' : `in ${formatMonthName(month)}`}`}
        chart={chart}
        todayKey={todayKey}
        pickedDay={pickedDay}
        onPick={(key) => dispatch(dayPicked(key))}
        previous={
          <MonthStep
            label="Previous month"
            search={previousMonth ? monthSearch(previousMonth) : null}
          >
            <ChevronLeft />
          </MonthStep>
        }
        next={
          <MonthStep
            label="Next month"
            search={nextMonth ? monthSearch(nextMonth) : null}
          >
            <ChevronRight />
          </MonthStep>
        }
      />

      <div className="flex flex-col gap-3 pt-1 pb-3">
        <SearchBox initial={search.q ?? ''} />
        <CategoryChips categories={categories} selectedId={search.category} />
      </div>

      {pickedDay && (
        <DayHeader
          day={pickedDay}
          chart={chart}
          count={rows.length}
          onClear={() => dispatch(dayPicked(null))}
        />
      )}

      {rows.length === 0 ? (
        <EmptyState>
          {data.entries.length === 0 ? (
            <>
              <p>Nothing logged in {formatMonthName(month)}.</p>
              {month === currentMonth && (
                <Link to="/add" className={buttonVariants({ size: 'sm' })}>
                  <Plus />
                  Add spending
                </Link>
              )}
            </>
          ) : (
            'Nothing matches. Try another search, category or day.'
          )}
        </EmptyState>
      ) : (
        <ListGroup
          label={
            pickedDay
              ? `Spending on ${formatWeekdayDate(pickedDay)}`
              : 'All spending'
          }
        >
          {rows.map((entry) => (
            <li key={entry.id}>
              <EntryRow entry={entry} todayKey={todayKey} />
            </li>
          ))}
        </ListGroup>
      )}

      {!pickedDay && data.entries.length > 0 && (
        <div className="mt-3 flex items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
          <span>
            That’s everything in {formatMonthName(month)} · {rows.length}{' '}
            {rows.length === 1 ? 'entry' : 'entries'}
          </span>
          {previousMonth && (
            <Link
              from={Route.fullPath}
              search={monthSearch(previousMonth)}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <ChevronLeft />
              See {formatMonthName(previousMonth)}
            </Link>
          )}
        </div>
      )}
    </>
  )
}

function MonthStep({
  label,
  search,
  children,
}: {
  label: string
  search:
    | ((prev: z.infer<typeof searchSchema>) => z.infer<typeof searchSchema>)
    | null
  children: React.ReactNode
}) {
  if (!search) {
    return (
      <Button variant="ghost" size="icon-sm" disabled aria-label={label}>
        {children}
      </Button>
    )
  }
  return (
    <Link
      from={Route.fullPath}
      search={search}
      aria-label={label}
      className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
    >
      {children}
    </Link>
  )
}

function DayHeader({
  day,
  chart,
  count,
  onClear,
}: {
  day: string
  chart: ReturnType<typeof buildMonthChart>
  count: number
  onClear: () => void
}) {
  const totals = chart.days.find((d) => d.key === day)
  const parts = [
    `${count} ${count === 1 ? 'entry' : 'entries'}`,
    `${formatRinggit(totals?.spentSen ?? 0)} spent`,
    totals && totals.pendingSen > 0
      ? `${formatRinggit(totals.pendingSen)} to confirm`
      : null,
  ].filter(Boolean)
  return (
    <div className="mb-2 flex items-center justify-between gap-3 px-1">
      <div>
        <b className="block text-sm font-medium">{formatWeekdayDate(day)}</b>
        <span className="text-xs text-muted-foreground tabular-nums">
          {parts.join(' · ')}
        </span>
      </div>
      <Button variant="ghost" size="sm" onClick={onClear}>
        <X />
        Show all
      </Button>
    </div>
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
    }, 250)
    return () => clearTimeout(timer)
  }, [text, initial, navigate])

  return (
    <div className="relative">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={text}
        onValueChange={setText}
        placeholder="Search notes"
        aria-label="Search notes"
        enterKeyHint="search"
        className="h-10 pr-9 pl-9"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => setText('')}
          className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

function CategoryChips({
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
        aria-pressed={!selectedId}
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
