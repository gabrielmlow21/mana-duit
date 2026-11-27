import { Link } from '@tanstack/react-router'
import type { Entry } from '#/lib/entries.functions'
import type { Rule } from '#/lib/recurring.functions'
import {
  formatDayHeading,
  formatShortDate,
  formatTime,
  toDateKey,
} from '#/lib/dates'
import { formatRinggit } from '#/lib/money'
import { describeRepeat } from '#/lib/recurrence'
import { cn } from '#/lib/utils'
import type { EntryKind } from '#/lib/entries.schema'

const incomeLabel = { salary: 'Salary', other: 'Other income' } as const
const incomeEmoji = { salary: '💼', other: '🎁' } as const

function isMoneyIn(kind: EntryKind) {
  return kind !== 'expense'
}

function kindLabel(kind: EntryKind, categoryName: string | undefined) {
  return kind === 'salary' || kind === 'other'
    ? incomeLabel[kind]
    : (categoryName ?? '')
}

function emojiOf(kind: EntryKind, categoryEmoji: string | undefined) {
  return kind === 'salary' || kind === 'other'
    ? incomeEmoji[kind]
    : (categoryEmoji ?? '•')
}

function Row({
  emoji,
  title,
  details,
  amountSen,
  plus,
  pending,
}: {
  emoji: string
  title: string
  details: string
  amountSen: number
  plus: boolean
  pending?: boolean
}) {
  return (
    <>
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-lg"
      >
        {emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {details}
        </span>
      </span>
      <span className="flex flex-col items-end gap-0.5">
        <span
          className={cn(
            'text-sm font-semibold tabular-nums',
            plus && 'text-pace-ok',
          )}
        >
          {plus && '+'}
          {formatRinggit(amountSen)}
        </span>
        {pending && (
          <span className="rounded-xs bg-committed/30 px-1.5 text-[10px] leading-[15px] font-medium">
            To confirm
          </span>
        )}
      </span>
    </>
  )
}

const rowClass = 'flex items-center gap-3 px-3 py-2.5 hover:bg-accent/50'

/** One entry in a list: emoji, title, details and amount; opens the editor. */
export function EntryRow({
  entry,
  todayKey,
}: {
  entry: Entry
  todayKey: string
}) {
  const label = kindLabel(entry.kind, entry.category?.name)
  const day = formatDayHeading(toDateKey(entry.at), todayKey)
  const details = [
    entry.note ? label : null,
    entry.dateOnly ? day : `${day}, ${formatTime(entry.at)}`,
    entry.kind === 'paid_back' ? 'refund' : null,
  ]
    .filter(Boolean)
    .join(' · ')
  const row = (
    <Row
      emoji={emojiOf(entry.kind, entry.category?.emoji)}
      title={entry.note ?? label}
      details={details}
      amountSen={entry.amountSen}
      plus={isMoneyIn(entry.kind)}
      pending={entry.status === 'pending'}
    />
  )
  return entry.source === 'income' ? (
    <Link to="/income/$id" params={{ id: entry.id }} className={rowClass}>
      {row}
    </Link>
  ) : (
    <Link to="/transactions/$id" params={{ id: entry.id }} className={rowClass}>
      {row}
    </Link>
  )
}

/** A repeating rule on the Recurring page. */
export function RuleRow({ rule, todayKey }: { rule: Rule; todayKey: string }) {
  const label = kindLabel(rule.kind, rule.category?.name)
  const details = [
    rule.note ? label : null,
    `${describeRepeat(rule.repeat).toLowerCase()} · next ${formatShortDate(rule.nextDueOn, todayKey)}`,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <Link to="/recurring/$id" params={{ id: rule.id }} className={rowClass}>
      <Row
        emoji={emojiOf(rule.kind, rule.category?.emoji)}
        title={rule.note ?? label}
        details={capitalise(details)}
        amountSen={rule.amountSen}
        plus={isMoneyIn(rule.kind)}
      />
    </Link>
  )
}

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
