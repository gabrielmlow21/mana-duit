import { Link, createFileRoute } from '@tanstack/react-router'
import {
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, Wallet } from 'lucide-react'
import { z } from 'zod'
import { dashboardQuery } from '#/lib/dashboard.functions'
import type { Dashboard } from '#/lib/dashboard.functions'
import { transactionsQuery } from '#/lib/transactions.functions'
import { barTone } from '#/lib/cycle'
import type { BarTone, Cycle } from '#/lib/cycle'
import { daysBetween, formatShortDate } from '#/lib/dates'
import { formatRinggit } from '#/lib/money'
import { cn } from '#/lib/utils'
import { Button } from '#/components/ui/button'
import { IncomeRow } from '#/components/income-row'
import { TransactionRow } from '#/components/transaction-row'

const searchSchema = z.object({
  // Start day of a past cycle; absent means the current one.
  cycle: z.string().max(10).optional().catch(undefined),
})

const RECENT_COUNT = 5

export const Route = createFileRoute('/_app/')({
  head: () => ({ meta: [{ title: 'Mana Duit?' }] }),
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ cycle: search.cycle }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(dashboardQuery(deps.cycle)),
      context.queryClient.ensureInfiniteQueryData(transactionsQuery({})),
    ]),
  component: DashboardPage,
})

function DashboardPage() {
  const { user } = Route.useRouteContext()
  const { cycle: cycleParam } = Route.useSearch()
  const { data } = useSuspenseQuery(dashboardQuery(cycleParam))

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight">Hi, {user.name}</h1>
        <CyclePicker data={data} />
      </header>

      {data.isCurrent && data.salaryReminder && (
        <SalaryBanner reason={data.salaryReminder} />
      )}

      <SpentCard data={data} />
      <CategoryBreakdown data={data} />
      <CycleIncome data={data} />
      {data.isCurrent && <Recent todayKey={data.todayKey} />}
    </div>
  )
}

function cycleLabel(cycle: Cycle, todayKey: string) {
  const start = formatShortDate(cycle.start, todayKey)
  return cycle.end === null
    ? `${start} – now`
    : `${start} – ${formatShortDate(cycle.end, todayKey)}`
}

function CyclePicker({ data }: { data: Dashboard }) {
  const index = data.cycles.findIndex((c) => c.start === data.cycle.start)
  const older = data.cycles.at(index + 1)
  const newer = index > 0 ? data.cycles.at(index - 1) : undefined
  // The newest cycle is the default page, so it needs no search param.
  const searchFor = (c: Cycle) =>
    c === data.cycles.at(0) ? {} : { cycle: c.start }
  const daysToPayday = data.expectedPayday
    ? daysBetween(data.todayKey, data.expectedPayday)
    : null

  return (
    <div className="flex items-center gap-1">
      <CycleStep
        cycle={older}
        search={older && searchFor(older)}
        label="Older cycle"
      >
        <ChevronLeft />
      </CycleStep>
      <div className="min-w-0 flex-1 text-center">
        <p className="truncate text-sm font-medium">
          {cycleLabel(data.cycle, data.todayKey)}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {!data.cycle.hasSalary
            ? 'Before your first salary'
            : daysToPayday !== null && daysToPayday > 0
              ? `Next payday ${formatShortDate(data.expectedPayday ?? '', data.todayKey)} · ${daysToPayday} day${daysToPayday === 1 ? '' : 's'} to go`
              : data.isCurrent
                ? 'Payday is here'
                : 'Pay cycle'}
        </p>
      </div>
      <CycleStep
        cycle={newer}
        search={newer && searchFor(newer)}
        label="Newer cycle"
      >
        <ChevronRight />
      </CycleStep>
    </div>
  )
}

function CycleStep({
  cycle,
  search,
  label,
  children,
}: {
  cycle: Cycle | undefined
  search: { cycle?: string } | undefined
  label: string
  children: React.ReactNode
}) {
  if (!cycle || !search) {
    return (
      <Button variant="ghost" size="icon-sm" disabled aria-label={label}>
        {children}
      </Button>
    )
  }
  return (
    <Button asChild variant="ghost" size="icon-sm">
      <Link to="/" search={search} aria-label={label}>
        {children}
      </Link>
    </Button>
  )
}

function SalaryBanner({ reason }: { reason: 'first' | 'due' }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-pace-warn/50 bg-pace-warn/10 p-3">
      <Wallet className="size-5 shrink-0 text-pace-warn" />
      <p className="min-w-0 flex-1 text-sm">
        {reason === 'first'
          ? 'Add your salary to start your first pay cycle.'
          : 'Payday! Add this month’s salary to start a new cycle.'}
      </p>
      <Button asChild size="sm">
        <Link to="/income">Add salary</Link>
      </Button>
    </div>
  )
}

const toneText: Record<BarTone, string> = {
  ok: 'On track',
  ahead: 'Spending faster than the cycle',
  over: 'More than this cycle’s income',
}

const toneBar: Record<BarTone, string> = {
  ok: 'bg-pace-ok',
  ahead: 'bg-pace-warn',
  over: 'bg-pace-over',
}

