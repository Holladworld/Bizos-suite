import { supabase } from '../../../lib/supabase'

export async function POST({ email, company_id }) {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const response = await fetch(`${supabaseUrl}/functions/v1/magic-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, company_id }),
  })
  return response.json()
}

export default { POST }
