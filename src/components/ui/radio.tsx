import { useId } from 'react'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'

/**
 * Stacked options in one bordered box; the picked row is shaded. Each option
 * can carry an extra control on its right (the cycle's start day).
 */
export function RadioCards<T extends string>({
  value,
  onValueChange,
  options,
  label,
}: {
  value: T
  onValueChange: (value: T) => void
  options: Array<{
    value: T
    title: string
    description: string
    extra?: React.ReactNode
  }>
  label: string
}) {
  const id = useId()
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(next)}
      className="flex flex-col overflow-hidden rounded-lg border"
    >
      {options.map((o) => (
        <div
          key={o.value}
          className="flex items-start gap-2.5 p-3 not-first:border-t has-data-checked:bg-accent"
        >
          <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
            <Radio.Root
              value={o.value}
              aria-labelledby={`${id}-${o.value}`}
              aria-describedby={`${id}-${o.value}-hint`}
              className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-input bg-background outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary"
            >
              <Radio.Indicator className="size-1.5 rounded-full bg-primary-foreground" />
            </Radio.Root>
            <span className="min-w-0">
              <b id={`${id}-${o.value}`} className="block text-sm font-medium">
                {o.title}
              </b>
              <small
                id={`${id}-${o.value}-hint`}
                className="block text-xs text-muted-foreground"
              >
                {o.description}
              </small>
            </span>
          </label>
          {o.extra}
        </div>
      ))}
    </RadioGroup>
  )
}
