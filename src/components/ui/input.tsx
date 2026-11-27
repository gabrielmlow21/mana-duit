import { Input as BaseInput } from '@base-ui/react/input'
import { cn } from '#/lib/utils'

export const inputClass =
  'h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20 data-invalid:border-destructive dark:bg-input/30'

export type InputProps = Omit<
  React.ComponentProps<typeof BaseInput>,
  'className'
> & { className?: string }

export function Input({ className, ...props }: InputProps) {
  return (
    <BaseInput
      data-slot="input"
      className={cn(inputClass, className)}
      {...props}
    />
  )
}
