import { useState } from 'react'
import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { authClient } from '#/lib/auth-client'
import { fetchSignUpOpen } from '#/lib/accounts.functions'
import { fetchSessionUser } from '#/lib/session.functions'
import { AuthShell } from '#/components/auth-shell'
import { Button } from '#/components/ui/button'
import { Field } from '#/components/ui/field'
import { Input } from '#/components/ui/input'

export const Route = createFileRoute('/sign-in')({
  beforeLoad: async () => {
    if (await fetchSessionUser()) throw redirect({ to: '/' })
  },
  loader: () => fetchSignUpOpen(),
  head: () => ({ meta: [{ title: 'Sign in · Mana Duit?' }] }),
  component: SignInPage,
})

const signInSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email'),
  password: z.string().min(1, 'Enter your password'),
})

function SignInPage() {
  const signUpOpen = Route.useLoaderData()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const form = useForm({
    defaultValues: { email: '', password: '' },
    resolver: zodResolver(signInSchema),
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    setError(null)
    try {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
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
    }
  })

  return (
    <AuthShell
      title="Mana Duit?"
      subtitle="Sign in to see where your money went."
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field label="Email" error={errors.email?.message}>
          <Input
            {...form.register('email')}
            type="email"
            autoComplete="email"
            autoCapitalize="none"
          />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <Input
            {...form.register('password')}
            type="password"
            autoComplete="current-password"
          />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Signing in…' : 'Sign in'}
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
    </AuthShell>
  )
}
