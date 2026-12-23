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

const LEGACY_DOCUMENT_ACTIONS = {
  Uploaded: 'document.uploaded',
  'Platform Verified': 'document.verified',
  Rejected: 'document.rejected',
  Deleted: 'document.deleted',
  'Founder Approved Staff Upload': 'document.staff_upload_approved',
}

function normalizeAction(action) {
  if (LEGACY_DOCUMENT_ACTIONS[action]) return LEGACY_DOCUMENT_ACTIONS[action]
  if (typeof action === 'string' && /^Status changed to (Uploaded|Pending Review|Verified|Rejected)$/.test(action)) {
    return 'document.status_changed'
  }
  return action
}

async function writeAuditEvent(payload) {
  const { data, error } = await supabase.functions.invoke('audit-event', { body: payload })
  if (error) {
    console.error('Audit event could not be persisted:', error.message)
    return false
  }
  return data?.success === true
}

export async function logSecurityEvent({ event, target, details, company_id, severity = 'info', metadata = {} }) {
  return writeAuditEvent({
    action: event || AUDIT_EVENTS.SUSPICIOUS_ACTIVITY,
    company_id: company_id || null,
    target: target || null,
    details: typeof details === 'string' ? details : JSON.stringify(details ?? null),
    severity,
    metadata,
  })
}

export async function logAccess({ company_id, investor_id, document_id, action, user_agent }) {
  return writeAuditEvent({
    company_id: company_id || null,
    document_id: document_id || null,
    action: action || 'document.access',
    target: investor_id || null,
    metadata: { investor_id: investor_id || null },
    user_agent: user_agent || null,
  })
}

export async function logAuditEvent({ company_id, document_id, action, actor, actor_id, target, details, severity = 'info', metadata = {} }) {
  return writeAuditEvent({
    company_id: company_id || null,
    document_id: document_id || null,
    action: normalizeAction(action || 'unknown'),
    target: target || null,
    details: details || null,
    severity,
    metadata: {
      ...metadata,
      legacy_actor_label: actor || null,
      legacy_actor_id_hint: actor_id || null,
    },
  })
}

export async function fetchAuditLogs(companyId) {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('company_id', companyId)
    .order('sequence_no', { ascending: false })
    .limit(100)
  if (error) throw error
  return data || []
}
