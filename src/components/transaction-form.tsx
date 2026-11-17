import { useEffect, useRef, useState } from 'react'
import { CalendarClock, Delete, ListPlus, Minus, Plus, X } from 'lucide-react'
import { keyFromKeyboard, pressKey } from '#/lib/keypad'
import type { KeypadKey } from '#/lib/keypad'
import {
  formatDayHeading,
  formatTime,
  fromDateTimeInput,
  toDateKey,
} from '#/lib/dates'
import { formatRinggit, parseRinggit } from '#/lib/money'
import {
  itemsTotalSen,
  newItemDraft,
  toTransactionInput,
} from '#/lib/transaction-form'
import type { FormValues, ItemDraft } from '#/lib/transaction-form'
import type { TransactionInput } from '#/lib/transactions.schema'
import type { Category } from '#/lib/categories.functions'
import { cn } from '#/lib/utils'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'

type Props = {
  categories: Array<Category>
  values: FormValues
  onChange: (values: FormValues) => void
  onSubmit: (input: TransactionInput) => void
  isSubmitting: boolean
  submitLabel: string
  /** Shown above the form, e.g. "Saved" or a server error. */
  banner?: React.ReactNode
  /** Extra buttons beside Save, e.g. Delete on the edit page. */
  secondaryAction?: React.ReactNode
}

/**
 * The Add and Edit form: amount keypad first, then category, with note, date,
 * paid-back switch and items all optional.
 */
