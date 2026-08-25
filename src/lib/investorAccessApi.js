import { supabase } from './supabase'

export const investorAccessApi = {
  async validateToken(token) {
    if (!token) return { data: null, error: { message: 'No access token provided' } }
    const { data, error } = await supabase.rpc('get_investor_vault_by_token', { lookup_token: token })
    if (error) return { data: null, error }
    return { data: data?.[0] || null, error: null }
  },

  async getVerifiedDocs(token) {
    if (!token) return { data: [], error: { message: 'No access token provided' } }
    const { data, error } = await supabase.rpc('get_investor_vault_documents', { lookup_token: token })
    return { data: data || [], error }
  },
}
