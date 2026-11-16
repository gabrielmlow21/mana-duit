import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { fetchSessionUser } from '#/lib/session.functions'
import { BottomNav, SideNav } from '#/components/app-nav'

// Every page inside _app/ needs a signed-in user.
export const Route = createFileRoute('/_app')({
  beforeLoad: async () => {
    const user = await fetchSessionUser()
    if (!user) throw redirect({ to: '/sign-in' })
    return { user }
  },
  component: AppLayout,
})

function AppLayout() {
  const { user } = Route.useRouteContext()

  return (
    <div className="flex min-h-dvh">
      <SideNav userName={user.name} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-10">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
