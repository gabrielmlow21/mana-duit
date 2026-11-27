import { Select as BaseSelect } from '@base-ui/react/select'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '#/lib/utils'

/** The look of every dropdown-like control (When, How often, Cycle day). */
export const selectTriggerClass =
  'flex h-10 cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-2.5 text-left text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 dark:bg-input/30 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground'

export const popupClass =
  'max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg outline-none'

export const popupItemClass =
  'flex h-8 cursor-pointer items-center justify-between gap-3 rounded-sm px-2 text-sm outline-none select-none data-highlighted:bg-accent data-selected:bg-accent'

export function Select<T extends string | number>({
  value,
  onValueChange,
  items,
  label,
  disabled,
  className,
}: {
  value: T
  onValueChange: (value: T) => void
  items: Array<{ value: T; label: string }>
  /** Read by screen readers (the visible label sits elsewhere). */
  label: string
  disabled?: boolean
  className?: string
}) {
  return (
    <BaseSelect.Root
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next)
      }}
      disabled={disabled}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={cn(selectTriggerClass, className)}
      >
        <BaseSelect.Value className="min-w-0 flex-1 truncate" />
        <ChevronDown aria-hidden />
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          sideOffset={4}
          align="start"
          alignItemWithTrigger={false}
          className="z-50"
        >
          <BaseSelect.Popup className={popupClass}>
            <BaseSelect.List>
              {items.map((item) => (
                <BaseSelect.Item
                  key={String(item.value)}
                  value={item.value}
                  className={popupItemClass}
                >
                  <BaseSelect.ItemText>{item.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator>
                    <Check className="size-4" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
}
