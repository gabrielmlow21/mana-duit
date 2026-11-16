import { Link } from '@tanstack/react-router'
import { House, ListOrdered, Plus, Repeat, Settings } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '#/lib/utils'

type NavItem = {
  to: '/' | '/transactions' | '/add' | '/recurring' | '/settings'
  label: string
  icon: LucideIcon
}

const items: Array<NavItem> = [
  { to: '/', label: 'Home', icon: House },
  { to: '/transactions', label: 'Spending', icon: ListOrdered },
  { to: '/add', label: 'Add', icon: Plus },
  { to: '/recurring', label: 'Recurring', icon: Repeat },
  { to: '/settings', label: 'Settings', icon: Settings },
]

/** Bottom tab bar on phones. */
export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === '/' }}
              className="group flex flex-col items-center gap-1 py-2 text-[11px] text-muted-foreground data-[status=active]:text-foreground"
            >
              {to === '/add' ? (
                <span className="-mt-1 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Icon className="size-5" strokeWidth={2.5} />
                </span>
              ) : (
                <Icon className="size-5 group-data-[status=active]:stroke-[2.5]" />
              )}
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Sidebar on tablets and desktop. */
export function SideNav({ userName }: { userName: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r px-3 py-5 md:flex">
      <div className="mb-6 flex items-center gap-2 px-2">
        <img src="/icons/icon-192.png" alt="" className="size-8 rounded-lg" />
        <span className="font-bold tracking-tight">Mana Duit?</span>
      </div>
      <ul className="space-y-1">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === '/' }}
              className={cn(
                'flex items-center gap-3 rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                'data-[status=active]:bg-accent data-[status=active]:font-medium data-[status=active]:text-foreground',
              )}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-auto px-2 text-xs text-muted-foreground">
        Signed in as {userName}
      </p>
    </aside>
  )
}
