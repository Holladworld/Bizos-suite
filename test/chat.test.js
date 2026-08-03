import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock supabase before importing chatApi
vi.mock('../src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({
            maybeSingle: vi.fn(() => ({ data: null, error: null })),
          })),
          maybeSingle: vi.fn(() => ({ data: null, error: null })),
        })),
        order: vi.fn(() => ({ data: [], error: null })),
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => ({ data: { id: 'msg-1' }, error: null })),
        })),
      })),
      update: vi.fn(() => ({ error: null })),
    })),
  },
}))

vi.mock('../src/lib/audit', () => ({
  logAuditEvent: vi.fn(() => Promise.resolve(true)),
}))

import { chatApi } from '../src/lib/chatApi'

describe('Chat Permissions and Data Isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('canInitiateChat blocks when agent has not accepted (status Open)', async () => {
    const { supabase } = await import('../src/lib/supabase')
    supabase.from.mockReturnValueOnce({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() => ({
            data: { status: 'Open', agent_id: null, company_id: 'comp-1' },
            error: null,
          })),
        })),
      })),
    })

    const result = await chatApi.canInitiateChat('user-1', 'req-1')
    expect(result.allowed).toBe(false)
    expect(result.reason).toContain('not accepted')
  })

  it('canInitiateChat allows when agent has accepted (status Assigned)', async () => {
    const { supabase } = await import('../src/lib/supabase')
    supabase.from.mockReturnValueOnce({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() => ({
            data: { status: 'Assigned', agent_id: 'agent-1', company_id: 'comp-1' },
            error: null,
          })),
        })),
      })),
    })

    const result = await chatApi.canInitiateChat('user-1', 'req-1')
    expect(result.allowed).toBe(true)
    expect(result.agentId).toBe('agent-1')
  })

  it('canInitiateChat blocks when request not found', async () => {
    const { supabase } = await import('../src/lib/supabase')
    supabase.from.mockReturnValueOnce({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() => ({ data: null, error: null })),
        })),
      })),
    })

    const result = await chatApi.canInitiateChat('user-1', 'req-1')
    expect(result.allowed).toBe(false)
    expect(result.reason).toBe('Request not found')
  })

  it('canInitiateChat allows for Client Review status', async () => {
    const { supabase } = await import('../src/lib/supabase')
    supabase.from.mockReturnValueOnce({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() => ({
            data: { status: 'Client Review', agent_id: 'agent-1', company_id: 'comp-1' },
            error: null,
          })),
        })),
      })),
    })

    const result = await chatApi.canInitiateChat('user-1', 'req-1')
    expect(result.allowed).toBe(true)
  })

  it('canInitiateChat allows for Finalized status', async () => {
    const { supabase } = await import('../src/lib/supabase')
    supabase.from.mockReturnValueOnce({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() => ({
            data: { status: 'Finalized', agent_id: 'agent-1', company_id: 'comp-1' },
            error: null,
          })),
        })),
      })),
    })

    const result = await chatApi.canInitiateChat('user-1', 'req-1')
    expect(result.allowed).toBe(true)
  })
})
