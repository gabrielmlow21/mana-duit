import { Link } from '@tanstack/react-router'
import type { Transaction } from '#/lib/transactions.functions'
import { formatDayHeading, formatTime, toDateKey } from '#/lib/dates'
import { formatRinggit } from '#/lib/money'
import { cn } from '#/lib/utils'

/**
 * One entry in a list: emoji, title, details and amount; opens the editor.
 * Pass `todayKey` in lists without day headings to show the day too.
 */
export function TransactionRow({
  transaction: t,
  todayKey,
}: {
  transaction: Transaction
  todayKey?: string
}) {
  const isPaidBack = t.kind === 'paid_back'
  const title = t.note ?? t.category.name
  const details = [
    t.note ? t.category.name : null,
    todayKey
      ? `${formatDayHeading(toDateKey(t.occurredAt), todayKey)}, ${formatTime(t.occurredAt)}`
      : formatTime(t.occurredAt),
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
