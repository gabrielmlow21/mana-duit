import { formatWeekdayDate } from '#/lib/dates'
import { formatRinggit } from '#/lib/money'
import { chartLabel } from '#/lib/spending'
import type { MonthChart } from '#/lib/spending'
import { cn } from '#/lib/utils'

// Height of the bar area inside the 160px chart (8px top padding, 20px labels).
const BAR_AREA_PX = 132
const LABEL_PX = 20

/**
 * One soft-blue bar per day (taller = more spent), a dashed average line, a
 * tooltip on hover, and click to list that day. The picked day stays full
 * blue while the others fade.
 */
export function SpendingChart({
  title,
  total,
  chart,
  todayKey,
  pickedDay,
  onPick,
  previous,
  next,
}: {
  title: string
  total: string
  chart: MonthChart
  todayKey: string
  pickedDay: string | null
  onPick: (key: string) => void
  /** The ‹ and › buttons (links to the other months). */
  previous: React.ReactNode
  next: React.ReactNode
}) {
  const last = chart.days.at(-1)?.key ?? ''
  const avgBottom = LABEL_PX + (chart.averageSen / chart.maxSen) * BAR_AREA_PX
  const hasPick = pickedDay !== null

  return (
    <section
      aria-label="Spending by day"
      className="mb-4 flex flex-col gap-2 rounded-xl border p-4"
    >
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center gap-1">
          {previous}
          <h2 className="mx-1 text-sm font-medium">{title}</h2>
          {next}
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {total}
        </span>
      </div>

      <div
        className="relative grid h-40 items-end gap-0.5 pt-2 sm:gap-1"
        style={{ gridTemplateColumns: `repeat(${chart.days.length}, 1fr)` }}
      >
        {chart.averageSen > 0 && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-[1] border-t border-dashed border-chart"
            style={{ bottom: `${avgBottom}px` }}
          >
            <span className="absolute -top-[18px] right-0 bg-background pl-1 text-[11px] leading-4 text-muted-foreground">
              avg {formatRinggit(chart.averageSen).replace(/\.\d\d$/, '')}/day
            </span>
          </span>
        )}
        {chart.days.map((day, index) => {
          const label = chartLabel(day.key, todayKey, last)
          const height = `${(day.spentSen / chart.maxSen) * 100}%`
          if (day.future) {
            return (
              <span key={day.key} aria-hidden className="flex h-full flex-col">
                <span className="flex-1 rounded-[4px] border border-dashed" />
                <span className="h-5 pt-1 text-center text-[11px] leading-4 text-muted-foreground">
                  {label}
                </span>
              </span>
            )
          }
          const picked = day.key === pickedDay
          const tip = `${formatWeekdayDate(day.key)} · ${day.spentSen > 0 ? formatRinggit(day.spentSen) : 'Nothing spent'}`
          return (
            <button
              key={day.key}
              type="button"
              data-tip={tip}
              data-edge={
                index < 3
                  ? 'start'
                  : index > chart.days.length - 4
                    ? 'end'
                    : undefined
              }
              aria-label={tip}
              aria-pressed={picked}
              onClick={() => onPick(day.key)}
              className="chart-col group relative flex h-full cursor-pointer flex-col justify-end outline-none"
            >
              <span
                className={cn(
                  'flex flex-1 items-end rounded-[4px] group-hover:bg-accent group-focus-visible:ring-2 group-focus-visible:ring-ring/50',
                  picked && 'bg-accent',
                )}
              >
                <i
                  className={cn(
                    'block w-full rounded-t-[4px] rounded-b-[2px] bg-chart-soft group-hover:bg-chart',
                    picked && 'bg-chart',
                    hasPick && !picked && 'opacity-35',
                  )}
                  style={{ height }}
                />
              </span>
              <span
                className={cn(
                  'h-5 pt-1 text-center text-[11px] leading-4 text-muted-foreground tabular-nums',
                  picked && 'font-bold text-foreground',
                )}
              >
                {label}
              </span>
            </button>
          )
        })}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Each bar is one day. Hover for the amount; click to list that day.
      </p>
    </section>
  )
}
