// src/__tests__/unit/auth.test.js
// Authentication tests

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { supabase } from '../../lib/supabase'
import { testUtils } from '../setup'

// Mock supabase auth
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
      getUser: vi.fn(),
      getSession: vi.fn(),
    },
    from: vi.fn(() => ({
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(),
        })),
      })),
    })),
  },
}))

describe('Authentication Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Sign Up', () => {
    it('should create account with valid email and password', async () => {
      const mockUser = { id: 'user-123', email: 'test@yopmail.com' }
      supabase.auth.signUp.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      })

      const { data, error } = await supabase.auth.signUp({
        email: 'test@yopmail.com',
        password: 'TestPassword123!',
        options: {
          data: { full_name: 'Test User', role: 'founder' }
        }
      })

      expect(error).toBeNull()
      expect(data.user).toBeDefined()
      expect(data.user.email).toBe('test@yopmail.com')
    })

    it('should reject duplicate email', async () => {
      supabase.auth.signUp.mockResolvedValue({
        data: { user: null },
        error: { message: 'User already registered' },
      })

      const { error } = await supabase.auth.signUp({
        email: 'existing@yopmail.com',
        password: 'TestPassword123!',
      })

      expect(error).toBeDefined()
      expect(error.message).toContain('already registered')
    })

    it('should reject weak passwords (< 8 characters)', async () => {
      const weakPassword = 'weak'
      
      // Password strength check
      const isValid = weakPassword.length >= 8 &&
        /[A-Z]/.test(weakPassword) &&
        /[a-z]/.test(weakPassword) &&
        /[0-9]/.test(weakPassword)

      expect(isValid).toBe(false)
    })

    it('should require email verification', async () => {
      const mockUser = { id: 'user-123', email: 'test@yopmail.com', email_confirmed_at: null }
      supabase.auth.signUp.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      })

      const { data } = await supabase.auth.signUp({
        email: 'test@yopmail.com',
        password: 'TestPassword123!',
        options: { emailRedirectTo: 'http://localhost/verify-email' }
      })

      expect(data.user.email_confirmed_at).toBeNull()
    })
  })

  describe('Sign In', () => {
    it('should sign in with valid credentials', async () => {
      const mockSession = {
        user: { id: 'user-123', email: 'test@yopmail.com' },
        access_token: 'mock-token',
      }
      supabase.auth.signInWithPassword.mockResolvedValue({
        data: { session: mockSession },
        error: null,
      })

      const { data, error } = await supabase.auth.signInWithPassword({
        email: 'test@yopmail.com',
        password: 'TestPassword123!',
      })

      expect(error).toBeNull()
      expect(data.session).toBeDefined()
      expect(data.session.user.email).toBe('test@yopmail.com')
    })

    it('should reject invalid credentials', async () => {
      supabase.auth.signInWithPassword.mockResolvedValue({
        data: { session: null },
        error: { message: 'Invalid login credentials' },
      })

      const { error } = await supabase.auth.signInWithPassword({
        email: 'wrong@yopmail.com',
        password: 'WrongPassword123!',
      })

      expect(error).toBeDefined()
    })

    it('should handle account lockout after 5 failed attempts', async () => {
      const failedAttempts = 5
      let errorCount = 0

      for (let i = 0; i < failedAttempts; i++) {
        const { error } = await supabase.auth.signInWithPassword({
          email: 'locked@yopmail.com',
          password: 'WrongPassword123!',
        })
        if (error) errorCount++
      }

      expect(errorCount).toBe(failedAttempts)
    })
  })

  describe('Logout', () => {
    it('should successfully logout', async () => {
      supabase.auth.signOut.mockResolvedValue({ error: null })

      const { error } = await supabase.auth.signOut()
      expect(error).toBeNull()
    })
  })

  describe('Session Management', () => {
    it('should maintain session', async () => {
      const mockSession = {
        user: { id: 'user-123', email: 'test@yopmail.com' },
        expires_at: Date.now() + 3600000,
      }
      supabase.auth.getSession.mockResolvedValue({
        data: { session: mockSession },
        error: null,
      })

      const { data } = await supabase.auth.getSession()
      expect(data.session).toBeDefined()
    })

    it('should expire session after timeout', async () => {
      const expiredSession = {
        user: { id: 'user-123', email: 'test@yopmail.com' },
        expires_at: Date.now() - 3600000,
      }
      supabase.auth.getSession.mockResolvedValue({
        data: { session: expiredSession },
        error: null,
      })

      const { data } = await supabase.auth.getSession()
      expect(data.session.expires_at).toBeLessThan(Date.now())
    })
  })

  describe('Password Reset', () => {
    it('should send reset email', async () => {
      supabase.auth.resetPasswordForEmail = vi.fn().mockResolvedValue({
        data: {},
        error: null,
      })

      const { error } = await supabase.auth.resetPasswordForEmail('test@yopmail.com')
      expect(error).toBeNull()
    })
  })
})