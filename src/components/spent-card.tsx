import { Link } from '@tanstack/react-router'
import { Menu } from '@base-ui/react/menu'
import { Check, ChevronDown } from 'lucide-react'
import { barTone, cycleLabel } from '#/lib/cycle'
import type { BarTone, Cycle, CycleProgress } from '#/lib/cycle'
import { formatShortDate } from '#/lib/dates'
import { formatRinggit } from '#/lib/money'
import { cn } from '#/lib/utils'
import { popupClass, popupItemClass } from '#/components/ui/select'

export type SpentCardData = {
  todayKey: string
  cycleStartDay: number
  cycles: Array<Cycle>
  cycle: Cycle
  isCurrent: boolean
  progress: CycleProgress | null
  spentSen: number
  committedSen: number
  amountSen: number
  amountFrom: 'setting' | 'income'
}

const toneText: Record<BarTone, string> = {
  ok: 'On track',
  ahead: 'Spending faster than the cycle',
  over: 'More than this cycle’s amount',
}

const toneBar: Record<BarTone, string> = {
  ok: 'bg-pace-ok',
  ahead: 'bg-pace-warn',
  over: 'bg-pace-over',
}

/** The top card: spent this cycle against the cycle amount, with a pace marker. */
export function SpentCard({ data }: { data: SpentCardData }) {
  const { spentSen, amountSen, committedSen, progress } = data
  const pace = progress?.pace ?? null
  const hasBar = amountSen > 0
  const tone = barTone(spentSen, amountSen, pace)
  const share = (sen: number) =>
    hasBar ? Math.min(1, Math.max(0, sen / amountSen)) : 0
  const spentShare = share(spentSen)
  const committedShare = Math.min(1 - spentShare, share(committedSen))
  const leftSen = amountSen - spentSen
  const caption = [
    hasBar ? toneText[tone] : null,
    progress
      ? `day ${progress.day} of ${progress.of} · ${progress.left} day${progress.left === 1 ? '' : 's'} left`
      : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <section
      aria-label="Spent this cycle"
      className="flex flex-col gap-3 rounded-xl border p-4"
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="text-base font-semibold text-foreground">
          Spent this cycle
        </span>
        <CyclePicker data={data} />
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-3xl leading-tight font-bold tracking-tight tabular-nums">
            {formatRinggit(spentSen)}
          </p>
          <p className="text-sm text-muted-foreground">
            {hasBar
              ? `spent of ${formatRinggit(amountSen)}`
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
            {Math.round((spentSen / amountSen) * 100)}%
          </p>
        )}
      </div>

      <div className="relative py-1">
        <div
          className="flex h-3 overflow-hidden rounded-full bg-muted"
          role={hasBar ? 'img' : undefined}
          aria-label={
            hasBar
              ? `${Math.round(spentShare * 100)}% of the cycle amount spent${pace !== null ? `, ${Math.round(pace * 100)}% of the cycle gone` : ''}`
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
        <span>
          {hasBar
            ? caption
            : 'Add income, or set an amount for each cycle in Settings, to see the bar.'}
        </span>
        {committedSen > 0 && (
          <span className="shrink-0">
            {formatRinggit(committedSen)} to confirm
          </span>
        )}
      </div>

      {hasBar && (
        <dl className="grid grid-cols-2 gap-3 border-t pt-3">
          <div>
            <dt className="text-xs text-muted-foreground">
              {data.amountFrom === 'setting' ? 'Cycle amount' : 'Income'}
            </dt>
            <dd className="font-semibold tabular-nums">
              {formatRinggit(amountSen)}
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

/** "November ▾": a menu of every cycle; the newest needs no search param. */
function CyclePicker({ data }: { data: SpentCardData }) {
  const label = (c: Cycle) => cycleLabel(c, data.cycleStartDay, data.todayKey)
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Choose a cycle, showing ${label(data.cycle)}`}
        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[13px] font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {label(data.cycle)}
        <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={4} align="end" className="z-50">
          <Menu.Popup className={cn(popupClass, 'max-h-72 min-w-44')}>
            {data.cycles.map((c, index) => (
              <Menu.LinkItem
                key={c.start}
                closeOnClick
                render={
                  <Link to="/" search={index === 0 ? {} : { cycle: c.start }} />
                }
                className={popupItemClass}
              >
                {label(c)}
                {c.start === data.cycle.start && (
                  <Check aria-label="Showing" className="size-4" />
                )}
              </Menu.LinkItem>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
