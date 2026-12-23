import { createClient } from '@supabase/supabase-js'

const isTest = import.meta.env.MODE === 'test'
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || (isTest ? 'http://127.0.0.1:54321' : undefined)
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || (isTest ? 'test-anon-key' : undefined)

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    flowType: 'pkce',
  },
})

export async function getUser() {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getCompany(userId) {
  if (!userId) return null
  const { data: owned, error: ownerError } = await supabase
    .from('companies')
    .select('*')
    .eq('founder_id', userId)
    .maybeSingle()
  if (ownerError) return null
  if (owned) return { ...owned, name: owned.company_name }

  const { data: membership, error } = await supabase
    .from('staff_members')
    .select('companies(*)')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()
  if (error || !membership?.companies) return null
  return { ...membership.companies, name: membership.companies.company_name }
}

export async function getRole(userId) {
  if (!userId) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()
  if (error) return null
  return data?.role || 'founder'
}
