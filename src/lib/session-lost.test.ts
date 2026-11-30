import { describe, expect, it } from 'vitest'
import { isUnauthorized } from './session-lost'

describe('isUnauthorized', () => {
  it('spots the 401 a signed-out server function call gets', () => {
    expect(isUnauthorized(new Response('Unauthorized', { status: 401 }))).toBe(
      true,
    )
  })

  it('ignores other failures', () => {
    expect(isUnauthorized(new Response('Nope', { status: 403 }))).toBe(false)
    expect(isUnauthorized(new Response('Oops', { status: 500 }))).toBe(false)
    expect(isUnauthorized(new Error('Unauthorized'))).toBe(false)
    expect(isUnauthorized(undefined)).toBe(false)
  })
})
