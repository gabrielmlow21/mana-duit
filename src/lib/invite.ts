// Invite codes for sign-up. The code is a Worker secret (SIGNUP_CODE); sign-up
// is closed while it's unset. Codes are compared ignoring case, spaces and
// dashes, so "kpzm-4rtq" and "KPZM 4RTQ" both work.

/** Codes shorter than this are treated as unset, so they can't be guessed. */
export const MIN_INVITE_CODE_LENGTH = 12

export function normalizeInviteCode(code: string): string {
  return code.toLowerCase().replace(/[\s-]/g, '')
}

/** Whether the configured code is set and long enough to open sign-up. */
export function isSignUpOpen(configured: string | undefined): boolean {
  return normalizeInviteCode(configured ?? '').length >= MIN_INVITE_CODE_LENGTH
}

async function sha256(text: string) {
  return new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)),
  )
}

/** Compares in constant time, so timing doesn't reveal how much matched. */
export async function inviteCodeMatches(
  given: string,
  configured: string | undefined,
): Promise<boolean> {
  if (!isSignUpOpen(configured)) return false
  const [a, b] = await Promise.all([
    sha256(normalizeInviteCode(given)),
    sha256(normalizeInviteCode(configured ?? '')),
  ])
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return diff === 0
}
