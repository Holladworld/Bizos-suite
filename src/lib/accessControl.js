import { supabase } from './supabase'

export async function getCurrentProfile() {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { user: null, profile: null, error: authError || new Error('Not authenticated') }
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, company_id, role')
    .eq('id', user.id)
    .maybeSingle()
  return { user, profile, error }
}

export function isCompanyMember(profile, companyId) {
  return Boolean(profile?.company_id && companyId && profile.company_id === companyId)
}

export function isFounderOrAdmin(profile) {
  return ['founder', 'admin'].includes(profile?.role)
}

export function isAssignedAgent(profile, agentId) {
  return profile?.role === 'agent' && profile?.id === agentId
}

export async function canAccessAgentRequest(requestId) {
  const { user, profile, error } = await getCurrentProfile()
  if (error || !user || !profile) return { allowed: false, reason: 'Not authenticated' }

  const { data: request, error: requestError } = await supabase
    .from('agent_requests')
    .select('id, company_id, agent_id')
    .eq('id', requestId)
    .maybeSingle()

  if (requestError || !request) return { allowed: false, reason: 'Request not found' }
  const allowed = isCompanyMember(profile, request.company_id) || isAssignedAgent(profile, request.agent_id)
  return { allowed, reason: allowed ? null : 'You do not have access to this agent request' }
}

export async function canAccessInvestorVault(companyId) {
  const { user, profile, error } = await getCurrentProfile()
  if (error || !user || !profile) return { allowed: false, reason: 'Not authenticated' }
  if (isFounderOrAdmin(profile) && isCompanyMember(profile, companyId)) return { allowed: true, reason: null }
  return { allowed: false, reason: 'Investor access requires an approved access grant' }
}
