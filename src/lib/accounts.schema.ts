import { z } from 'zod'

// The sign-up page's fields. Shared by the form (React Hook Form) and the
// server function, so both check the same rules.

export const signUpInput = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(50),
  email: z.string().trim().toLowerCase().pipe(z.email('Check the email')),
  password: z
    .string()
    .min(8, 'Use at least 8 characters for the password')
    .max(128),
  inviteCode: z.string().max(100),
})

export type SignUpInput = z.input<typeof signUpInput>
