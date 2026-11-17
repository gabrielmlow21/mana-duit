import { Link } from '@tanstack/react-router'
import type { Income } from '#/lib/incomes.functions'
import { formatShortDate } from '#/lib/dates'
import { formatRinggit } from '#/lib/money'

export function IncomeRow({
  income,
  todayKey,
}: {
  income: Income
  todayKey: string
}) {
  const label = income.type === 'salary' ? 'Salary' : 'Other income'
  return (
    <Link
      to="/income/$id"
      params={{ id: income.id }}
      className="flex items-center gap-3 px-3 py-2.5 hover:bg-accent/50"
    >
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-lg"
      >
        {income.type === 'salary' ? '💼' : '💰'}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {income.note ?? label}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {[
            income.note ? label : null,
            formatShortDate(income.receivedOn, todayKey),
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </span>
      <span className="text-sm font-semibold text-pace-ok tabular-nums">
        +{formatRinggit(income.amountSen)}
      </span>
    </Link>
  )
}
