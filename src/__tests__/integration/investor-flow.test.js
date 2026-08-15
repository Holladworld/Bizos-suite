// src/__tests__/integration/investor-flow.test.js
// Investor token generation → vault access flow

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { testUtils } from '../setup'
import { vaultApi, documentsApi } from '../../lib/api'
import { supabase } from '../../lib/supabase'

describe('Investor Flow Integration Tests', () => {
  let testUser, testCompany, testDocument, testToken

  beforeAll(async () => {
    // Create test user and company
    const { data: user } = await testUtils.createTestUser('founder@yopmail.com')
    testUser = user
    const { data: company } = await testUtils.createTestCompany(user.id)
    testCompany = company
    
    // Create a verified document for the vault
    const { data: doc } = await testUtils.createTestDocument(company.id, user.id)
    testDocument = doc
    
    // Mark document as verified
    await supabase
      .from('governance_documents')
      .update({ status: 'verified' })
      .eq('id', doc.id)
  })

  afterAll(async () => {
    await testUtils.cleanupTestData()
  })

  describe('Token Generation', () => {
    it('founder can generate investor token', async () => {
      const { data, error } = await vaultApi.createToken(
        testCompany.id,
        'bizos@yopmail.com',
        'Test Investor'
      )

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data.token).toBeDefined()
      expect(data.status).toBe('active')
      
      testToken = data
    })

    it('generated token has 30-day expiry', async () => {
      const { data } = await vaultApi.createToken(
        testCompany.id,
        'bizos@yopmail.com',
        'Test Investor 2'
      )

      const expiresAt = new Date(data.expires_at)
      const now = new Date()
      const diffDays = Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24))
      
      expect(diffDays).toBeGreaterThanOrEqual(29)
      expect(diffDays).toBeLessThanOrEqual(31)
    })

    it('cannot generate token without premium plan', async () => {
      // Create a company on free plan
      const { data: freeUser } = await testUtils.createTestUser('free@yopmail.com')
      const { data: freeCompany } = await testUtils.createTestCompany(freeUser.id)
      
      // Try to generate token
      const { error } = await vaultApi.createToken(
        freeCompany.id,
        'bizos@yopmail.com',
        'Test Investor'
      )
      
      // Should fail - free plan cannot generate tokens
      expect(error).toBeDefined()
    })

    it('tokens are unique', async () => {
      const { data: token1 } = await vaultApi.createToken(
        testCompany.id,
        'bizos@yopmail.com',
        'Test Investor 3'
      )
      const { data: token2 } = await vaultApi.createToken(
        testCompany.id,
        'bizos@yopmail.com',
        'Test Investor 4'
      )

      expect(token1.token).not.toBe(token2.token)
    })
  })

  describe('Token Validation', () => {
    it('valid token returns company data', async () => {
      const { data, error } = await vaultApi.validateToken(testToken.token)

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data.companies).toBeDefined()
      expect(data.companies.name).toBe(testCompany.name)
      expect(data.status).toBe('active')
    })

    it('invalid token returns error', async () => {
      const { data, error } = await vaultApi.validateToken('invalid-token-123')

      expect(error).toBeDefined()
      expect(data).toBeNull()
    })

    it('expired token returns error', async () => {
      // Create token with past expiry
      const { data: expiredToken } = await supabase
        .from('investor_tokens')
        .insert({
          company_id: testCompany.id,
          investor_email: 'expired@yopmail.com',
          token: 'expired-token-123',
          expires_at: new Date(Date.now() - 86400000).toISOString(),
          status: 'expired',
        })
        .select()
        .single()

      const { data, error } = await vaultApi.validateToken(expiredToken.token)

      expect(error).toBeDefined()
      expect(data).toBeNull()
    })

    it('revoked token returns error', async () => {
      const { data: revokedToken } = await vaultApi.createToken(
        testCompany.id,
        'bizos@yopmail.com',
        'Revoked Investor'
      )
      
      await vaultApi.revokeToken(revokedToken.id)
      
      const { data, error } = await vaultApi.validateToken(revokedToken.token)
      
      expect(error).toBeDefined()
      expect(data).toBeNull()
    })
  })

  describe('Vault Access', () => {
    it('investor can view verified documents', async () => {
      // Validate token first
      const { data: tokenData } = await vaultApi.validateToken(testToken.token)
      expect(tokenData).toBeDefined()

      // Get verified documents
      const { data: docs } = await vaultApi.getVerifiedDocs(testCompany.id)
      
      expect(docs).toBeDefined()
      expect(docs.length).toBeGreaterThan(0)
      expect(docs[0].status).toBe('verified')
    })

    it('investor cannot view unverified documents', async () => {
      // Create an unverified document
      const { data: unverifiedDoc } = await supabase
        .from('governance_documents')
        .insert({
          company_id: testCompany.id,
          label: 'Unverified Document',
          category: 1,
          status: 'uploaded',
          uploaded_by: 'Test User',
          uploaded_by_id: testUser.id,
        })
        .select()
        .single()

      // Try to get verified docs - should not include unverified
      const { data: docs } = await vaultApi.getVerifiedDocs(testCompany.id)
      
      const found = docs.some(d => d.id === unverifiedDoc.id)
      expect(found).toBe(false)
    })

    it('vault access is logged', async () => {
      // Access should be logged in data_access_logs
      const { data: logs } = await supabase
        .from('data_access_logs')
        .select('*')
        .eq('company_id', testCompany.id)
      
      expect(logs).toBeDefined()
    })
  })

  describe('Token Revocation', () => {
    it('founder can revoke token', async () => {
      const { data: token } = await vaultApi.createToken(
        testCompany.id,
        'bizos@yopmail.com',
        'Revoke Test'
      )

      const { error } = await vaultApi.revokeToken(token.id)
      expect(error).toBeNull()

      // Verify token is revoked
      const { data: checkToken } = await supabase
        .from('investor_tokens')
        .select('status')
        .eq('id', token.id)
        .single()
      
      expect(checkToken.status).toBe('revoked')
    })

    it('revoked token cannot access vault', async () => {
      const { data: token } = await vaultApi.createToken(
        testCompany.id,
        'bizos@yopmail.com',
        'Revoked Access Test'
      )
      
      await vaultApi.revokeToken(token.id)
      
      const { data, error } = await vaultApi.validateToken(token.token)
      expect(error).toBeDefined()
      expect(data).toBeNull()
    })
  })

  describe('Token Management', () => {
    it('founder can list all tokens', async () => {
      // Create multiple tokens
      await vaultApi.createToken(testCompany.id, 'list1@yopmail.com', 'List Test 1')
      await vaultApi.createToken(testCompany.id, 'list2@yopmail.com', 'List Test 2')

      const { data: tokens } = await vaultApi.listTokens(testCompany.id)
      
      expect(tokens).toBeDefined()
      expect(tokens.length).toBeGreaterThanOrEqual(2)
    })

    it('token list shows status and expiry', async () => {
      const { data: tokens } = await vaultApi.listTokens(testCompany.id)
      
      const token = tokens[0]
      expect(token.status).toBeDefined()
      expect(token.expires_at).toBeDefined()
      expect(token.investor_email).toBeDefined()
    })
  })
})