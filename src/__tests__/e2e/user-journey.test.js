// src/__tests__/e2e/user-journey.test.js
// Full user journey tests

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { supabase } from '../../lib/supabase'
import { documentsApi, agentMarketplaceApi, vaultApi } from '../../lib/api'

const testUtils = {
  async createTestUser(email, password = 'TestPassword123!') {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: 'Test User', role: 'founder' } }
    })
    return { data, error }
  },

  async cleanupTestData() {
    await supabase.from('governance_documents').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('companies').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('lawyers').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('agent_requests').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('investor_tokens').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  }
}

describe('E2E User Journey Tests', () => {
  let founderUser, founderCompany, testEmail

  beforeAll(async () => {
    testEmail = `founder-${Date.now()}@yopmail.com`
    const { data: user } = await testUtils.createTestUser(testEmail)
    founderUser = user

    // Create company
    const { data: company } = await supabase
      .from('companies')
      .insert({
        name: 'E2E Test Company',
        slug: `e2e-company-${Date.now()}`,
        country: 'Nigeria',
        currency: 'NGN',
        subscription_tier: 'seed',
        owner_id: user.id,
      })
      .select()
      .single()
    founderCompany = company
  })

  afterAll(async () => {
    await testUtils.cleanupTestData()
  })

  describe('Founder Journey', () => {
    it('1. Founder uploads document', async () => {
      const file = new File(['test content'], 'e2e-test.pdf', { type: 'application/pdf' })
      
      const result = await documentsApi.upload(file, {
        company_id: founderCompany.id,
        label: 'E2E Test Document',
        category: 1,
        uploaded_by: 'Test Founder',
      })

      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.status).toBe('uploaded')
    })

    it('2. Founder sees document in list', async () => {
      const { data } = await documentsApi.list(founderCompany.id)
      expect(data.length).toBeGreaterThan(0)
    })

    it('3. Founder creates investor token', async () => {
      const { data, error } = await vaultApi.createToken(
        founderCompany.id,
        'bizos@yopmail.com',
        'Test Investor'
      )

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data.status).toBe('active')
    })

    it('4. Founder views audit logs', async () => {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('company_id', founderCompany.id)
      
      expect(data).toBeDefined()
    })
  })

  describe('Agent Journey', () => {
    let agent, agentRequest, agentEmail

    beforeAll(async () => {
      agentEmail = `agent-${Date.now()}@yopmail.com`
      const { data: aUser } = await testUtils.createTestUser(agentEmail)
      
      const { data: agentData } = await supabase
        .from('lawyers')
        .insert({
          name: 'E2E Test Agent',
          email: agentEmail,
          country: 'Nigeria',
          countries: ['Nigeria'],
          specialties: ['Corporate Law'],
          languages: ['English'],
          experience_years: 5,
          hourly_rate: 50,
          currency: 'USD',
          invited_by: founderUser.id,
          status: 'active',
          verification_status: 'verified',
          is_available: true,
        })
        .select()
        .single()
      agent = agentData

      // Create agent request
      const { data: request } = await supabase
        .from('agent_requests')
        .insert({
          company_id: founderCompany.id,
          document_name: 'Agent Test Document',
          status: 'Open',
        })
        .select()
        .single()
      agentRequest = request
    })

    it('1. Founder assigns agent to request', async () => {
      const result = await agentMarketplaceApi.assignAgentToProject(agentRequest.id, agent.id)
      expect(result.error).toBeNull()
    })

    it('2. Agent uploads draft', async () => {
      const result = await agentRequestsApi.uploadDraft(agentRequest.id)
      expect(result.error).toBeNull()
      expect(result.data.status).toBe('Client Review')
    })

    it('3. Founder approves agent work', async () => {
      const result = await agentRequestsApi.approve(agentRequest.id)
      expect(result.error).toBeNull()
      expect(result.data.status).toBe('Finalized')
    })

    it('4. Agent becomes available again', async () => {
      const { data } = await agentMarketplaceApi.getAgentDetails(agent.id)
      expect(data.is_available).toBe(true)
    })
  })

  describe('Investor Journey', () => {
    let investorToken

    beforeAll(async () => {
      // Create token for investor
      const { data } = await vaultApi.createToken(
        founderCompany.id,
        'bizos@yopmail.com',
        'E2E Investor'
      )
      investorToken = data
    })

    it('1. Investor validates token', async () => {
      const { data, error } = await vaultApi.validateToken(investorToken.token)
      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data.companies.name).toBe(founderCompany.name)
    })

    it('2. Investor views verified documents', async () => {
      const { data } = await vaultApi.getVerifiedDocs(founderCompany.id)
      expect(data).toBeDefined()
    })

    it('3. Investor cannot view unverified documents', async () => {
      // Create unverified document
      const file = new File(['content'], 'unverified.pdf', { type: 'application/pdf' })
      await documentsApi.upload(file, {
        company_id: founderCompany.id,
        label: 'Unverified Document',
        category: 1,
        uploaded_by: 'Test User',
      })

      const { data } = await vaultApi.getVerifiedDocs(founderCompany.id)
      const hasUnverified = data.some(d => d.status !== 'verified')
      expect(hasUnverified).toBe(false)
    })
  })
})