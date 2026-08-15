// src/__tests__/unit/api.test.js
// API layer tests - Using proper mocks

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock supabase
vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({
            maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
            limit: vi.fn(() => ({
              maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
            })),
          })),
          single: vi.fn(() => Promise.resolve({ data: null, error: null })),
        })),
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: { id: '1' }, error: null })),
        })),
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: { id: '1' }, error: null })),
          })),
        })),
      })),
      delete: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({ error: null })),
      })),
    })),
    auth: {
      getUser: vi.fn(() => Promise.resolve({ data: { user: { id: 'user-1' } } })),
      getSession: vi.fn(() => Promise.resolve({ data: { session: { access_token: 'token' } } })),
    },
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
  },
}))

// Import after mock
import { 
  companiesApi, 
  documentsApi, 
  staffApi, 
  subscriptionsApi,
  paymentsApi 
} from '../../lib/api'

describe('API Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Companies API', () => {
    it('should list companies', async () => {
      const mockData = [{ id: '1', name: 'Test Company' }]
      const { supabase } = await import('../../lib/supabase')
      supabase.from().select().order.mockResolvedValue({ data: mockData, error: null })

      const result = await companiesApi.list()
      expect(result.data).toEqual(mockData)
      expect(result.error).toBeNull()
    })

    it('should get company by id', async () => {
      const mockData = { id: '1', name: 'Test Company' }
      const { supabase } = await import('../../lib/supabase')
      supabase.from().select().eq().maybeSingle.mockResolvedValue({ data: mockData, error: null })

      const result = await companiesApi.get('1')
      expect(result.data).toEqual(mockData)
    })

    it('should create company', async () => {
      const mockData = { id: '1', name: 'New Company', owner_id: 'user-1' }
      const { supabase } = await import('../../lib/supabase')
      supabase.auth.getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
      supabase.from().insert().select().single.mockResolvedValue({ data: mockData, error: null })

      const result = await companiesApi.create({ name: 'New Company' })
      expect(result.data).toBeDefined()
      expect(result.data.owner_id).toBe('user-1')
    })
  })

  describe('Documents API', () => {
    it('should list documents for company', async () => {
      const mockData = [{ id: '1', label: 'Test Document' }]
      const { supabase } = await import('../../lib/supabase')
      supabase.from().select().eq().order.mockResolvedValue({ data: mockData, error: null })

      const result = await documentsApi.list('company-1')
      expect(result.data).toEqual(mockData)
    })

    it('should update document status', async () => {
      const mockData = { id: '1', status: 'verified' }
      const { supabase } = await import('../../lib/supabase')
      supabase.from().update().eq().select().single.mockResolvedValue({ data: mockData, error: null })

      const result = await documentsApi.updateStatus('1', 'verified')
      expect(result.data.status).toBe('verified')
    })
  })

  describe('Staff API', () => {
    it('should list staff members', async () => {
      const mockData = [{ id: '1', name: 'Staff 1' }]
      const { supabase } = await import('../../lib/supabase')
      supabase.from().select().eq().order.mockResolvedValue({ data: mockData, error: null })

      const result = await staffApi.list('company-1')
      expect(result.data).toEqual(mockData)
    })

    it('should create staff member', async () => {
      const mockData = { id: '1', name: 'New Staff', email: 'staff@yopmail.com' }
      const { supabase } = await import('../../lib/supabase')
      supabase.from().insert().select().single.mockResolvedValue({ data: mockData, error: null })

      const result = await staffApi.create({ 
        company_id: 'company-1', 
        name: 'New Staff', 
        email: 'staff@yopmail.com' 
      })
      expect(result.data).toBeDefined()
    })
  })

  describe('Subscriptions API', () => {
    it('should get subscription', async () => {
      const mockData = { plan: 'growth', status: 'active' }
      const { supabase } = await import('../../lib/supabase')
      supabase.from().select().eq().order().limit().maybeSingle.mockResolvedValue({ data: mockData, error: null })

      const result = await subscriptionsApi.get('company-1')
      expect(result.data.plan).toBe('growth')
    })
  })

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      const { supabase } = await import('../../lib/supabase')
      supabase.from().select().order.mockResolvedValue({ data: null, error: { message: 'Database error' } })

      const result = await companiesApi.list()
      expect(result.error).toBeDefined()
      expect(result.data).toBeNull()
    })

    it('should handle authentication errors', async () => {
      const { supabase } = await import('../../lib/supabase')
      supabase.auth.getUser.mockResolvedValue({ data: { user: null } })

      const result = await companiesApi.create({ name: 'Test' })
      expect(result.error).toBeDefined()
    })
  })
})