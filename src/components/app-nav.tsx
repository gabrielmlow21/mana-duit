import { Link } from '@tanstack/react-router'
import {
  House,
  ListOrdered,
  Menu,
  Plus,
  Repeat,
  Settings,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '#/lib/utils'
import { useAppDispatch, useAppSelector } from '#/store'
import { menuClosed, menuToggled } from '#/store/ui-slice'
import { buttonVariants } from '#/components/ui/button'

type NavItem = {
  to: '/' | '/transactions' | '/add' | '/recurring' | '/settings'
  label: string
  icon: LucideIcon
}

export const navItems: Array<NavItem> = [
  { to: '/', label: 'Home', icon: House },
  { to: '/transactions', label: 'Spending', icon: ListOrdered },
  { to: '/add', label: 'Add', icon: Plus },
  { to: '/recurring', label: 'Recurring', icon: Repeat },
  { to: '/settings', label: 'Settings', icon: Settings },
]

/** Sidebar on tablets and desktop (768px and up). */
export function SideNav({ userName }: { userName: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r px-3 py-5 md:flex">
      <Link to="/" className="mb-6 flex items-center gap-2 px-2">
        <img src="/icons/icon-192.png" alt="" className="size-8 rounded-lg" />
        <span className="font-bold tracking-tight">Mana Duit?</span>
      </Link>
      <nav aria-label="Main">
        <ul className="flex flex-col gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                activeOptions={{ exact: to === '/' }}
                className={cn(
                  'flex items-center gap-3 rounded-md p-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                  'data-[status=active]:bg-accent data-[status=active]:font-medium data-[status=active]:text-foreground',
                )}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-auto px-2 text-xs text-muted-foreground">
        Signed in as {userName}
      </p>
    </aside>
  )
}

/**
 * Phones (under 768px): a website header with the logo, an Add button and a
 * menu button that opens the page list. The mobile view is still to be
 * designed; this follows the earlier approved header.
 */
export function TopBar({ userName }: { userName: string }) {
  const open = useAppSelector((s) => s.ui.menuOpen)
  const dispatch = useAppDispatch()
  const close = () => dispatch(menuClosed())

  return (
    <header className="sticky top-0 z-30 border-b bg-background pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-14 items-center justify-between gap-2 px-4">
        <Link
          to="/"
          onClick={close}
          className="flex items-center gap-2 font-semibold"
        >
          <img src="/icons/icon-192.png" alt="" className="size-7 rounded-lg" />
          Mana Duit?
        </Link>
        <div className="flex items-center gap-1">
          <Link
            to="/add"
            onClick={close}
            className={buttonVariants({ size: 'sm' })}
          >
            <Plus />
            Add
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => dispatch(menuToggled())}
            className={buttonVariants({ variant: 'ghost', size: 'icon' })}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={close}
            className="fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] bottom-0 z-10 bg-black/30"
          />
          <nav
            id="site-menu"
            aria-label="Main"
            className="absolute inset-x-0 top-full z-20 border-b bg-background p-2 shadow-lg"
          >
            <ul className="flex flex-col gap-0.5">
              {navItems.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link
                    to={to}
                    onClick={close}
                    activeOptions={{ exact: to === '/' }}
                    className="group flex h-11 items-center gap-3 rounded-md px-3 text-[15px] font-medium data-[status=active]:bg-accent data-[status=active]:font-semibold"
                  >
                    <Icon className="size-4 text-muted-foreground group-data-[status=active]:text-foreground" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-2 border-t px-3 pt-2 pb-1 text-xs text-muted-foreground">
              Signed in as {userName}
            </p>
          </nav>
        </>
      )}
    </header>
  )
}
