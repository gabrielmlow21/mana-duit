import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { authClient } from '#/lib/auth-client'
import { categoriesQuery } from '#/lib/categories.functions'
import { PageHeader } from '#/components/page-header'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'

export const Route = createFileRoute('/_app/settings')({
  head: () => ({ meta: [{ title: 'Settings · Mana Duit?' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(categoriesQuery),
  component: SettingsPage,
})

function SettingsPage() {
  const { user } = Route.useRouteContext()
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const router = useRouter()
  const [isSigningOut, setIsSigningOut] = useState(false)

  async function signOut() {
    setIsSigningOut(true)
    await authClient.signOut()
    await router.invalidate()
    await router.navigate({ to: '/sign-in' })
  }

  return (
    <>
      <PageHeader title="Settings" />
      <Card>
        <CardHeader>
          <CardTitle>{user.name}</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            onClick={signOut}
            disabled={isSigningOut}
            className="w-full sm:w-auto"
          >
            <LogOut />
            {isSigningOut ? 'Signing out…' : 'Sign out'}
          </Button>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Categories</CardTitle>
          <CardDescription>Editing comes in a later step.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {categories.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
              >
                <span aria-hidden>{c.emoji}</span>
                {c.name}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <p className="mt-6 text-sm text-muted-foreground">
        Pop-up setup and CSV export arrive in later steps.
      </p>
    </>
  )
}
