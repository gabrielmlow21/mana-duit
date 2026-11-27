import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { fetchSessionUser } from '#/lib/session.functions'
import { SideNav, TopBar } from '#/components/app-nav'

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
    <div className="flex min-h-dvh flex-col md:flex-row">
      <TopBar userName={user.name} />
      <SideNav userName={user.name} />
      <main className="min-w-0 flex-1 px-4 pt-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:pt-6">
        <div className="mx-auto w-full max-w-2xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
