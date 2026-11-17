import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { authClient } from '#/lib/auth-client'
import { categoriesQuery } from '#/lib/categories.functions'
import { profileQuery, updatePaydayDay } from '#/lib/profile.functions'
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
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(profileQuery),
    ]),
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

      <PaydayCard />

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
        CSV export arrives in a later step.
      </p>
    </>
  )
}

const ordinal = (n: number) => {
  const tens = n % 100
  if (tens >= 11 && tens <= 13) return `${n}th`
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`
}

function PaydayCard() {
  const { data: profile } = useSuspenseQuery(profileQuery)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: updatePaydayDay,
    onSuccess: async (next) => {
      queryClient.setQueryData(profileQuery.queryKey, next)
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Payday</CardTitle>
        <CardDescription>
          The day salary usually arrives. It sets the pace marker and when the
          dashboard reminds you to add your salary. A cycle still starts on the
          day salary actually arrives.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-3">
        <label htmlFor="payday" className="text-sm">
          Usually on the
        </label>
        <select
          id="payday"
          value={profile.paydayDay}
          disabled={save.isPending}
          onChange={(e) =>
            save.mutate({ data: { paydayDay: Number(e.target.value) } })
          }
          className="h-9 rounded-md border bg-background px-2 text-sm"
        >
          {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
            <option key={day} value={day}>
              {ordinal(day)}
            </option>
          ))}
        </select>
        {save.isError && (
          <span role="alert" className="text-sm text-destructive">
            Couldn't save
          </span>
        )}
      </CardContent>
    </Card>
  )
}
