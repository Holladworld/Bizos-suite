import { supabase } from '../lib/supabase'

/**
 * Shared document-access guard.
 * Keeps the user-facing reason clear while preserving company isolation.
 */
export async function getDocumentAccess(companyId) {
  if (!companyId) {
    return {
      allowed: false,
      error: 'Set up or select a company before uploading documents. Documents are securely stored under a company.',
    }
  }

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { allowed: false, error: 'Please sign in before managing documents.' }
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('company_id, role')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !profile) {
    return {
      allowed: false,
      error: 'We could not load your account profile. Please refresh and try again.',
    }
  }

  if (profile.role === 'admin') {
    return { allowed: true, profile, user }
  }

  if (!profile.company_id) {
    return {
      allowed: false,
      error: 'Create or join a company before uploading documents. Once your company is set up, return here and try again.',
    }
  }

  if (profile.company_id !== companyId) {
    return {
      allowed: false,
      error: 'You do not have permission to manage documents for this company.',
    }
  }

  return { allowed: true, profile, user }
}
