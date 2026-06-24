import { supabase } from './supabase'

export async function logAccess({ company_id, investor_id, document_id, action, ip_address, user_agent }) {
  try {
    const { error } = await supabase
      .from('data_access_logs')
      .insert({
        company_id: company_id || null,
        investor_id: investor_id || null,
        document_id: document_id || null,
        action: action || 'unknown',
        ip_address: ip_address || null,
        user_agent: user_agent || null,
      })
    if (error) console.error('Failed to log access:', error.message)
    return !error
  } catch (err) {
    console.error('Audit log error:', err)
    return false
  }
}

export async function logAuditEvent({ company_id, document_id, action, actor, actor_id, details }) {
  try {
    const { error } = await supabase
      .from('audit_logs')
      .insert({
        company_id: company_id || null,
        document_id: document_id || null,
        action: action || 'unknown',
        actor: actor || 'system',
        actor_id: actor_id || null,
        details: details || null,
      })
    if (error) console.error('Failed to log audit event:', error.message)
    return !error
  } catch (err) {
    console.error('Audit log error:', err)
    return false
  }
}

export async function fetchAuditLogs(companyId) {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw error
  return data || []
}
