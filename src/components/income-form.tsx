import { useState } from 'react'
import type { ReactNode } from 'react'
import { toIncomeInput } from '#/lib/income-form'
import type { IncomeFormValues } from '#/lib/income-form'
import type { IncomeInput } from '#/lib/incomes.schema'
import { cn } from '#/lib/utils'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'

type Props = {
  values: IncomeFormValues
  onChange: (values: IncomeFormValues) => void
  onSubmit: (input: IncomeInput) => void
  todayKey: string
  isSubmitting: boolean
  submitLabel: string
  /** A save error from the server. */
  serverError?: string | null
  secondaryAction?: ReactNode
}

/** Add/edit form for one income entry. */
export function IncomeForm({
  values,
  onChange,
  onSubmit,
  todayKey,
  isSubmitting,
  submitLabel,
  serverError,
  secondaryAction,
}: Props) {
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<IncomeFormValues>) => {
    setError(null)
    onChange({ ...values, ...patch })
  }

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (isSubmitting) return
        const result = toIncomeInput(values, todayKey)
        if (result.ok) onSubmit(result.input)
        else setError(result.error)
      }}
    >
      <div className="space-y-2">
        <TypeSwitch type={values.type} onChange={(type) => set({ type })} />
        <p className="text-xs text-muted-foreground">
          {values.type === 'salary'
            ? 'A salary starts a new pay cycle on the day it arrives.'
            : 'Bonus or side income: adds to that cycle’s income.'}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="income-amount">Amount</Label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg text-muted-foreground">
            RM
          </span>
          <Input
            id="income-amount"
            inputMode="decimal"
            autoComplete="off"
            value={values.amount}
            onChange={(e) => set({ amount: e.target.value })}
            placeholder="0.00"
            className="h-12 pl-12 text-lg font-semibold tabular-nums md:text-lg"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="income-date">Received on</Label>
        <Input
          id="income-date"
          type="date"
          max={todayKey}
          value={values.receivedOn}
          onChange={(e) => set({ receivedOn: e.target.value })}
          className="h-10 w-auto min-w-40"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="income-note">Note</Label>
        <Input
          id="income-note"
          value={values.note}
          onChange={(e) => set({ note: e.target.value })}
          placeholder={
            values.type === 'salary'
              ? 'Optional, e.g. November salary'
              : 'Optional, e.g. Year-end bonus'
          }
          maxLength={200}
          className="h-10"
        />
      </div>

      {(error ?? serverError) && (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error ?? `Couldn't save: ${serverError}`}
        </p>
      )}

      <div className="flex gap-2">
        {secondaryAction}
        <Button
          type="submit"
          size="lg"
          className="h-12 flex-1"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}

function TypeSwitch({
  type,
  onChange,
}: {
  type: IncomeFormValues['type']
  onChange: (type: IncomeFormValues['type']) => void
}) {
  const options = [
    { value: 'salary', label: 'Salary' },
    { value: 'other', label: 'Other income' },
  ] as const
  return (
    <div
      role="radiogroup"
      aria-label="Type"
      className="inline-flex rounded-lg bg-muted p-1 text-sm"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={type === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-md px-3 py-1.5 font-medium whitespace-nowrap text-muted-foreground transition-colors',
            type === o.value && 'bg-background text-foreground shadow-sm',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
