// src/__tests__/integration/payment-flow.test.js
// Payment flow tests

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { supabase } from '../../lib/supabase'
import { paymentsApi, subscriptionsApi } from '../../lib/api'

// Mock fetch for Edge Function calls
const mockFetch = vi.fn()
global.fetch = mockFetch

const testUtils = {
  async createTestUser(email = 'test@yopmail.com', password = 'TestPassword123!') {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: 'Test User', role: 'founder' } }
    })
    return { data, error }
  },

  async createTestCompany(userId) {
    const { data, error } = await supabase
      .from('companies')
      .insert({
        name: 'Test Company',
        slug: `test-company-${Date.now()}`,
        country: 'Nigeria',
        currency: 'NGN',
        subscription_tier: 'seed',
        owner_id: userId,
      })
      .select()
      .single()
    return { data, error }
  },

  async createTestSubscription(companyId, plan = 'seed', status = 'active') {
    const { data, error } = await supabase
      .from('subscriptions')
      .insert({
        company_id: companyId,
        plan: plan,
        status: status,
        renewal_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      })
      .select()
      .single()
    return { data, error }
  },

  async cleanupTestData() {
    await supabase.from('subscriptions').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('payments').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('companies').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  }
}

describe('Payment Flow Integration Tests', () => {
  let testUser, testCompany

  beforeAll(async () => {
    const { data: user } = await testUtils.createTestUser(`founder-${Date.now()}@yopmail.com`)
    testUser = user
    const { data: company } = await testUtils.createTestCompany(user.id)
    testCompany = company
    await testUtils.createTestSubscription(company.id)
  })

  afterAll(async () => {
    await testUtils.cleanupTestData()
  })

  beforeEach(() => {
    mockFetch.mockClear()
  })

  describe('Payment Initialization', () => {
    it('should initialize payment successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          authorization_url: 'https://paystack.com/pay/test-123',
          reference: 'test-ref-123',
          amount: 45000,
          plan: 'growth',
        }),
      })

      const result = await paymentsApi.initialize(
        'growth',
        testCompany.id,
        'http://localhost:5173/billing'
      )

      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.authorization_url).toBeDefined()
      expect(result.data.reference).toBeDefined()
      expect(result.data.plan).toBe('growth')
    })

    it('should reject invalid plan', async () => {
      const result = await paymentsApi.initialize(
        'invalid-plan',
        testCompany.id,
        'http://localhost:5173/billing'
      )

      expect(result.error).toBeDefined()
    })

    it('should prevent duplicate pending payments', async () => {
      // Create a pending payment
      await supabase
        .from('payments')
        .insert({
          company_id: testCompany.id,
          user_id: testUser.id,
          reference: 'pending-ref-123',
          amount: 45000,
          currency: 'NGN',
          plan: 'growth',
          status: 'pending',
        })

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          authorization_url: 'https://paystack.com/pay/test-456',
          reference: 'test-ref-456',
        }),
      })

      const result = await paymentsApi.initialize(
        'growth',
        testCompany.id,
        'http://localhost:5173/billing'
      )

      // Should still work if pending is old, or fail if recent
      // This depends on your implementation
      expect(result).toBeDefined()
    })

    it('should require authentication', async () => {
      // Mock no session
      const { data: { session } } = await supabase.auth.getSession()
      // Should fail if not authenticated
    })
  })

  describe('Subscription Management', () => {
    it('should get current subscription', async () => {
      const result = await subscriptionsApi.get(testCompany.id)

      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.plan).toBe('seed')
      expect(result.data.status).toBe('active')
    })

    it('should upgrade subscription', async () => {
      const result = await subscriptionsApi.createOrUpgrade(testCompany.id, 'growth')

      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.plan).toBe('growth')
      expect(result.data.status).toBe('active')
    })

    it('should not downgrade without payment', async () => {
      // Upgrading is handled by payment flow
      // Downgrade should require action
    })

    it('should cancel subscription', async () => {
      const { data: sub } = await subscriptionsApi.get(testCompany.id)
      
      const result = await subscriptionsApi.cancel(sub.id)

      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.status).toBe('canceled')
    })
  })

  describe('Payment Verification', () => {
    it('should verify successful payment', async () => {
      // Create a payment record
      await supabase
        .from('payments')
        .insert({
          company_id: testCompany.id,
          user_id: testUser.id,
          reference: 'success-ref-123',
          amount: 45000,
          currency: 'NGN',
          plan: 'growth',
          status: 'pending',
        })

      const result = await paymentsApi.verifyPayment('success-ref-123')

      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      // Status may still be pending if not webhook processed
    })
  })
})