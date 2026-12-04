import { useEffect, useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input as BaseInput } from '@base-ui/react/input'
import { ArrowDown, ArrowUp, Calendar, ChevronDown } from 'lucide-react'
import {
  formatWhen,
  fromDateTimeInput,
  toDateKey,
  toDateTimeInput,
} from '#/lib/dates'
import { senToInput } from '#/lib/money'
import { autoDecimal } from '#/components/ui/auto-decimal'
import { REPEAT_UNITS, unitLabel } from '#/lib/recurrence'
import {
  entryFormSchema,
  kindOf,
  repeatHint,
  toEntryInput,
} from '#/lib/entry-form'
import type { EntryFormValues, Frequency } from '#/lib/entry-form'
import { isIncomeKind } from '#/lib/entries.schema'
import type { EntryInput } from '#/lib/entries.schema'
import type { Category } from '#/lib/categories.functions'
import { cn } from '#/lib/utils'
import { ChoiceGrid } from '#/components/ui/choice-grid'
import { CheckboxLabel } from '#/components/ui/checkbox'
import { Field, Fieldset, Hint } from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import { Select, selectTriggerClass } from '#/components/ui/select'
import { UnderlineTabs } from '#/components/ui/tabs'

const fromChoices = [
  { value: 'salary', label: 'Salary', emoji: '💼' },
  { value: 'other', label: 'Other income', emoji: '🎁' },
  { value: 'refund', label: 'Refund', emoji: '↩️' },
]

const frequencies: Array<{ value: Frequency; label: string }> = [
  { value: 'week', label: 'Every week' },
  { value: 'month', label: 'Every month' },
  { value: 'year', label: 'Every year' },
  { value: 'custom', label: 'Custom…' },
]

export type RepeatMode =
  /** Add, and entries that don't repeat yet: a Repeat tick. */
  | { type: 'optional' }
  /** A repeating rule: always repeats, so only "how often" shows. */
  | { type: 'always' }
  /** An entry posted by a rule: say so, and link to the rule. */
  | { type: 'locked'; note: React.ReactNode }

type Props = {
  label: string
  categories: Array<Category>
  defaultValues: EntryFormValues
  onSubmit: (input: EntryInput, values: EntryFormValues) => void
  /** Called on every change (Add keeps a draft). */
  onValuesChange?: (values: EntryFormValues) => void
  /** Pre-fills a new salary's amount. */
  lastSalarySen?: number | null
  repeatMode: RepeatMode
  /** A server error, shown above the buttons. */
  error?: string | null
  autoFocusAmount?: boolean
  /** The buttons at the end (one of them type="submit"). */
  footer: React.ReactNode
}

/**
 * Add and Edit entry: Spent / Received tabs, the amount, the category (or
 * where money came from), a note, and When with an optional repeat.
 */
