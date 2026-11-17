import { describe, expect, it } from 'vitest'
import { inviteCodeMatches, isSignUpOpen, normalizeInviteCode } from './invite'

describe('normalizeInviteCode', () => {
  it('ignores case, spaces and dashes', () => {
    expect(normalizeInviteCode(' KPZM-4rtq 9VWD ')).toBe('kpzm4rtq9vwd')
  })
})

describe('isSignUpOpen', () => {
  it('stays closed without a code or with a short one', () => {
    expect(isSignUpOpen(undefined)).toBe(false)
    expect(isSignUpOpen('')).toBe(false)
    expect(isSignUpOpen('short-code')).toBe(false)
    expect(isSignUpOpen('kpzm-4rtq-9vwd')).toBe(true)
  })
})

describe('inviteCodeMatches', () => {
  it('accepts the code however it is typed', async () => {
    expect(await inviteCodeMatches('KPZM 4RTQ 9VWD', 'kpzm-4rtq-9vwd')).toBe(
      true,
    )
  })

  it('rejects a wrong code', async () => {
    expect(await inviteCodeMatches('kpzm-4rtq-9vwe', 'kpzm-4rtq-9vwd')).toBe(
      false,
    )
  })

  it('rejects everything while sign-up is closed', async () => {
    expect(await inviteCodeMatches('', '')).toBe(false)
    expect(await inviteCodeMatches('short-code', 'short-code')).toBe(false)
    expect(await inviteCodeMatches('anything', undefined)).toBe(false)
  })
})
