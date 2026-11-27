import { cn } from '#/lib/utils'

export function PageHeader({
  title,
  description,
  className,
}: {
  title: string
  description?: string
  className?: string
}) {
  return (
    <header className={cn('mb-6 flex flex-col gap-1', className)}>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
    </header>
  )
}

/** A list heading with an optional action on the right ("See all"). */
export function SectionTitle({
  id,
  children,
  action,
}: {
  id?: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="mb-2 flex items-center justify-between px-1">
      <h2 id={id} className="text-sm font-medium">
        {children}
      </h2>
      {action}
    </div>
  )
}

/** A dashed box for "nothing here yet". */
export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
      {children}
    </div>
  )
}

/** A bordered list with lines between rows. */
export function ListGroup({
  label,
  children,
}: {
  label?: string
  children: React.ReactNode
}) {
  return (
    <ul
      aria-label={label}
      className="divide-y overflow-hidden rounded-xl border"
    >
      {children}
    </ul>
  )
}
