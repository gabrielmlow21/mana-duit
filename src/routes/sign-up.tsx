import { useState } from 'react'
import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { authClient } from '#/lib/auth-client'
import { fetchSignUpOpen, signUp } from '#/lib/accounts.functions'
import { fetchSessionUser } from '#/lib/session.functions'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'

export const Route = createFileRoute('/sign-up')({
  beforeLoad: async () => {
    if (await fetchSessionUser()) throw redirect({ to: '/' })
  },
  loader: () => fetchSignUpOpen(),
  head: () => ({ meta: [{ title: 'Create account · Mana Duit?' }] }),
  component: SignUpPage,
})

function SignUpPage() {
  const isOpen = Route.useLoaderData()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    if (password !== String(form.get('confirmPassword'))) {
      setError("The passwords don't match.")
      return
    }
    setIsPending(true)
    setError(null)
    try {
      await signUp({
        data: {
          name: String(form.get('name')),
          email,
          password,
          inviteCode: String(form.get('inviteCode')),
        },
      })
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
        rememberMe: true,
      })
      if (signInError) {
        // The account exists; signing in is all that's left.
        await router.navigate({ to: '/sign-in' })
        return
      }
      await router.invalidate()
      await router.navigate({ to: '/' })
    } catch (err) {
      setError(
        err instanceof Error
          ? firstIssue(err.message)
          : 'Could not reach the server. Check your connection.',
      )
    } finally {
      setIsPending(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8 pb-[env(safe-area-inset-bottom)]">
      <div className="w-full max-w-sm space-y-5">
        <div className="space-y-2 text-center">
          <img
            src="/icons/icon-192.png"
            alt=""
            className="mx-auto size-16 rounded-2xl"
          />
          <h1 className="text-2xl font-bold tracking-tight">
            Create your account
          </h1>
          <p className="text-sm text-muted-foreground">
            {isOpen
              ? 'You need the invite code to join.'
              : 'Sign-up is closed right now.'}
          </p>
        </div>

        {isOpen && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                autoComplete="given-name"
                maxLength={50}
                required
              />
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
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
              <p className="text-xs text-muted-foreground">
                At least 8 characters.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="inviteCode">Invite code</Label>
              <Input
                id="inviteCode"
                name="inviteCode"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={100}
                required
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isPending}
            >
              {isPending ? 'Creating account…' : 'Create account'}
            </Button>
          </form>
        )}

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to="/sign-in" className="font-medium text-foreground underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  )
}

/** Validation errors arrive as a JSON list of issues; show the first message. */
function firstIssue(message: string): string {
  try {
    const issues: unknown = JSON.parse(message)
    if (Array.isArray(issues)) {
      const first: unknown = issues.at(0)
      if (
        first &&
        typeof first === 'object' &&
        'message' in first &&
        typeof first.message === 'string'
      ) {
        return first.message
      }
    }
  } catch {
    // Not JSON: already a plain message.
  }
  return message
}
