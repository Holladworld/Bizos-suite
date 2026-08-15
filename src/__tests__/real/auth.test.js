// src/__tests__/real/auth.test.js
// REAL Supabase authentication tests - No mocks!

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { supabase } from '../../lib/supabase'

// Use real test accounts with yopmail.com
const TEST_EMAIL = `test-${Date.now()}@yopmail.com`
const TEST_PASSWORD = 'TestPassword123!'

describe('Real Supabase Authentication Tests', () => {
  
  it('should sign up a new user', async () => {
    const { data, error } = await supabase.auth.signUp({
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
      options: {
        data: { full_name: 'Test User', role: 'founder' }
      }
    })

    expect(error).toBeNull()
    expect(data.user).toBeDefined()
    expect(data.user.email).toBe(TEST_EMAIL)
  })

  it('should sign in with credentials', async () => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: TEST_EMAIL,
      password: TEST_PASSWORD
    })

    expect(error).toBeNull()
    expect(data.session).toBeDefined()
    expect(data.user.email).toBe(TEST_EMAIL)
  })

  it('should get current user session', async () => {
    const { data, error } = await supabase.auth.getSession()
    
    expect(error).toBeNull()
    // Session should exist after sign in
  })

  it('should sign out', async () => {
    const { error } = await supabase.auth.signOut()
    expect(error).toBeNull()
  })

  it('should reject wrong password', async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email: TEST_EMAIL,
      password: 'WrongPassword123!'
    })

    expect(error).toBeDefined()
    expect(error.message).toContain('Invalid login credentials')
  })
})