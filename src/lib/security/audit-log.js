/**
 * Compatibility wrapper for the unified, server-written BizOS audit trail.
 * Browser clients must never insert directly into audit_logs.
 */
import { supabase } from '../supabase'
import {
  logAuditEvent as writeAuditEvent,
  logSecurityEvent as writeSecurityEvent,
} from '../audit'

export const AUDIT_LEVELS = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical',
}

export const AUDIT_ACTIONS = {
  LOGIN: 'auth.login',
  LOGOUT: 'auth.logout',
  LOGIN_FAILED: 'security.login_failed',
  PASSWORD_RESET: 'auth.password_reset',
  PASSWORD_CHANGE: 'auth.password_change',
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',
  USER_ROLE_CHANGED: 'user.role_changed',
  COMPANY_CREATED: 'company.created',
  COMPANY_UPDATED: 'company.updated',
  COMPANY_VERIFIED: 'company.verified',
  DOCUMENT_UPLOADED: 'document.uploaded',
  DOCUMENT_VIEWED: 'document.access',
  DOCUMENT_VERIFIED: 'document.verified',
  DOCUMENT_REJECTED: 'document.rejected',
  DOCUMENT_DELETED: 'document.deleted',
  TRANSACTION_CREATED: 'transaction.created',
  TRANSACTION_UPDATED: 'transaction.updated',
  TRANSACTION_DELETED: 'transaction.deleted',
  TOKEN_GENERATED: 'token.generated',
  TOKEN_REVOKED: 'token.revoked',
  TOKEN_ACCESSED: 'token.accessed',
  RATE_LIMIT_EXCEEDED: 'security.rate_limit_exceeded',
  CSRF_FAILED: 'security.csrf_failed',
  SUSPICIOUS_ACTIVITY: 'security.suspicious_activity',
  PAYMENT_INITIATED: 'payment.initiated',
  PAYMENT_COMPLETED: 'payment.completed',
  PAYMENT_FAILED: 'payment.failed',
}

export function getAuditContext() {
  return {
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    timestamp: new Date().toISOString(),
  }
}

export async function logAuditEvent({
  company_id,
  document_id,
  action,
  actor,
  actor_id,
  details,
  level = AUDIT_LEVELS.INFO,
  metadata = {},
}) {
  return writeAuditEvent({
    company_id,
    document_id,
    action,
    actor,
    actor_id,
    details,
    severity: level,
    metadata,
  })
}

export async function logSecurityEvent({
  action,
  details,
  severity = AUDIT_LEVELS.WARNING,
  company_id,
  metadata = {},
}) {
  return writeSecurityEvent({
    event: action || AUDIT_ACTIONS.SUSPICIOUS_ACTIVITY,
    company_id,
    details,
    severity,
    metadata,
  })
}

export async function getAuditLogs({
  companyId,
  action,
  level,
  from,
  to,
  limit = 100,
  offset = 0,
}) {
  let query = supabase
    .from('audit_logs')
    .select('*')
    .order('sequence_no', { ascending: false })
    .range(Math.max(0, offset), Math.max(0, offset) + Math.min(500, Math.max(1, limit)) - 1)

  if (companyId) query = query.eq('company_id', companyId)
  if (action) query = query.eq('action', action)
  if (level) query = query.eq('severity', level)
  if (from) query = query.gte('created_at', from)
  if (to) query = query.lte('created_at', to)

  const { data, error } = await query
  return { data, error }
}

export async function checkSuspiciousActivity(companyId) {
  if (!companyId) return { suspicious: false, reason: 'Company unavailable' }
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()
  const { count, error } = await supabase
    .from('audit_logs')
    .select('id', { count: 'exact', head: true })
    .eq('action', AUDIT_ACTIONS.LOGIN_FAILED)
    .eq('company_id', companyId)
    .gte('created_at', fiveMinutesAgo)

  if (error) return { suspicious: false, error }
  if ((count || 0) > 5) {
    await logSecurityEvent({
      company_id: companyId,
      action: AUDIT_ACTIONS.SUSPICIOUS_ACTIVITY,
      details: `Multiple failed login attempts: ${count} in 5 minutes`,
      severity: AUDIT_LEVELS.WARNING,
    })
    return { suspicious: true, reason: 'Multiple failed login attempts', count }
  }
  return { suspicious: false, count: count || 0 }
}

export default {
  AUDIT_LEVELS,
  AUDIT_ACTIONS,
  logAuditEvent,
  logSecurityEvent,
  getAuditLogs,
  checkSuspiciousActivity,
}
