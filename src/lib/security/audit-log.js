/**
 * Audit Log - Enhanced audit logging with security context
 */

import { supabase } from '../supabase'

// Audit log levels
export const AUDIT_LEVELS = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical',
}

// Audit action types
export const AUDIT_ACTIONS = {
  // Authentication
  LOGIN: 'auth.login',
  LOGOUT: 'auth.logout',
  LOGIN_FAILED: 'auth.login_failed',
  PASSWORD_RESET: 'auth.password_reset',
  PASSWORD_CHANGE: 'auth.password_change',
  
  // User management
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',
  USER_ROLE_CHANGED: 'user.role_changed',
  
  // Company
  COMPANY_CREATED: 'company.created',
  COMPANY_UPDATED: 'company.updated',
  COMPANY_VERIFIED: 'company.verified',
  
  // Documents
  DOCUMENT_UPLOADED: 'document.uploaded',
  DOCUMENT_VIEWED: 'document.viewed',
  DOCUMENT_VERIFIED: 'document.verified',
  DOCUMENT_REJECTED: 'document.rejected',
  DOCUMENT_DELETED: 'document.deleted',
  
  // Transactions
  TRANSACTION_CREATED: 'transaction.created',
  TRANSACTION_UPDATED: 'transaction.updated',
  TRANSACTION_DELETED: 'transaction.deleted',
  
  // Tokens
  TOKEN_GENERATED: 'token.generated',
  TOKEN_REVOKED: 'token.revoked',
  TOKEN_ACCESSED: 'token.accessed',
  
  // Security
  RATE_LIMIT_EXCEEDED: 'security.rate_limit_exceeded',
  CSRF_FAILED: 'security.csrf_failed',
  SUSPICIOUS_ACTIVITY: 'security.suspicious_activity',
  
  // Payments
  PAYMENT_INITIATED: 'payment.initiated',
  PAYMENT_COMPLETED: 'payment.completed',
  PAYMENT_FAILED: 'payment.failed',
}

// Audit context
export function getAuditContext() {
  return {
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
    ip: null, // IP is captured by Supabase RLS
    sessionId: sessionStorage.getItem('session_id'),
  }
}

// Log audit event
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
  try {
    const context = getAuditContext()
    
    const { error } = await supabase
      .from('audit_logs')
      .insert({
        company_id: company_id || null,
        document_id: document_id || null,
        action: action || 'unknown',
        actor: actor || 'system',
        actor_id: actor_id || null,
        details: details || null,
        level: level,
        metadata: {
          ...metadata,
          ...context,
        },
      })
    
    if (error) {
      console.error('Failed to log audit event:', error.message)
      return false
    }
    
    return true
  } catch (err) {
    console.error('Audit log error:', err)
    return false
  }
}

// Log security event
export async function logSecurityEvent({
  action,
  details,
  severity = AUDIT_LEVELS.WARNING,
  metadata = {},
}) {
  return logAuditEvent({
    action: action || AUDIT_ACTIONS.SUSPICIOUS_ACTIVITY,
    actor: 'security',
    details,
    level: severity,
    metadata,
  })
}

// Get audit logs with filtering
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
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)
  
  if (companyId) {
    query = query.eq('company_id', companyId)
  }
  
  if (action) {
    query = query.eq('action', action)
  }
  
  if (level) {
    query = query.eq('level', level)
  }
  
  if (from) {
    query = query.gte('created_at', from)
  }
  
  if (to) {
    query = query.lte('created_at', to)
  }
  
  const { data, error } = await query
  return { data, error }
}

// Check for suspicious activity
export async function checkSuspiciousActivity(companyId) {
  const now = new Date()
  const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000)
  
  // Check for failed login attempts
  const { data: failedLogins } = await supabase
    .from('audit_logs')
    .select('count')
    .eq('action', AUDIT_ACTIONS.LOGIN_FAILED)
    .eq('company_id', companyId)
    .gte('created_at', fiveMinutesAgo.toISOString())
  
  const failedCount = failedLogins?.[0]?.count || 0
  
  if (failedCount > 5) {
    await logSecurityEvent({
      action: AUDIT_ACTIONS.SUSPICIOUS_ACTIVITY,
      details: `Multiple failed login attempts: ${failedCount} in 5 minutes`,
      severity: AUDIT_LEVELS.WARNING,
    })
    return { suspicious: true, reason: 'Multiple failed login attempts' }
  }
  
  return { suspicious: false }
}

export default {
  AUDIT_LEVELS,
  AUDIT_ACTIONS,
  logAuditEvent,
  logSecurityEvent,
  getAuditLogs,
  checkSuspiciousActivity,
}