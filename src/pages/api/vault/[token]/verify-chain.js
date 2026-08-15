import { supabase } from '../../../../../lib/supabase'

export async function GET(token) {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, action, actor, details, created_at')
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) return { error: error.message, data: null }
  const chain = (data || []).map((entry, i) => ({
    ...entry,
    hash: btoa(`${entry.id}:${entry.action}:${entry.created_at}`).slice(0, 16),
    prevHash: i > 0 ? btoa(`${data[i-1].id}:${data[i-1].action}:${data[i-1].created_at}`).slice(0, 16) : '0000000000000000',
  }))
  return { data: chain, error: null }
}

export default { GET }
