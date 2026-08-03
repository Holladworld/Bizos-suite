import { supabase } from '../lib/supabase'
import { recalculateScore } from '../lib/governanceScore'
import { logAuditEvent } from '../lib/audit'
import { uploadFile } from '../lib/storage'

function handleError(error, fallback = 'Operation failed') {
  const msg = error?.message || fallback
  return { error: msg, data: null }
}

export const companiesApi = {
  async list() {
    const { data, error } = await supabase.from('companies').select('*').order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async listPublic() {
    const { data, error } = await supabase
      .from('companies')
      .select('id, name, slug, country, currency, industry, governance_score, readiness_score')
      .eq('public_visibility', true)
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async get(id) {
    const { data, error } = await supabase.from('companies').select('*').eq('id', id).maybeSingle()
    return error ? handleError(error) : { data, error: null }
  },

  async getBySlug(slug) {
    const { data, error } = await supabase
      .from('companies')
      .select('id, name, slug, country, currency, industry, governance_score, readiness_score')
      .eq('slug', slug)
      .eq('public_visibility', true)
      .maybeSingle()
    return error ? handleError(error) : { data, error: null }
  },

  async create(payload) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return handleError({ message: 'Not authenticated' })
    const { data, error } = await supabase
      .from('companies')
      .insert({ ...payload, owner_id: user.id })
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async update(id, payload) {
    const { data, error } = await supabase
      .from('companies')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async toggleVisibility(id) {
    const { data: current } = await supabase.from('companies').select('public_visibility').eq('id', id).maybeSingle()
    const newVal = !current?.public_visibility
    const { data, error } = await supabase
      .from('companies')
      .update({ public_visibility: newVal, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async remove(id) {
    const { error } = await supabase.from('companies').delete().eq('id', id)
    return error ? handleError(error) : { error: null }
  },
}

export const documentsApi = {
  async list(companyId) {
    const { data, error } = await supabase
      .from('governance_documents')
      .select('*')
      .eq('company_id', companyId)
      .order('category', { ascending: true })
    return error ? handleError(error) : { data, error: null }
  },

  async queue() {
    const { data, error } = await supabase
      .from('governance_documents')
      .select('*, companies!inner(name)')
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async get(id) {
    const { data, error } = await supabase.from('governance_documents').select('*').eq('id', id).maybeSingle()
    return error ? handleError(error) : { data, error: null }
  },

  async upload(file, { company_id, label, category, uploaded_by }) {
    const { data: { user } } = await supabase.auth.getUser()
    const fileName = file?.name || `${label.toLowerCase().replace(/\s+/g, '-')}.pdf`
    const { path } = await uploadFile(file, company_id, category, fileName)
    const { data, error } = await supabase
      .from('governance_documents')
      .insert({
        company_id,
        label,
        category,
        status: 'uploaded',
        file_url: path,
        file_name: fileName,
        uploaded_by: uploaded_by || 'Founder',
        uploaded_by_id: user?.id,
      })
      .select()
      .single()
    if (!error) {
      await recalculateScore(company_id)
      await logAuditEvent({ company_id, document_id: data.id, action: 'Uploaded', actor: uploaded_by || 'Founder', actor_id: user?.id })
    }
    return error ? handleError(error) : { data, error: null }
  },

  async updateStatus(id, status, extra = {}) {
    const { data, error } = await supabase
      .from('governance_documents')
      .update({ status, ...extra, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (!error && data?.company_id) {
      await recalculateScore(data.company_id)
      await logAuditEvent({ company_id: data.company_id, document_id: id, action: `Status changed to ${status}`, details: extra.reject_reason })
    }
    return error ? handleError(error) : { data, error: null }
  },

  async verify(id) {
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase
      .from('governance_documents')
      .update({ status: 'verified', verified_by: user?.id, verified_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (!error && data?.company_id) {
      await recalculateScore(data.company_id)
      await logAuditEvent({ company_id: data.company_id, document_id: id, action: 'Platform Verified', actor: 'Platform Admin', actor_id: user?.id })
    }
    return error ? handleError(error) : { data, error: null }
  },

  async reject(id, reason) {
    const { data, error } = await supabase
      .from('governance_documents')
      .update({ status: 'rejected', reject_reason: reason, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (!error && data?.company_id) {
      await recalculateScore(data.company_id)
      await logAuditEvent({ company_id: data.company_id, document_id: id, action: 'Rejected', details: reason })
    }
    return error ? handleError(error) : { data, error: null }
  },

  async remove(id) {
    const { data } = await supabase.from('governance_documents').select('company_id').eq('id', id).maybeSingle()
    const { error } = await supabase.from('governance_documents').delete().eq('id', id)
    if (!error && data?.company_id) {
      await recalculateScore(data.company_id)
      await logAuditEvent({ company_id: data.company_id, document_id: id, action: 'Deleted' })
    }
    return error ? handleError(error) : { error: null }
  },

  async getScore(companyId) {
    const { data } = await supabase.from('governance_documents').select('status, category').eq('company_id', companyId)
    return { data, error: null }
  },
}

export const agentsApi = {
  async list() {
    const { data, error } = await supabase.from('agent_partners').select('*').order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async create(payload) {
    const { data, error } = await supabase.from('agent_partners').insert(payload).select().single()
    return error ? handleError(error) : { data, error: null }
  },

  async update(id, payload) {
    const { data, error } = await supabase.from('agent_partners').update(payload).eq('id', id).select().single()
    return error ? handleError(error) : { data, error: null }
  },
}

export const agentRequestsApi = {
  async list() {
    const { data, error } = await supabase
      .from('agent_requests')
      .select('*, companies!inner(name), lawyers(name)')
      // Note: 'lawyers' is the DB table name; UI displays 'Agent'
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async listForCompany(companyId) {
    const { data, error } = await supabase
      .from('agent_requests')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async create(payload) {
    const { data, error } = await supabase.from('agent_requests').insert(payload).select().single()
    return error ? handleError(error) : { data, error: null }
  },

  async update(id, payload) {
    const { data, error } = await supabase.from('agent_requests').update(payload).eq('id', id).select().single()
    return error ? handleError(error) : { data, error: null }
  },

  async assign(id, agentId) {
    const { data, error } = await supabase
      .from('agent_requests')
      .update({ agent_id: agentId, status: 'Assigned', assigned_date: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async uploadDraft(id) {
    const { data, error } = await supabase
      .from('agent_requests')
      .update({ status: 'Client Review', draft_uploaded_date: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async approve(id) {
    const { data, error } = await supabase
      .from('agent_requests')
      .update({ status: 'Finalized', client_approved_date: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },
}

export const accessRequestsApi = {
  async list(companyId) {
    const { data, error } = await supabase
      .from('access_requests')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async listAll() {
    const { data, error } = await supabase
      .from('access_requests')
      .select('*, companies!inner(name)')
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async create(payload) {
    const { data, error } = await supabase.from('access_requests').insert(payload).select().single()
    return error ? handleError(error) : { data, error: null }
  },

  async approve(id) {
    const { data, error } = await supabase
      .from('access_requests')
      .update({ status: 'Approved', updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async deny(id) {
    const { data, error } = await supabase
      .from('access_requests')
      .update({ status: 'Denied', updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async setStatus(id, status, accountStatus) {
    const payload = { status }
    if (accountStatus) payload.account_status = accountStatus
    const { data, error } = await supabase
      .from('access_requests')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },
}

export const vaultApi = {
  async listTokens(companyId) {
    const { data, error } = await supabase
      .from('investor_tokens')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async createToken(companyId, investorEmail, investorName) {
    const { data, error } = await supabase
      .from('investor_tokens')
      .insert({ company_id: companyId, investor_email: investorEmail, investor_name: investorName })
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async revokeToken(id) {
    const { data, error } = await supabase
      .from('investor_tokens')
      .update({ status: 'revoked' })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async validateToken(token) {
    const { data, error } = await supabase
      .from('investor_tokens')
      .select('*, companies(*)')
      .eq('token', token)
      .eq('status', 'active')
      .maybeSingle()
    return error ? handleError(error) : { data, error: null }
  },

  async getVerifiedDocs(companyId) {
    const { data, error } = await supabase
      .from('governance_documents')
      .select('*')
      .eq('company_id', companyId)
      .in('status', ['verified', 'awaiting'])
      .order('category', { ascending: true })
    return error ? handleError(error) : { data, error: null }
  },
}

export const subscriptionsApi = {
  async get(companyId) {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    return error ? handleError(error) : { data, error: null }
  },

  async createOrUpgrade(companyId, plan) {
    const { data: existing } = await supabase.from('subscriptions').select('id').eq('company_id', companyId).maybeSingle()
    if (existing) {
      const { data, error } = await supabase
        .from('subscriptions')
        .update({ plan, status: 'active', renewal_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0] })
        .eq('id', existing.id)
        .select()
        .single()
      return error ? handleError(error) : { data, error: null }
    }
    const { data, error } = await supabase
      .from('subscriptions')
      .insert({ company_id: companyId, plan, status: 'active', renewal_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0] })
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async cancel(id) {
    const { data, error } = await supabase
      .from('subscriptions')
      .update({ status: 'canceled' })
      .eq('id', id)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async list() {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*, companies!inner(name)')
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },
}

export const tokensApi = {
  async getWallet(companyId) {
    const { data, error } = await supabase
      .from('token_purchases')
      .select('token_count, status')
      .eq('company_id', companyId)
      .eq('status', 'completed')
    if (error) return handleError(error)
    const available = data?.reduce((sum, r) => sum + r.token_count, 0) || 0
    return { data: { available }, error: null }
  },

  async purchase(companyId, tokenCount, amount) {
    const { data, error } = await supabase
      .from('token_purchases')
      .insert({ company_id: companyId, token_count: tokenCount, amount, status: 'completed' })
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },
}

export const invoicesApi = {
  async list(companyId) {
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },
}

export const staffApi = {
  async list(companyId) {
    const { data, error } = await supabase
      .from('staff')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async create(payload) {
    const { data, error } = await supabase.from('staff').insert(payload).select().single()
    return error ? handleError(error) : { data, error: null }
  },

  async update(id, payload) {
    const { data, error } = await supabase.from('staff').update(payload).eq('id', id).select().single()
    return error ? handleError(error) : { data, error: null }
  },

  async remove(id) {
    const { error } = await supabase.from('staff').delete().eq('id', id)
    return error ? handleError(error) : { error: null }
  },
}

export const profilesApi = {
  async get(userId) {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    return error ? handleError(error) : { data, error: null }
  },

  async update(userId, payload) {
    const { data, error } = await supabase.rpc('update_profile_safe', {
      p_full_name: payload.full_name ?? null,
      p_phone: payload.phone ?? null,
      p_id_verification: payload.id_verification ?? null,
      p_company_id: payload.company_id ?? null,
    })
    if (error) return handleError(error)
    const { data: fresh, error: fetchErr } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    return fetchErr ? handleError(fetchErr) : { data: fresh, error: null }
  },

  async create(payload) {
    const { data, error } = await supabase.from('profiles').insert(payload).select().single()
    return error ? handleError(error) : { data, error: null }
  },
}

export const agentsLegacyApi = {
  // Alias for lawyersApi — DB table is still 'lawyers' but UI uses 'Agent'
  async list() {
    const { data, error } = await supabase.from('lawyers').select('*').order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },

  async invite(payload) {
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase
      .from('lawyers')
      .insert({ ...payload, invited_by: user?.id, status: 'invited' })
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },

  async update(id, payload) {
    const { data, error } = await supabase.from('lawyers').update(payload).eq('id', id).select().single()
    return error ? handleError(error) : { data, error: null }
  },

  async remove(id) {
    const { error } = await supabase.from('lawyers').delete().eq('id', id)
    return error ? handleError(error) : { error: null }
  },
}

export const companiesVerificationApi = {
  async setStatus(companyId, status) {
    const { data, error } = await supabase
      .from('companies')
      .update({ verification_status: status, updated_at: new Date().toISOString() })
      .eq('id', companyId)
      .select()
      .single()
    return error ? handleError(error) : { data, error: null }
  },
}

export const paymentsApi = {
  async initialize(plan, companyId, callbackUrl) {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return { data: null, error: { message: 'Not authenticated' } }
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/paystack-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ plan, company_id: companyId, callback_url: callbackUrl }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }))
      return { data: null, error: err }
    }
    const data = await res.json()
    return { data, error: null }
  },

  async list(companyId) {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
    return error ? handleError(error) : { data, error: null }
  },
}
