import { useId } from 'react'
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import { Check } from 'lucide-react'

/** A checkbox with its label beside it ("Repeat"). */
export function CheckboxLabel({
  checked,
  onCheckedChange,
  children,
}: {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  children: React.ReactNode
}) {
  const labelId = useId()
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
      <BaseCheckbox.Root
        aria-labelledby={labelId}
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next)}
        className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-input bg-background shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:bg-input/30"
      >
        <BaseCheckbox.Indicator>
          <Check className="size-3.5" strokeWidth={3} />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      <span id={labelId}>{children}</span>
    </label>
  )
}
