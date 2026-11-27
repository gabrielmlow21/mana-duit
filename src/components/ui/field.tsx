import { Field as BaseField } from '@base-ui/react/field'
import { Fieldset as BaseFieldset } from '@base-ui/react/fieldset'
import { cn } from '#/lib/utils'

// Every form section reads the same: a 14px medium label, the control, an
// optional hint and an error. Base UI links the label, hint and error to the
// control for screen readers.

export const sectionLabelClass = 'text-sm font-medium text-foreground'

export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: React.ReactNode
  hint?: React.ReactNode
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <BaseField.Root
      invalid={Boolean(error)}
      className={cn('flex flex-col gap-2', className)}
    >
      <BaseField.Label className={sectionLabelClass}>{label}</BaseField.Label>
      {children}
      {hint && (
        <BaseField.Description className="text-xs text-muted-foreground">
          {hint}
        </BaseField.Description>
      )}
      <FieldError message={error} />
    </BaseField.Root>
  )
}

export function FieldError({ message }: { message?: string }) {
  return (
    <BaseField.Error
      match={Boolean(message)}
      className="text-sm font-medium text-destructive"
    >
      {message}
    </BaseField.Error>
  )
}

/** A group of controls (the category grid, the When row) with a legend. */
export function Fieldset({
  legend,
  error,
  className,
  children,
}: {
  legend: React.ReactNode
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <BaseFieldset.Root className={cn('flex min-w-0 flex-col gap-2', className)}>
      <BaseFieldset.Legend className={sectionLabelClass}>
        {legend}
      </BaseFieldset.Legend>
      {children}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </BaseFieldset.Root>
  )
}

/** A plain hint line (12px muted). */
export function Hint({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <p className={cn('text-xs text-muted-foreground', className)}>{children}</p>
  )
}
