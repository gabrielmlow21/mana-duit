import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LogOut } from 'lucide-react'
import { z } from 'zod'
import { authClient } from '#/lib/auth-client'
import { categoriesQuery } from '#/lib/categories.functions'
import { profileQuery, updateCycleSettings } from '#/lib/profile.functions'
import type { Profile } from '#/lib/profile.functions'
import { parseRinggit, senToInput } from '#/lib/money'
import { PageHeader } from '#/components/page-header'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Field } from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import { RadioCards } from '#/components/ui/radio'
import { Select } from '#/components/ui/select'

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
      <div className="flex flex-col gap-4">
        <CycleCard />

        <Card>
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

        <p className="mt-2 text-sm text-muted-foreground">
          CSV export arrives in a later step.
        </p>

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>{user.name}</CardTitle>
            <CardDescription>{user.email}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              onClick={signOut}
              disabled={isSigningOut}
              className="w-full"
            >
              <LogOut />
              {isSigningOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

const ordinal = (n: number) => {
  const tens = n % 100
  if (tens >= 11 && tens <= 13) return `${n}th`
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`
}

// Day 1 is the calendar month, so a set day runs from the 2nd.
const startDays = Array.from({ length: 30 }, (_, i) => ({
  value: i + 2,
  label: ordinal(i + 2),
}))

const amountSchema = z.object({
  amount: z
    .string()
    .refine(
      (v) => v.trim() === '' || parseRinggit(v) !== null,
      'Enter an amount, or leave it empty',
    ),
})

/** The cycle: calendar months or a set start day, and an optional amount. */
function CycleCard() {
  const { data: profile } = useSuspenseQuery(profileQuery)
  const queryClient = useQueryClient()
  // Remembered so switching back to "set day" keeps the day picked before.
  const [setDay, setSetDay] = useState(
    profile.cycleStartDay === 1 ? 25 : profile.cycleStartDay,
  )
  const save = useMutation({
    mutationFn: updateCycleSettings,
    onSuccess: async (next) => {
      queryClient.setQueryData(profileQuery.queryKey, next)
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
  const saveSettings = (patch: Partial<Profile>) =>
    save.mutate({ data: { ...profile, ...patch } })

  const form = useForm({
    defaultValues: {
      amount:
        profile.cycleAmountSen === null
          ? ''
          : senToInput(profile.cycleAmountSen),
    },
    resolver: zodResolver(amountSchema),
  })
  const saveAmount = form.handleSubmit(({ amount }) => {
    const cycleAmountSen = amount.trim() === '' ? null : parseRinggit(amount)
    if (cycleAmountSen !== profile.cycleAmountSen) {
      saveSettings({ cycleAmountSen })
    }
  })

  const mode = profile.cycleStartDay === 1 ? 'calendar' : 'set-day'

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cycle</CardTitle>
        <CardDescription>
          The stretch of time the dashboard adds up.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <RadioCards
          label="Cycle"
          value={mode}
          onValueChange={(next) =>
            saveSettings({ cycleStartDay: next === 'calendar' ? 1 : setDay })
          }
          options={[
            {
              value: 'calendar',
              title: 'Calendar month',
              description:
                '1st to the last day. Best if your income isn’t fixed.',
            },
            {
              value: 'set-day',
              title: 'Starts on a set day',
              description: 'For a fixed payday, e.g. the 25th to the 24th.',
              extra: (
                <Select
                  label="Start day"
                  className="ml-auto w-[110px]"
                  disabled={mode !== 'set-day'}
                  value={setDay}
                  items={startDays}
                  onValueChange={(day) => {
                    setSetDay(day)
                    saveSettings({ cycleStartDay: day })
                  }}
                />
              ),
            },
          ]}
        />

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void saveAmount()
          }}
        >
          <Field
            label="Amount for each cycle"
            error={form.formState.errors.amount?.message}
            hint="What the dashboard bar measures your spending against. Leave empty to use the income you add in that cycle."
          >
            <div className="relative max-w-60">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg text-muted-foreground">
                RM
              </span>
              <Input
                {...form.register('amount', {
                  onBlur: () => void saveAmount(),
                })}
                inputMode="decimal"
                enterKeyHint="done"
                placeholder="Optional"
                className="h-12 pl-12 text-lg font-semibold tabular-nums"
              />
            </div>
          </Field>
        </form>

        <p
          role="status"
          className="min-h-5 text-sm text-muted-foreground"
          aria-live="polite"
        >
          {save.isPending
            ? 'Saving…'
            : save.isError
              ? 'Couldn’t save. Try again.'
              : save.isSuccess
                ? 'Saved.'
                : ''}
        </p>
      </CardContent>
    </Card>
  )
}
