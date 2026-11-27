import { Link, createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { rulesQuery } from '#/lib/recurring.functions'
import type { Rule } from '#/lib/recurring.functions'
import { toDateKey } from '#/lib/dates'
import { isIncomeKind } from '#/lib/entries.schema'
import { RuleRow } from '#/components/entry-row'
import {
  EmptyState,
  ListGroup,
  PageHeader,
  SectionTitle,
} from '#/components/page-header'
import { Hint } from '#/components/ui/field'

export const Route = createFileRoute('/_app/recurring/')({
  head: () => ({ meta: [{ title: 'Recurring · Mana Duit?' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(rulesQuery),
  component: RecurringPage,
})

function RecurringPage() {
  const { data: rules } = useSuspenseQuery(rulesQuery)
  const todayKey = toDateKey(Date.now())
  const moneyIn = rules.filter((r) => isIncomeKind(r.kind))
  const moneyOut = rules.filter((r) => !isIncomeKind(r.kind))

  return (
    <>
      <PageHeader
        title="Recurring"
        description="Anything you set to repeat on Add. Each one appears as “To confirm” on its day."
      />
      {rules.length === 0 ? (
        <EmptyState>
          <p>Nothing repeats yet.</p>
          <p>
            On{' '}
            <Link to="/add" className="font-medium text-foreground underline">
              Add
            </Link>
            , tick “Repeat” next to the date.
          </p>
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-6">
          <RuleSection title="Money in" rules={moneyIn} todayKey={todayKey} />
          <RuleSection title="Money out" rules={moneyOut} todayKey={todayKey} />
          <Hint className="-mt-3 px-1">
            To add one, use Add and set “Repeat”.
          </Hint>
        </div>
      )}
    </>
  )
}

function RuleSection({
  title,
  rules,
  todayKey,
}: {
  title: string
  rules: Array<Rule>
  todayKey: string
}) {
  if (rules.length === 0) return null
  return (
    <section aria-label={title}>
      <SectionTitle>{title}</SectionTitle>
      <ListGroup>
        {rules.map((rule) => (
          <li key={rule.id}>
            <RuleRow rule={rule} todayKey={todayKey} />
          </li>
        ))}
      </ListGroup>
    </section>
  )
}
