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
import { fetchSignUpOpen, signUp } from '#/lib/accounts.functions'
import { signUpInput } from '#/lib/accounts.schema'
import { fetchSessionUser } from '#/lib/session.functions'
import { AuthShell } from '#/components/auth-shell'
import { Button } from '#/components/ui/button'
import { Field } from '#/components/ui/field'
import { Input } from '#/components/ui/input'

export const Route = createFileRoute('/sign-up')({
  beforeLoad: async () => {
    if (await fetchSessionUser()) throw redirect({ to: '/' })
  },
  loader: () => fetchSignUpOpen(),
  head: () => ({ meta: [{ title: 'Create account · Mana Duit?' }] }),
  component: SignUpPage,
})

// The server's rules, plus the confirm field and a filled-in invite code.
const signUpForm = signUpInput
  .extend({
    inviteCode: z.string().trim().min(1, 'Enter the invite code').max(100),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The passwords don’t match.',
  })

type SignUpForm = z.input<typeof signUpForm>

function SignUpPage() {
  const isOpen = Route.useLoaderData()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<SignUpForm>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      inviteCode: '',
    },
    resolver: zodResolver(signUpForm),
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (raw) => {
    const { confirmPassword: _confirm, ...data } = raw
    setError(null)
    try {
      await signUp({ data })
      const { error: signInError } = await authClient.signIn.email({
        email: data.email,
        password: data.password,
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
    }
  })

  return (
    <AuthShell
      title="Create your account"
      subtitle={
        isOpen
          ? 'You need the invite code to join.'
          : 'Sign-up is closed right now.'
      }
    >
      {isOpen && (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label="Name" error={errors.name?.message}>
            <Input
              {...form.register('name')}
              autoComplete="given-name"
              maxLength={50}
            />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <Input
              {...form.register('email')}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
            />
          </Field>
          <Field
            label="Password"
            hint="At least 8 characters."
            error={errors.password?.message}
          >
            <Input
              {...form.register('password')}
              type="password"
              autoComplete="new-password"
              maxLength={128}
            />
          </Field>
          <Field
            label="Confirm password"
            error={errors.confirmPassword?.message}
          >
            <Input
              {...form.register('confirmPassword')}
              type="password"
              autoComplete="new-password"
              maxLength={128}
            />
          </Field>
          <Field label="Invite code" error={errors.inviteCode?.message}>
            <Input
              {...form.register('inviteCode')}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={100}
              placeholder="The code you were given"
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
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
      )}
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to="/sign-in" className="font-medium text-foreground underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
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