export function TransactionForm({
  categories,
  values,
  onChange,
  onSubmit,
  isSubmitting,
  submitLabel,
  banner,
  secondaryAction,
}: Props) {
  const [error, setError] = useState<string | null>(null)
  const [showItems, setShowItems] = useState(values.items.length > 0)
  // On Edit the existing amount starts "selected": the first key replaces it.
  const [amountSelected, setAmountSelected] = useState(values.amount !== '')
  const set = (patch: Partial<FormValues>) => {
    setError(null)
    onChange({ ...values, ...patch })
  }

  function submit() {
    if (isSubmitting) return
    const result = toTransactionInput(values)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onSubmit(result.input)
  }

  function press(key: KeypadKey) {
    setAmountSelected(false)
    set({ amount: pressKey(amountSelected ? '' : values.amount, key) })
  }

  // Desktop: type the amount on the keyboard unless a text field has focus.
  const latest = useRef({ press, submit })
  latest.current = { press, submit }
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target instanceof Element ? e.target : null
      // Leave typing in text fields alone.
      if (target?.closest('input, textarea, select, [contenteditable]')) return
      if (e.key === 'Enter') {
        // Enter on a focused button or link should still press that control.
        if (target?.closest('button, a')) return
        e.preventDefault()
        latest.current.submit()
        return
      }
      const key = keyFromKeyboard(e.key)
      if (!key) return
      e.preventDefault()
      latest.current.press(key)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const isPaidBack = values.kind === 'paid_back'

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      {banner}

      <KindSwitch kind={values.kind} onChange={(kind) => set({ kind })} />

      <div className="flex flex-col items-center gap-1">
        <AmountDisplay
          amount={values.amount}
          isPaidBack={isPaidBack}
          isSelected={amountSelected}
        />
        <WhenPicker when={values.when} onChange={(when) => set({ when })} />
      </div>

      <CategoryGrid
        categories={categories}
        selectedId={values.categoryId}
        onSelect={(categoryId) => set({ categoryId })}
        hint={isPaidBack ? 'Paid back for which spending?' : undefined}
      />

      <Keypad onPress={press} />

      <div className="flex gap-2">
        <Input
          value={values.note}
          onChange={(e) => set({ note: e.target.value })}
          placeholder="Note (optional)"
          aria-label="Note"
          maxLength={200}
          enterKeyHint="done"
          className="h-10"
        />
        <Button
          type="button"
          variant={showItems ? 'secondary' : 'outline'}
          className="h-10"
          onClick={() => {
            if (!showItems && values.items.length === 0) {
              set({ items: [newItemDraft()] })
            }
            setShowItems(!showItems)
          }}
          aria-expanded={showItems}
        >
          <ListPlus />
          Items{values.items.length > 0 ? ` (${values.items.length})` : ''}
        </Button>
      </div>

      {showItems && (
        <ItemsEditor
          items={values.items}
          totalSen={parseRinggit(values.amount)}
          onChange={(items) => set({ items })}
        />
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        {secondaryAction}
        <Button
          type="submit"
          size="lg"
          className="h-12 flex-1 text-base"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}

function KindSwitch({
  kind,
  onChange,
}: {
  kind: FormValues['kind']
  onChange: (kind: FormValues['kind']) => void
}) {
  const options = [
    { value: 'expense', label: 'Spent' },
    { value: 'paid_back', label: '↩ Paid back' },
  ] as const
  return (
    <div
      role="radiogroup"
      aria-label="Type"
      className="inline-flex self-start rounded-lg bg-muted p-1 text-sm"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={kind === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-md px-3 py-1.5 font-medium whitespace-nowrap text-muted-foreground transition-colors',
            kind === o.value && 'bg-background text-foreground shadow-sm',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function WhenPicker({
  when,
  onChange,
}: {
  when: string | null
  onChange: (when: string | null) => void
}) {
  const ms = when === null ? null : fromDateTimeInput(when)
  const label =
    ms === null
      ? 'Now'
      : `${formatDayHeading(toDateKey(ms), toDateKey(Date.now()))}, ${formatTime(ms)}`

  // A compact label with the phone's own date picker laid invisibly on top.
  return (
    <div className="flex min-w-0 items-center">
      <label className="relative inline-flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground focus-within:ring-[3px] focus-within:ring-ring/50 hover:bg-accent">
        <CalendarClock className="size-4 shrink-0" />
        <span className="truncate">{label}</span>
        <input
          type="datetime-local"
          aria-label="Date and time"
          value={when ?? ''}
          onChange={(e) => onChange(e.target.value || null)}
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
      {when !== null && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Use now instead"
          onClick={() => onChange(null)}
        >
          <X />
        </Button>
      )}
    </div>
  )
}

function AmountDisplay({
  amount,
  isPaidBack,
  isSelected,
}: {
  amount: string
  isPaidBack: boolean
  isSelected: boolean
}) {
  return (
    <output
      aria-live="polite"
      aria-label="Amount"
      className={cn(
        'flex items-baseline justify-center gap-1 py-1 font-semibold tabular-nums',
        isPaidBack && 'text-pace-ok',
      )}
    >
      <span className="text-xl text-muted-foreground">
        {isPaidBack ? '+RM' : 'RM'}
      </span>
      <span
        className={cn(
          'rounded-md px-1 text-5xl tracking-tight',
          !amount && 'text-muted-foreground/50',
          isSelected && 'bg-primary/15',
        )}
      >
        {amount || '0'}
      </span>
    </output>
  )
}

function CategoryGrid({
  categories,
  selectedId,
  onSelect,
  hint,
}: {
  categories: Array<Category>
  selectedId: string | null
  onSelect: (id: string) => void
  hint?: string
}) {
  return (
    <fieldset className="space-y-2">
      {/* Always shown, so switching to Paid back doesn't move the keypad. */}
      <legend className="text-xs text-muted-foreground">
        {hint ?? 'Category'}
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={selectedId === c.id}
            onClick={() => onSelect(c.id)}
            className={cn(
              'flex min-h-11 items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs leading-tight font-medium transition-colors',
              selectedId === c.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'hover:bg-accent',
            )}
          >
            <span aria-hidden className="text-base">
              {c.emoji}
            </span>
            <span className="line-clamp-2">{c.name}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

const KEYS: Array<KeypadKey> = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '.',
  '0',
  'backspace',
]

function Keypad({ onPress }: { onPress: (key: KeypadKey) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Keypad">
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => onPress(key)}
          aria-label={key === 'backspace' ? 'Delete last digit' : key}
          className="flex h-11 items-center justify-center rounded-lg bg-muted text-xl font-medium tabular-nums transition-colors select-none hover:bg-accent active:bg-accent"
        >
          {key === 'backspace' ? <Delete className="size-5" /> : key}
        </button>
      ))}
    </div>
  )
}

function ItemsEditor({
  items,
  totalSen,
  onChange,
}: {
  items: Array<ItemDraft>
  totalSen: number | null
  onChange: (items: Array<ItemDraft>) => void
}) {
  const update = (key: string, patch: Partial<ItemDraft>) =>
    onChange(items.map((i) => (i.key === key ? { ...i, ...patch } : i)))
  const itemsSen = itemsTotalSen(items)

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="grid grid-cols-[1fr_3.5rem_5.5rem_2rem] gap-2 text-xs text-muted-foreground">
        <span>Item</span>
        <span>Qty</span>
        <span>Total (RM)</span>
      </div>
      {items.map((item, index) => (
        <div
          key={item.key}
          className="grid grid-cols-[1fr_3.5rem_5.5rem_2rem] items-center gap-2"
        >
          <Input
            value={item.name}
            onChange={(e) => update(item.key, { name: e.target.value })}
            placeholder="e.g. Teh ais"
            aria-label={`Item ${index + 1} name`}
            maxLength={100}
          />
          <Input
            value={item.qty}
            onChange={(e) => update(item.key, { qty: e.target.value })}
            inputMode="numeric"
            aria-label={`Item ${index + 1} quantity`}
          />
          <Input
            value={item.amount}
            onChange={(e) => update(item.key, { amount: e.target.value })}
            inputMode="decimal"
            placeholder="0.00"
            aria-label={`Item ${index + 1} total`}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove item ${index + 1}`}
            onClick={() => onChange(items.filter((i) => i.key !== item.key))}
          >
            <Minus />
          </Button>
        </div>
      ))}
      <div className="flex items-center justify-between gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange([...items, newItemDraft()])}
        >
          <Plus />
          Add item
        </Button>
        {itemsSen > 0 && (
          <span
            className={cn(
              'text-xs tabular-nums',
              totalSen !== null && itemsSen !== totalSen
                ? 'text-pace-warn'
                : 'text-muted-foreground',
            )}
          >
            Items: {formatRinggit(itemsSen)}
            {totalSen !== null &&
              itemsSen !== totalSen &&
              ` of ${formatRinggit(totalSen)}`}
          </span>
        )}
      </div>
    </div>
  )
}
