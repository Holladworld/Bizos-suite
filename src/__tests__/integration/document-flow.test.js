// src/__tests__/integration/document-flow.test.js
// Document upload → verification → approval flow

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { supabase } from '../../lib/supabase'
import { documentsApi, documentPermissionsApi } from '../../lib/api'

// Test utilities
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

  async createTestDocument(companyId, userId, status = 'uploaded') {
    const { data, error } = await supabase
      .from('governance_documents')
      .insert({
        company_id: companyId,
        label: 'Test Document',
        category: 1,
        status: status,
        uploaded_by: 'Test User',
        uploaded_by_id: userId,
        file_name: 'test.pdf',
      })
      .select()
      .single()
    return { data, error }
  },

  async createTestStaff(companyId, userId) {
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        email: 'bizos@yopmail.com',
        role: 'staff',
        company_id: companyId,
        full_name: 'Test Staff',
        onboarding_complete: true,
      })
      .select()
      .single()
    return { data, error }
  },

  async cleanupTestData() {
    await supabase.from('governance_documents').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('companies').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  }
}

describe('Document Flow Integration Tests', () => {
  let testUser, testCompany, testDocument, testStaff, testStaffUser

  beforeAll(async () => {
    // Create test user
    const { data: user } = await testUtils.createTestUser(`founder-${Date.now()}@yopmail.com`)
    testUser = user
    
    // Create test company
    const { data: company } = await testUtils.createTestCompany(user.id)
    testCompany = company
    
    // Create test document
    const { data: doc } = await testUtils.createTestDocument(company.id, user.id)
    testDocument = doc
    
    // Create test staff
    const staffEmail = `staff-${Date.now()}@yopmail.com`
    const { data: staffUser } = await testUtils.createTestUser(staffEmail)
    testStaffUser = staffUser
    const { data: staff } = await testUtils.createTestStaff(company.id, staffUser.id)
    testStaff = staff
  })

  afterAll(async () => {
    await testUtils.cleanupTestData()
  })

  describe('Document Upload', () => {
    it('should upload document with valid file', async () => {
      const file = new File(['test content'], 'test-doc.pdf', { type: 'application/pdf' })
      
      const result = await documentsApi.upload(file, {
        company_id: testCompany.id,
        label: 'Integration Test Document',
        category: 1,
        uploaded_by: 'Test User',
      })

      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.label).toBe('Integration Test Document')
      expect(result.data.status).toBe('uploaded')
    })

    it('should reject file exceeding size limit', async () => {
      const largeFile = new File(['x'.repeat(11 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' })
      
      const result = await documentsApi.upload(largeFile, {
        company_id: testCompany.id,
        label: 'Large Document',
        category: 1,
        uploaded_by: 'Test User',
      })

      expect(result.error).toBeDefined()
      expect(result.error.message).toContain('exceeds')
    })

    it('should reject invalid file type', async () => {
      const badFile = new File(['content'], 'malware.exe', { type: 'application/x-msdownload' })
      
      const result = await documentsApi.upload(badFile, {
        company_id: testCompany.id,
        label: 'Bad Document',
        category: 1,
        uploaded_by: 'Test User',
      })

      expect(result.error).toBeDefined()
      expect(result.error.message).toContain('not allowed')
    })

    it('should sanitize document names', async () => {
      const file = new File(['content'], 'Bad <script> File.pdf', { type: 'application/pdf' })
      
      const result = await documentsApi.upload(file, {
        company_id: testCompany.id,
        label: 'Bad <script> File',
        category: 1,
        uploaded_by: 'Test User',
      })

      expect(result.data).toBeDefined()
      expect(result.data.file_name).not.toContain('<script>')
    })
  })

  describe('Staff Upload Flow', () => {
    let staffDocument

    it('staff uploads document → pending founder review', async () => {
      const file = new File(['staff content'], 'staff-doc.pdf', { type: 'application/pdf' })
      
      const result = await documentsApi.upload(file, {
        company_id: testCompany.id,
        label: 'Staff Test Document',
        category: 1,
        uploaded_by: testStaffUser?.email || 'Staff User',
      })

      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.status).toBe('pending_founder_review')
      expect(result.data.uploaded_by_role).toBe('staff')
      
      staffDocument = result.data
    })

    it('founder can view pending staff documents', async () => {
      const { data, error } = await documentsApi.getPendingFounderReview(testCompany.id)
      
      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data.length).toBeGreaterThan(0)
      
      const found = data.some(d => d.id === staffDocument.id)
      expect(found).toBe(true)
    })

    it('founder approves staff document', async () => {
      const result = await documentsApi.approveStaffDocument(staffDocument.id)
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.status).toBe('uploaded')
      expect(result.data.founder_approved_at).toBeDefined()
    })

    it('founder rejects staff document with reason', async () => {
      // Create another staff document
      const file = new File(['reject content'], 'reject-doc.pdf', { type: 'application/pdf' })
      const { data: rejectDoc } = await documentsApi.upload(file, {
        company_id: testCompany.id,
        label: 'Reject Test Document',
        category: 1,
        uploaded_by: testStaffUser?.email || 'Staff User',
      })

      const result = await documentsApi.rejectStaffDocument(rejectDoc.id, 'Invalid format - please resubmit')
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.status).toBe('rejected')
      expect(result.data.reject_reason).toBe('Invalid format - please resubmit')
    })
  })

  describe('Document Permissions', () => {
    let permissionDoc

    beforeAll(async () => {
      const file = new File(['perm content'], 'perm-doc.pdf', { type: 'application/pdf' })
      const { data } = await documentsApi.upload(file, {
        company_id: testCompany.id,
        label: 'Permission Test Document',
        category: 1,
        uploaded_by: 'Test User',
      })
      permissionDoc = data
    })

    it('founder can grant view permission to staff', async () => {
      const result = await documentPermissionsApi.grantPermission(
        permissionDoc.id,
        testStaffUser.id,
        'view',
        testUser.id
      )
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
    })

    it('staff can view document with permission', async () => {
      const result = await documentPermissionsApi.checkPermission(
        permissionDoc.id,
        testStaffUser.id,
        'view'
      )
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.permission_type).toBe('view')
    })

    it('staff without permission cannot view document', async () => {
      // Create another staff
      const otherEmail = `other-${Date.now()}@yopmail.com`
      const { data: otherUser } = await testUtils.createTestUser(otherEmail)
      await testUtils.createTestStaff(testCompany.id, otherUser.id)
      
      const result = await documentPermissionsApi.checkPermission(
        permissionDoc.id,
        otherUser.id,
        'view'
      )
      
      expect(result.data).toBeNull()
    })

    it('founder can revoke permission', async () => {
      const result = await documentPermissionsApi.revokePermission(
        permissionDoc.id,
        testStaffUser.id,
        'view'
      )
      
      expect(result.error).toBeNull()
    })

    it('staff cannot view after revocation', async () => {
      const result = await documentPermissionsApi.checkPermission(
        permissionDoc.id,
        testStaffUser.id,
        'view'
      )
      
      expect(result.data).toBeNull()
    })
  })

  describe('Document Verification Flow', () => {
    let verifyDoc

    beforeAll(async () => {
      const file = new File(['verify content'], 'verify-doc.pdf', { type: 'application/pdf' })
      const { data } = await documentsApi.upload(file, {
        company_id: testCompany.id,
        label: 'Verification Test Document',
        category: 1,
        uploaded_by: 'Test User',
      })
      verifyDoc = data
    })

    it('document starts as uploaded', async () => {
      const { data } = await documentsApi.get(verifyDoc.id)
      expect(data.status).toBe('uploaded')
    })

    it('platform admin can verify document', async () => {
      const result = await documentsApi.verify(verifyDoc.id)
      
      expect(result.error).toBeNull()
      expect(result.data).toBeDefined()
      expect(result.data.status).toBe('verified')
      expect(result.data.verified_at).toBeDefined()
    })

    it('verified document appears in verified list', async () => {
      const { data } = await documentsApi.list(testCompany.id)
      
      const verified = data.filter(d => d.id === verifyDoc.id)
      expect(verified.length).toBe(1)
      expect(verified[0].status).toBe('verified')
    })
  })

  describe('Document Deletion', () => {
    let deleteDoc

    beforeAll(async () => {
      const file = new File(['delete content'], 'delete-doc.pdf', { type: 'application/pdf' })
      const { data } = await documentsApi.upload(file, {
        company_id: testCompany.id,
        label: 'Delete Test Document',
        category: 1,
        uploaded_by: 'Test User',
      })
      deleteDoc = data
    })

    it('founder can delete document', async () => {
      const result = await documentsApi.remove(deleteDoc.id)
      
      expect(result.error).toBeNull()
    })

    it('deleted document is removed from list', async () => {
      const { data } = await documentsApi.list(testCompany.id)
      
      const found = data.some(d => d.id === deleteDoc.id)
      expect(found).toBe(false)
    })
  })
})