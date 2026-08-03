import { describe, it, expect, beforeEach } from 'vitest'
import { rateLimit, checkRateLimit, RATE_LIMITS } from '../src/lib/rateLimit'

describe('Rate Limiting', () => {
  beforeEach(() => {
    // Reset by using a new identifier each test
  })

  it('allows first request within limit', () => {
    const result = checkRateLimit('login', 'test-user-1')
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(4)
  })

  it('blocks after max requests for login', () => {
    const id = 'test-user-2'
    for (let i = 0; i < RATE_LIMITS.login.max; i++) {
      checkRateLimit('login', id)
    }
    const result = checkRateLimit('login', id)
    expect(result.allowed).toBe(false)
    expect(result.remaining).toBe(0)
  })

  it('allows 30 chat messages before blocking', () => {
    const id = 'test-user-3'
    for (let i = 0; i < RATE_LIMITS.chat.max; i++) {
      const r = checkRateLimit('chat', id)
      expect(r.allowed).toBe(true)
    }
    const result = checkRateLimit('chat', id)
    expect(result.allowed).toBe(false)
  })

  it('separates rate limits by action', () => {
    const id = 'test-user-4'
    for (let i = 0; i < RATE_LIMITS.login.max; i++) {
      checkRateLimit('login', id)
    }
    // Login is blocked but chat should still be allowed
    const loginResult = checkRateLimit('login', id)
    const chatResult = checkRateLimit('chat', id)
    expect(loginResult.allowed).toBe(false)
    expect(chatResult.allowed).toBe(true)
  })

  it('separates rate limits by identifier', () => {
    for (let i = 0; i < RATE_LIMITS.login.max; i++) {
      checkRateLimit('login', 'user-a')
    }
    // user-a is blocked but user-b should be allowed
    const resultA = checkRateLimit('login', 'user-a')
    const resultB = checkRateLimit('login', 'user-b')
    expect(resultA.allowed).toBe(false)
    expect(resultB.allowed).toBe(true)
  })

  it('returns retryAfterMs when blocked', () => {
    const id = 'test-user-5'
    for (let i = 0; i < RATE_LIMITS.login.max; i++) {
      checkRateLimit('login', id)
    }
    const result = checkRateLimit('login', id)
    expect(result.allowed).toBe(false)
    expect(result.retryAfterMs).toBeGreaterThan(0)
  })
})