function SpentCard({ data }: { data: Dashboard }) {
  const { spentSen, incomeSen, committedSen, pace } = data
  const hasBar = data.cycle.hasSalary && incomeSen > 0
  const tone = barTone(spentSen, incomeSen, pace)
  const share = (sen: number) =>
    hasBar ? Math.min(1, Math.max(0, sen / incomeSen)) : 0
  const leftSen = incomeSen - spentSen
  const spentShare = share(spentSen)
  const committedShare = Math.min(1 - spentShare, share(committedSen))
  // "Day 22 of 29", until the expected payday passes.
  const dayOfCycle = daysBetween(data.cycle.start, data.todayKey) + 1
  const cycleDays = data.expectedPayday
    ? daysBetween(data.cycle.start, data.expectedPayday)
    : 0
  const cycleDay =
    dayOfCycle <= cycleDays ? { day: dayOfCycle, of: cycleDays } : null

  return (
    <section
      aria-label="Spent this cycle"
      className="space-y-3 rounded-xl border p-4"
    >
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-3xl font-bold tracking-tight tabular-nums">
            {formatRinggit(spentSen)}
          </p>
          <p className="text-sm text-muted-foreground">
            {hasBar
              ? `spent of ${formatRinggit(incomeSen)}`
              : `spent since ${formatShortDate(data.cycle.start, data.todayKey)}`}
          </p>
        </div>
        {hasBar && (
          <p
            className={cn(
              'text-lg font-semibold tabular-nums',
              tone === 'over' && 'text-pace-over',
            )}
          >
            {Math.round((spentSen / incomeSen) * 100)}%
          </p>
        )}
      </div>

      <div className="relative py-1">
        <div
          className="flex h-3 overflow-hidden rounded-full bg-muted"
          role={hasBar ? 'img' : undefined}
          aria-label={
            hasBar
              ? `${Math.round(spentShare * 100)}% of income spent${pace !== null ? `, ${Math.round(pace * 100)}% of the cycle gone` : ''}`
              : undefined
          }
        >
          <div
            className={cn('h-full transition-[width]', toneBar[tone])}
            style={{ width: `${spentShare * 100}%` }}
          />
          <div
            className="h-full bg-committed"
            style={{ width: `${committedShare * 100}%` }}
          />
        </div>
        {hasBar && pace !== null && (
          <div
            aria-hidden
            className="absolute top-0 bottom-0 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
            style={{ left: `${pace * 100}%` }}
          />
        )}
      </div>

      <div className="flex justify-between gap-3 text-xs text-muted-foreground">
        {hasBar ? (
          <>
            <span>
              {toneText[tone]}
              {cycleDay && ` · day ${cycleDay.day} of ${cycleDay.of}`}
            </span>
            {committedSen > 0 && (
              <span>{formatRinggit(committedSen)} to confirm</span>
            )}
          </>
        ) : (
          <span>
            {data.cycle.hasSalary
              ? 'No income in this cycle.'
              : 'The bar appears once a salary is entered.'}
          </span>
        )}
      </div>

      {incomeSen > 0 && (
        <dl className="grid grid-cols-2 gap-3 border-t pt-3">
          <div>
            <dt className="text-xs text-muted-foreground">Income</dt>
            <dd className="font-semibold tabular-nums">
              {formatRinggit(incomeSen)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              {data.isCurrent ? 'Left' : 'Saved'}
            </dt>
            <dd
              className={cn(
                'font-semibold tabular-nums',
                leftSen < 0 && 'text-pace-over',
              )}
            >
              {formatRinggit(leftSen)}
            </dd>
          </div>
        </dl>
      )}
    </section>
  )
}

function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="mb-1 flex items-center justify-between px-1">
      <h2 className="text-xs font-medium text-muted-foreground">{children}</h2>
      {action}
    </div>
  )
}

function CategoryBreakdown({ data }: { data: Dashboard }) {
  const largest = Math.max(1, ...data.categories.map((c) => c.spentSen))
  return (
    <section aria-labelledby="by-category">
      <SectionTitle>
        <span id="by-category">By category</span>
      </SectionTitle>
      {data.categories.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Nothing spent in this cycle yet.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {data.categories.map((c) => (
            <li key={c.id}>
              <Link
                to="/transactions"
                search={{ category: c.id }}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-accent/50"
              >
                <span aria-hidden className="text-lg">
                  {c.emoji}
                </span>
                <span className="min-w-0 flex-1 space-y-1">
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
        </ul>
      )}
    </section>
  )
}

function CycleIncome({ data }: { data: Dashboard }) {
  return (
    <section aria-labelledby="cycle-income">
      <SectionTitle
        action={
          data.isCurrent && (
            <Button asChild variant="ghost" size="xs">
              <Link to="/income">
                <Plus />
                Add income
              </Link>
            </Button>
          )
        }
      >
        <span id="cycle-income">Income this cycle</span>
      </SectionTitle>
      {data.incomes.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No income entered for this cycle.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {data.incomes.map((income) => (
            <li key={income.id}>
              <IncomeRow income={income} todayKey={data.todayKey} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Recent({ todayKey }: { todayKey: string }) {
  const { data } = useSuspenseInfiniteQuery(transactionsQuery({}))
  const rows = (data.pages.at(0)?.rows ?? []).slice(0, RECENT_COUNT)
  return (
    <section aria-labelledby="recent">
      <SectionTitle
        action={
          rows.length > 0 && (
            <Button asChild variant="ghost" size="xs">
              <Link to="/transactions">See all</Link>
            </Button>
          )
        }
      >
        <span id="recent">Recent</span>
      </SectionTitle>
      {rows.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          <p>Nothing logged yet.</p>
          <Button asChild size="sm">
            <Link to="/add">
              <Plus />
              Add your first spending
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((t) => (
            <li key={t.id}>
              <TransactionRow transaction={t} todayKey={todayKey} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
