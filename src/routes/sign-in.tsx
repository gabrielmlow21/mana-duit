import { useState } from 'react'
import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { authClient } from '#/lib/auth-client'
import { fetchSignUpOpen } from '#/lib/accounts.functions'
import { fetchSessionUser } from '#/lib/session.functions'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'

export const Route = createFileRoute('/sign-in')({
  beforeLoad: async () => {
    if (await fetchSessionUser()) throw redirect({ to: '/' })
  },
  loader: () => fetchSignUpOpen(),
  head: () => ({ meta: [{ title: 'Sign in · Mana Duit?' }] }),
  component: SignInPage,
})

function SignInPage() {
  const signUpOpen = Route.useLoaderData()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setIsPending(true)
    setError(null)
    try {
      const { error: signInError } = await authClient.signIn.email({
        email: String(form.get('email')),
        password: String(form.get('password')),
        rememberMe: true,
      })
      if (signInError) {
        setError(
          signInError.status === 401
            ? 'Wrong email or password.'
            : (signInError.message ?? 'Something went wrong.'),
        )
        return
      }
      await router.invalidate()
      await router.navigate({ to: '/' })
    } catch {
      setError('Could not reach the server. Check your connection.')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 pb-[env(safe-area-inset-bottom)]">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5">
        <div className="space-y-2 text-center">
          <img
            src="/icons/icon-192.png"
            alt=""
            className="mx-auto size-16 rounded-2xl"
          />
          <h1 className="text-2xl font-bold tracking-tight">Mana Duit?</h1>
          <p className="text-sm text-muted-foreground">
            Sign in to see where your money went.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? 'Signing in…' : 'Sign in'}
        </Button>

        {signUpOpen && (
          <p className="text-center text-sm text-muted-foreground">
            Have an invite code?{' '}
            <Link
              to="/sign-up"
              className="font-medium text-foreground underline"
            >
              Create an account
            </Link>
          </p>
        )}
      </form>
    </main>
  )
}
