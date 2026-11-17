import { createServerFn } from '@tanstack/react-start'
import { createAccount, signUpInput, signUpOpen } from './accounts.server'
import { UserFacingError } from './transactions.server'

// Public on purpose: these run before anyone is signed in.

export const fetchSignUpOpen = createServerFn({ method: 'GET' }).handler(() =>
  signUpOpen(),
)

export const signUp = createServerFn({ method: 'POST' })
  .validator(signUpInput)
  .handler(async ({ data }) => {
    try {
      await createAccount(data)
    } catch (error) {
      if (error instanceof UserFacingError) throw error
      // Don't show database details on a public page; keep them in the logs.
      console.error('Sign-up failed', error)
      throw new Error('Something went wrong. Please try again.')
    }
  })
