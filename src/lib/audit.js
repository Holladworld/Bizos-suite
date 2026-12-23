import { supabase } from './supabase'

export const AUDIT_EVENTS = {
  USER_ROLE_CHANGED: 'user.role_changed',
  USER_CREATED: 'user.created',
  USER_DELETED: 'user.deleted',
  DOCUMENT_PERMISSION_GRANTED: 'document.permission_granted',
  DOCUMENT_PERMISSION_REVOKED: 'document.permission_revoked',
  SUBSCRIPTION_UPGRADED: 'subscription.upgraded',
  SUBSCRIPTION_DOWNGRADED: 'subscription.downgraded',
  SUBSCRIPTION_CANCELLED: 'subscription.cancelled',
  API_KEY_CREATED: 'api_key.created',
  API_KEY_REVOKED: 'api_key.revoked',
  LOGIN_FAILED: 'security.login_failed',
  RATE_LIMIT_EXCEEDED: 'security.rate_limit_exceeded',
  SUSPICIOUS_ACTIVITY: 'security.suspicious_activity',
}

async function writeAuditEvent(payload) {
  const { data, error } = await supabase.functions.invoke('audit-event', { body: payload })
  if (error) {
    console.error('Audit event could not be persisted:', error.message)
    return false
  }
  return data?.success === true
}

export async function logSecurityEvent({ event, actor, target, details, company_id, severity = 'info', ip_address, user_agent, metadata = {} }) {
  return writeAuditEvent({
    action: event || 'security.event',
    company_id: company_id || null,
    target: target || actor || null,
    details: typeof details === 'string' ? details : JSON.stringify(details ?? null),
    severity,
    metadata: { ...metadata, client_ip_hint: ip_address || null, client_user_agent_hint: user_agent || null },
  })
}

export async function logAccess({ company_id, investor_id, document_id, action, ip_address, user_agent }) {
  return writeAuditEvent({
    company_id: company_id || null,
    document_id: document_id || null,
    action: action || 'document.access',
    target: investor_id || null,
    metadata: { investor_id: investor_id || null, client_ip_hint: ip_address || null, client_user_agent_hint: user_agent || null },
  })
}

export async function logAuditEvent({ company_id, document_id, action, actor, actor_id, details, metadata = {} }) {
  return writeAuditEvent({
    company_id: company_id || null,
    document_id: document_id || null,
    action: action || 'unknown',
    target: actor || actor_id || null,
    details: details || null,
    metadata,
  })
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
