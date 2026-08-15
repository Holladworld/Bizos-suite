// src/__tests__/integration/agent-flow.test.js
// Agent registration → assignment → completion flow

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { supabase } from '../../lib/supabase'
import { agentMarketplaceApi, agentRequestsApi } from '../../lib/api'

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

  async createTestAgent(email, userId) {
    const { data, error } = await supabase
      .from('lawyers')
      .insert({
        name: 'Test Agent',
        email: email,
        country: 'Nigeria',
        countries: ['Nigeria'],
        specialties: ['Corporate Law'],
        languages: ['English'],
        experience_years: 5,
        hourly_rate: 50,
        currency: 'USD',
        invited_by: userId,
        status: 'active',
        verification_status: 'verified',
        is_available: true,
      })
      .select()
      .single()
    return { data, error }
  },

  async createTestAgentRequest(companyId, documentName = 'Test Document') {
    const { data, error } = await supabase
      .from('agent_requests')
      .insert({
        company_id: companyId,
        document_name: documentName,
        status: 'Open',
      })
      .select()
      .single()
    return { data, error }
  },

  async cleanupTestData() {
    await supabase.from('agent_requests').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('lawyers').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('companies').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  }
}

describe('Agent Flow Integration Tests', () => {
  let founderUser, founderCompany, agentUser, agent, agentRequest

  beforeAll(async () => {
    // Create founder
    const { data: fUser } = await testUtils.createTestUser(`founder-${Date.now()}@yopmail.com`)
    founderUser = fUser
    const { data: company } = await testUtils.createTestCompany(founderUser.id)
    founderCompany = company

    // Create agent
    const agentEmail = `agent-${Date.now()}@yopmail.com`
    const { data: aUser } = await testUtils.createTestUser(agentEmail)
    agentUser = aUser
    const { data: agentData } = await testUtils.createTestAgent(agentEmail, founderUser.id)
    agent = agentData

    // Create agent request
    const { data: request } = await testUtils.createTestAgentRequest(company.id)
    agentRequest = request
  })

  afterAll(async () => {
    await testUtils.cleanupTestData()
  })

  describe('Agent Registration', () => {
    it('agent can register with valid details', async () => {
      const payload = {
        name: 'New Test Agent',
        email: `newagent-${Date.now()}@yopmail.com`,
        country: 'Nigeria',
        countries: ['Nigeria', 'Kenya'],
        specialties: ['Corporate Law', 'Tax Compliance'],
        languages: ['English'],
        experience_years: 5,
        hourly_rate: 50,
        currency: 'USD',
        bar_number: 'BAR-2024-001',
        license_country: 'Nigeria',
      }
      
      const result = await agentMarketplaceApi.register(payload)
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.verification_status).toBe('pending')
    })

    it('agent cannot register with existing email', async () => {
      const payload = {
        name: 'Duplicate Agent',
        email: agent.email,
        country: 'Nigeria',
        countries: ['Nigeria'],
        specialties: ['Corporate Law'],
        languages: ['English'],
        experience_years: 5,
        hourly_rate: 50,
        currency: 'USD',
        bar_number: 'BAR-2024-002',
        license_country: 'Nigeria',
      }
      
      const result = await agentMarketplaceApi.register(payload)
      
      expect(result.error).toBeDefined()
    })
  })

  describe('Agent Availability', () => {
    it('agent is available initially', async () => {
      const { data: agentData } = await agentMarketplaceApi.getAgentDetails(agent.id)
      
      expect(agentData.is_available).toBe(true)
    })

    it('founder can see available agents', async () => {
      const { data: agents } = await agentMarketplaceApi.getAvailableAgents('Nigeria')
      
      expect(agents).toBeDefined()
      const found = agents.some(a => a.id === agent.id)
      expect(found).toBe(true)
    })

    it('agent becomes busy when assigned to project', async () => {
      const result = await agentMarketplaceApi.assignAgentToProject(agentRequest.id, agent.id)
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      
      // Check agent is now busy
      const { data: agentData } = await agentMarketplaceApi.getAgentDetails(agent.id)
      expect(agentData.is_available).toBe(false)
    })

    it('busy agent does not appear in available list', async () => {
      const { data: agents } = await agentMarketplaceApi.getAvailableAgents('Nigeria')
      
      const found = agents.some(a => a.id === agent.id)
      expect(found).toBe(false)
    })

    it('agent becomes available when project is completed', async () => {
      await agentMarketplaceApi.completeProject(agentRequest.id, agent.id)
      
      const { data: agentData } = await agentMarketplaceApi.getAgentDetails(agent.id)
      expect(agentData.is_available).toBe(true)
    })
  })

  describe('Agent Request Flow', () => {
    let newRequest, newAgent

    beforeAll(async () => {
      // Create new agent and request
      const agentEmail = `flowagent-${Date.now()}@yopmail.com`
      const { data: aUser } = await testUtils.createTestUser(agentEmail)
      const { data: agentData } = await testUtils.createTestAgent(agentEmail, founderUser.id)
      newAgent = agentData
      
      const { data: request } = await testUtils.createTestAgentRequest(founderCompany.id)
      newRequest = request
    })

    it('founder can assign agent to request', async () => {
      const result = await agentMarketplaceApi.assignAgentToProject(newRequest.id, newAgent.id)
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
    })

    it('agent can upload draft', async () => {
      const result = await agentRequestsApi.uploadDraft(newRequest.id)
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.status).toBe('Client Review')
      expect(result.data.draft_uploaded_date).toBeDefined()
    })

    it('founder can approve agent work', async () => {
      const result = await agentRequestsApi.approve(newRequest.id)
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.status).toBe('Finalized')
      expect(result.data.client_approved_date).toBeDefined()
    })
  })
})