import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { categoryShares, formatPercent } from '#/lib/category-chart'
import type { CategoryShare } from '#/lib/category-chart'
import { formatRinggit } from '#/lib/money'
import { cn } from '#/lib/utils'

export type CategoryTotal = {
  id: string
  name: string
  emoji: string
  spentSen: number
}

const colour = (n: number) => `var(--category-${n})`

/**
 * The By category card: a donut of each category's share of the spending,
 * then the categories, largest first. A row's bar has its slice's colour, so
 * the list is the donut's legend. A slice or a row opens Spending filtered to
 * that category, on `month` when given (a past cycle).
 */
export function CategoryBreakdown({
  categories,
  month,
}: {
  categories: Array<CategoryTotal>
  /** "YYYY-MM" for Spending; absent means this month. */
  month?: string
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const shares = categoryShares(categories)
  const shareOf = new Map(shares.map((s) => [s.id, s]))
  const largest = Math.max(1, ...categories.map((c) => c.spentSen))

  return (
    <section
      aria-labelledby="by-category"
      className="flex flex-col gap-3 rounded-xl border p-4"
    >
      <h2 id="by-category" className="font-semibold">
        By category
      </h2>
      {categories.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nothing spent in this cycle yet.
        </p>
      ) : (
        <>
          {shares.length > 0 && (
            <CategoryDonut
              categories={categories}
              shares={shares}
              month={month}
              hoveredId={hoveredId}
              onHover={setHoveredId}
            />
          )}
          <ul className="-mx-2 divide-y">
            {categories.map((c) => {
              const share = shareOf.get(c.id)
              return (
                <li key={c.id}>
                  <Link
                    to="/transactions"
                    search={{ category: c.id, month }}
                    onMouseEnter={() => setHoveredId(c.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(c.id)}
                    onBlur={() => setHoveredId(null)}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-2 py-2.5 outline-none hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      hoveredId === c.id && 'bg-accent/50',
                    )}
                  >
                    <span aria-hidden className="text-lg">
                      {c.emoji}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex items-baseline gap-2 text-sm">
                        <span className="flex-1 truncate font-medium">
                          {c.name}
                        </span>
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
                        <span className="w-9 shrink-0 text-right text-xs font-medium text-muted-foreground tabular-nums">
                          {share ? formatPercent(share.percent) : ''}
                        </span>
                      </span>
                      <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full"
                          style={{
                            width: `${(Math.max(0, c.spentSen) / largest) * 100}%`,
                            backgroundColor: share
                              ? colour(share.colour)
                              : undefined,
                          }}
                        />
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

/** Space between slices, in degrees, when a slice is big enough to spare it. */
const GAP_DEGREES = 1.5
const RADIUS = 86
const THICKNESS = 28

function CategoryDonut({
  categories,
  shares,
  month,
  hoveredId,
  onHover,
}: {
  categories: Array<CategoryTotal>
  shares: Array<CategoryShare>
  month?: string
  hoveredId: string | null
  onHover: (id: string | null) => void
}) {
  const navigate = useNavigate()
  const byId = new Map(categories.map((c) => [c.id, c]))
  const totalSen = shares.reduce(
    (sum, s) => sum + (byId.get(s.id)?.spentSen ?? 0),
    0,
  )
  const hovered = shares.find((s) => s.id === hoveredId)
  const hoveredCategory = hovered ? byId.get(hovered.id) : undefined
  const label = `Spending by category: ${shares
    .map((s) => `${byId.get(s.id)?.name} ${formatPercent(s.percent)}`)
    .join(', ')}`

  return (
    <div className="relative mx-auto size-50">
      <svg
        viewBox="0 0 200 200"
        role="img"
        aria-label={label}
        className="size-full -rotate-90"
      >
        {shares.map((s) => {
          const gap =
            shares.length > 1 && s.sweep > GAP_DEGREES * 2 ? GAP_DEGREES : 0
          const length = s.sweep - gap
          return (
            <circle
              key={s.id}
              cx={100}
              cy={100}
              r={RADIUS}
              fill="none"
              stroke={colour(s.colour)}
              strokeWidth={THICKNESS}
              pathLength={360}
              strokeDasharray={`${length} ${360 - length}`}
              strokeDashoffset={-(s.start + gap / 2)}
              className="cursor-pointer transition-opacity"
              style={{
                opacity: hoveredId && hoveredId !== s.id ? 0.35 : 1,
              }}
              onMouseEnter={() => onHover(s.id)}
              onMouseLeave={() => onHover(null)}
              onClick={() =>
                void navigate({
                  to: '/transactions',
                  search: { category: s.id, month },
                })
              }
            />
          )
        })}
      </svg>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5"
      >
        <span className="text-xs text-muted-foreground">Spent</span>
        <span className="text-lg font-semibold tabular-nums">
          {formatRinggit(totalSen)}
        </span>
        <span className="text-xs text-muted-foreground">
          {shares.length} {shares.length === 1 ? 'category' : 'categories'}
        </span>
      </div>

      {hovered && hoveredCategory && (
        <SliceTooltip share={hovered} category={hoveredCategory} />
      )}
    </div>
  )
}

/** Name, amount and share beside the middle of the hovered slice. */
function SliceTooltip({
  share,
  category,
}: {
  share: CategoryShare
  category: CategoryTotal
}) {
  const middle = ((share.start + share.sweep / 2) * Math.PI) / 180
  const x = 50 + 50 * Math.sin(middle)
  const y = 50 - 50 * Math.cos(middle)
  const onRight = x >= 50
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-10 flex flex-col gap-0.5 rounded-lg bg-foreground px-3 py-2 whitespace-nowrap text-background shadow-md"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(${onRight ? '8px' : 'calc(-100% - 8px)'}, -50%)`,
      }}
    >
      <span className="text-xs font-medium">
        {category.emoji} {category.name}
      </span>
      <span className="text-sm font-semibold tabular-nums">
        {formatRinggit(category.spentSen)} · {formatPercent(share.percent)}
      </span>
    </div>
  )
}
