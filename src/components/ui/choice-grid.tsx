import { Toggle } from '@base-ui/react/toggle'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { cn } from '#/lib/utils'

export type Choice = { value: string; label: string; emoji: string }

/**
 * A grid of emoji buttons where one is picked (categories, or where money
 * came from). Picking the chosen one again keeps it picked.
 */
export function ChoiceGrid({
  choices,
  value,
  onValueChange,
  tone = 'default',
  label,
}: {
  choices: Array<Choice>
  value: string | null
  onValueChange: (value: string) => void
  /** "in" marks money coming in with a green border when picked. */
  tone?: 'default' | 'in'
  label?: string
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={value ? [value] : []}
      onValueChange={(next) => {
        const picked = next.at(0)
        if (picked) onValueChange(picked)
      }}
      className="grid grid-cols-3 gap-2"
    >
      {choices.map((c) => (
        <Toggle
          key={c.value}
          value={c.value}
          className={cn(
            'flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs leading-tight font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
            tone === 'in'
              ? 'data-pressed:border-pace-ok data-pressed:bg-primary data-pressed:text-primary-foreground'
              : 'data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground',
          )}
        >
          <span aria-hidden className="text-base">
            {c.emoji}
          </span>
          <span className="line-clamp-2">{c.label}</span>
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