export function EntryForm({
  label,
  categories,
  defaultValues,
  onSubmit,
  onValuesChange,
  lastSalarySen,
  repeatMode,
  error,
  autoFocusAmount,
  footer,
}: Props) {
  // A repeating rule's next date is usually ahead, salary included.
  const allowFuture = repeatMode.type === 'always'
  const schema = useMemo(
    () => entryFormSchema(Date.now, { allowFutureIncome: allowFuture }),
    [allowFuture],
  )
  const form = useForm<EntryFormValues>({
    defaultValues,
    resolver: zodResolver(schema),
  })
  const { control, register, handleSubmit, setValue, getValues, formState } =
    form
  const errors = formState.errors
  const values = useWatch({ control }) as EntryFormValues
  const kind = kindOf(values)
  const moneyIn = values.direction === 'received'
  const isIncome = kind !== null && isIncomeKind(kind)
  const now = Date.now()

  useEffect(() => {
    if (!onValuesChange) return
    const subscription = form.watch((next) =>
      onValuesChange(next as EntryFormValues),
    )
    return () => subscription.unsubscribe()
  }, [form, onValuesChange])

  // A new salary starts at the last salary's amount.
  useEffect(() => {
    if (
      values.from === 'salary' &&
      lastSalarySen &&
      getValues('amount') === ''
    ) {
      setValue('amount', senToInput(lastSalarySen))
    }
  }, [values.from, lastSalarySen, getValues, setValue])

  const repeats = repeatMode.type === 'always' || values.repeat
  const hint = repeatHint({ ...values, repeat: repeats }, now, {
    forRule: allowFuture,
  })

  return (
    <form
      aria-label={label}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((checked) => {
        const input = toEntryInput({ ...checked, repeat: repeats }, Date.now())
        if (input) onSubmit(input, checked)
      })}
    >
      <Controller
        control={control}
        name="direction"
        render={({ field }) => (
          <UnderlineTabs
            label="Spent or received"
            value={field.value}
            onValueChange={(direction) => {
              field.onChange(direction)
              if (direction === 'spent') setValue('from', null)
            }}
            options={[
              { value: 'spent', label: 'Spent', icon: <ArrowUp /> },
              { value: 'received', label: 'Received', icon: <ArrowDown /> },
            ]}
          />
        )}
      />

      <div className="flex flex-col gap-2">
        <label
          className={cn(
            'flex w-full cursor-text items-baseline justify-center gap-1 rounded-md border border-input px-3 py-2 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
            errors.amount && 'border-destructive',
          )}
        >
          <span
            className={cn(
              'text-2xl font-semibold',
              moneyIn ? 'text-pace-ok' : 'text-muted-foreground',
            )}
          >
            {moneyIn ? '+RM' : 'RM'}
          </span>
          <BaseInput
            {...autoDecimal(register('amount'))}
            enterKeyHint="done"
            autoComplete="off"
            aria-label="Amount"
            aria-invalid={Boolean(errors.amount)}
            placeholder="0.00"
            autoFocus={autoFocusAmount}
            className={cn(
              'max-w-full min-w-[4ch] bg-transparent text-5xl leading-[72px] font-semibold tracking-tight tabular-nums [field-sizing:content] outline-none placeholder:text-muted-foreground sm:text-6xl',
              moneyIn && 'text-pace-ok',
            )}
          />
        </label>
        {errors.amount && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {errors.amount.message}
          </p>
        )}
      </div>

      {moneyIn && (
        <Fieldset legend="From" error={errors.from?.message}>
          <Controller
            control={control}
            name="from"
            render={({ field }) => (
              <ChoiceGrid
                label="From"
                tone="in"
                choices={fromChoices}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
          {values.from === 'salary' && (
            <Hint>
              Salary counts as income in the cycle it arrives in. The amount
              starts as your last salary. Set to repeat, next month’s salary
              shows as “To confirm” on the day.
            </Hint>
          )}
        </Fieldset>
      )}

      {(kind === 'expense' || kind === 'paid_back') && (
        <Fieldset
          legend={
            kind === 'paid_back' ? 'Refund for which spending?' : 'Category'
          }
          error={errors.categoryId?.message}
        >
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <ChoiceGrid
                label="Category"
                choices={categories.map((c) => ({
                  value: c.id,
                  label: c.name,
                  emoji: c.emoji,
                }))}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        </Fieldset>
      )}

      <Field label="Note" error={errors.note?.message}>
        <Input
          {...register('note')}
          className="h-10"
          maxLength={200}
          enterKeyHint="done"
          placeholder={
            values.from === 'salary'
              ? 'Optional, e.g. November salary'
              : 'Optional, e.g. lunch with team'
          }
        />
      </Field>

      <Fieldset
        legend="When"
        error={errors.when?.message ?? errors.customEvery?.message}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Controller
            control={control}
            name="when"
            render={({ field }) => (
              <WhenPicker
                value={field.value}
                onChange={field.onChange}
                dateOnly={isIncome || allowFuture}
                allowFuture={allowFuture}
                now={now}
              />
            )}
          />
          {repeatMode.type === 'optional' && (
            <Controller
              control={control}
              name="repeat"
              render={({ field }) => (
                <CheckboxLabel
                  checked={field.value}
                  onCheckedChange={field.onChange}
                >
                  Repeat
                </CheckboxLabel>
              )}
            />
          )}
          {repeatMode.type === 'locked' && (
            <span className="text-sm text-muted-foreground">
              {repeatMode.note}
            </span>
          )}
          {repeats && repeatMode.type !== 'locked' && (
            <Controller
              control={control}
              name="frequency"
              render={({ field }) => (
                <Select
                  label="How often"
                  className="w-40"
                  value={field.value}
                  onValueChange={field.onChange}
                  items={frequencies}
                />
              )}
            />
          )}
          {repeats &&
            repeatMode.type !== 'locked' &&
            values.frequency === 'custom' && (
              <span className="inline-flex items-center gap-2 text-sm">
                every
                <Input
                  {...register('customEvery')}
                  inputMode="numeric"
                  aria-label="Number"
                  aria-invalid={Boolean(errors.customEvery)}
                  className="h-10 w-14 text-center"
                />
                <Controller
                  control={control}
                  name="customUnit"
                  render={({ field }) => (
                    <Select
                      label="Unit"
                      className="w-30"
                      value={field.value}
                      onValueChange={field.onChange}
                      items={REPEAT_UNITS.map((unit) => ({
                        value: unit,
                        label: unitLabel(unit, values.customEvery !== '1'),
                      }))}
                    />
                  )}
                />
              </span>
            )}
        </div>
        {repeatMode.type !== 'locked' && hint && <Hint>{hint}</Hint>}
      </Fieldset>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        {footer}
      </div>
    </form>
  )
}

/**
 * "Today, 26 Nov ▾" with the phone's own date (and time) picker laid
 * invisibly on top. Income only takes a date.
 */
function WhenPicker({
  value,
  onChange,
  dateOnly,
  allowFuture,
  now,
}: {
  value: string | null
  onChange: (value: string | null) => void
  dateOnly: boolean
  allowFuture: boolean
  now: number
}) {
  const ms = value === null ? null : fromDateTimeInput(value)
  const current = value ?? toDateTimeInput(now)
  return (
    <label className={cn(selectTriggerClass, 'relative w-full sm:w-[220px]')}>
      <Calendar aria-hidden />
      <span className="min-w-0 flex-1 truncate">
        {formatWhen(ms, now, dateOnly)}
      </span>
      <ChevronDown aria-hidden />
      <input
        type={dateOnly ? 'date' : 'datetime-local'}
        aria-label={dateOnly ? 'Date' : 'Date and time'}
        value={dateOnly ? current.slice(0, 10) : current}
        max={dateOnly && !allowFuture ? toDateKey(now) : undefined}
        onChange={(e) => {
          const next = e.target.value
          if (!next) return onChange(null)
          // A date alone keeps the time already chosen (noon by default).
          onChange(dateOnly ? `${next}T${value?.slice(11) ?? '12:00'}` : next)
        }}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker()
          } catch {
            // Older browsers open the picker on tap anyway.
          }
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </label>
  )
}
