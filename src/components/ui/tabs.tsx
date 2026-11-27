import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import { cn } from '#/lib/utils'

/** Underlined tabs across the full width (Spent / Received on Add). */
export function UnderlineTabs<T extends string>({
  value,
  onValueChange,
  options,
  label,
  className,
}: {
  value: T
  onValueChange: (value: T) => void
  options: Array<{ value: T; label: string; icon?: React.ReactNode }>
  label: string
  className?: string
}) {
  return (
    <BaseTabs.Root
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
    >
      <BaseTabs.List
        aria-label={label}
        className={cn('grid grid-cols-2 border-b', className)}
      >
        {options.map((o) => (
          <BaseTabs.Tab
            key={o.value}
            value={o.value}
            className="-mb-px flex h-11 cursor-pointer items-center justify-center gap-1.5 border-b-2 border-transparent text-[15px] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-active:border-foreground data-active:font-semibold data-active:text-foreground [&_svg]:size-[18px]"
          >
            {o.icon}
            {o.label}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
    </BaseTabs.Root>
  )
}
