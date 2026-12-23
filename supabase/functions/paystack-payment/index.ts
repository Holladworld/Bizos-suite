const ALLOWED_ORIGINS = [
  'https://bizos.vobels.com.ng',
  'https://bizossuite.com',
  'https://www.bizossuite.com',
  'http://localhost:5173',
  'http://localhost:5174',
]
const PLAN_PRICES: Record<string, { amount: number; label: string }> = {
  seed: { amount: 15000, label: 'Seed' },
  growth: { amount: 45000, label: 'Growth' },
  enterprise: { amount: 150000, label: 'Enterprise' },
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
function cors(origin: string) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
    'Vary': 'Origin',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  }
}
function json(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: cors(origin) })
}
function generateReference(userId: string, plan: string, companyId: string) {
  return `bizos-${plan}-${companyId.slice(0,8)}-${Date.now()}-${crypto.randomUUID().slice(0,8)}`
}
async function rpc(url: string, key: string, name: string, body: Record<string, unknown>) {
  return fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  })
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') || ''
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin)
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const paystackKey = Deno.env.get('PAYSTACK_SECRET_KEY')
    const auth = req.headers.get('Authorization') || ''
    if (!supabaseUrl || !serviceKey || !anonKey || !paystackKey) {
      console.error('Payment function is missing server configuration')
      return json({ error: 'Payment service is not configured' }, 500, origin)
    }
    if (!auth.startsWith('Bearer ')) return json({ error: 'Authentication required' }, 401, origin)
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: auth } })
    if (!userRes.ok) return json({ error: 'Invalid session' }, 401, origin)
    const user = await userRes.json()
    const body = await req.json().catch(() => ({}))
    const plan = typeof body.plan === 'string' ? body.plan : ''
    const companyId = typeof body.company_id === 'string' ? body.company_id : ''
    if (!UUID_RE.test(companyId) || !PLAN_PRICES[plan]) return json({ error: 'A valid company and plan are required' }, 400, origin)

    const reference = generateReference(user.id, plan, companyId)
    const reserveRes = await rpc(supabaseUrl, serviceKey, 'reserve_paystack_checkout', {
      p_company_id: companyId, p_user_id: user.id, p_plan: plan,
      p_amount: PLAN_PRICES[plan].amount, p_reference: reference,
    })
    if (!reserveRes.ok) {
      console.error('Checkout reservation failed', reserveRes.status)
      return json({ error: 'Unable to reserve checkout. Please try again.' }, 503, origin)
    }
    const reservation = await reserveRes.json()
    if (reservation?.status === 'pending_exists') {
      const existingRes = await fetch(
        `${supabaseUrl}/rest/v1/payments?reference=eq.${encodeURIComponent(reservation.reference)}&select=reference,company_id,user_id,plan,amount,currency,authorization_url,status`,
        { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } },
      )
      const existingRows = existingRes.ok ? await existingRes.json() : []
      const existing = Array.isArray(existingRows) ? existingRows[0] : null
      if (!existing || existing.company_id !== companyId || existing.user_id !== user.id) {
        return json({ error: 'The pending payment could not be recovered safely. Please contact support.', reference: reservation.reference }, 503, origin)
      }

      // A previous webhook may have been missed. Verify with Paystack and process idempotently.
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reservation.reference)}`,
        { headers: { Authorization: `Bearer ${paystackKey}` } },
      )
      if (verifyRes.ok) {
        const verifyData = await verifyRes.json()
        const verifiedPayment = verifyData?.data
        if (verifyData?.status === true && verifiedPayment?.status === 'success') {
          if (verifiedPayment.reference !== reservation.reference ||
              verifiedPayment.currency !== 'NGN' ||
              verifiedPayment.amount !== Number(existing.amount) * 100) {
            return json({ error: 'The verified payment does not match the pending BizOS checkout.', reference: reservation.reference }, 409, origin)
          }
          const recovered = await rpc(supabaseUrl, serviceKey, 'process_paystack_payment', {
            p_reference: reservation.reference,
            p_company_id: existing.company_id,
            p_user_id: existing.user_id,
            p_plan: existing.plan,
            p_amount: Number(existing.amount),
            p_currency: existing.currency,
          })
          if (recovered.ok) {
            const recoveredData = await recovered.json()
            if (recoveredData?.status === 'success' || recoveredData?.status === 'already_processed') {
              return json({
                success: true, already_paid: true, reference: reservation.reference,
                amount: Number(existing.amount), plan: PLAN_PRICES[existing.plan]?.label || existing.plan,
              }, 200, origin)
            }
          }
          return json({ error: 'Payment was verified but subscription recovery is pending. Please retry shortly.', reference: reservation.reference }, 503, origin)
        }
      }

      if (typeof existing.authorization_url === 'string' && existing.authorization_url.startsWith('https://')) {
        return json({
          success: true, authorization_url: existing.authorization_url,
          reference: existing.reference, amount: Number(existing.amount),
          plan: PLAN_PRICES[existing.plan]?.label || existing.plan,
        }, 200, origin)
      }
      return json({ error: 'A checkout is already being prepared. Please retry in a moment.', reference: reservation.reference }, 409, origin)
    }
    if (reservation?.status === 'company_access_denied') return json({ error: 'Company access denied' }, 403, origin)
    if (reservation?.status === 'already_subscribed') return json({ error: 'Company is already subscribed to this plan' }, 409, origin)
    if (reservation?.status === 'unsupported_currency') return json({ error: 'Paystack checkout is currently available for NGN subscriptions only.' }, 400, origin)
    if (reservation?.status !== 'reserved') return json({ error: 'Invalid checkout request' }, 400, origin)

    let callbackUrl = 'https://bizos.vobels.com.ng/billing'
    if (typeof body.callback_url === 'string') {
      try {
        const candidate = new URL(body.callback_url)
        if (ALLOWED_ORIGINS.includes(candidate.origin)) callbackUrl = candidate.toString()
      } catch { /* use the fixed BizOS billing return URL */ }
    }

    const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${paystackKey}` },
      body: JSON.stringify({
        email: user.email,
        amount: PLAN_PRICES[plan].amount * 100,
        currency: 'NGN',
        reference,
        callback_url: callbackUrl,
        metadata: { company_id: companyId, plan, user_id: user.id },
      }),
    })
    if (!paystackRes.ok) {
      const errorText = await paystackRes.text()
      console.error('Paystack initialization failed', paystackRes.status, errorText.slice(0,500))
      await rpc(supabaseUrl, serviceKey, 'release_paystack_checkout', { p_reference: reference, p_user_id: user.id }).catch(() => null)
      return json({ error: 'Payment initialization failed. Please try again.' }, 502, origin)
    }
    const paystackData = await paystackRes.json()
    if (paystackData?.status !== true || typeof paystackData?.data?.authorization_url !== 'string') {
      await rpc(supabaseUrl, serviceKey, 'release_paystack_checkout', { p_reference: reference, p_user_id: user.id }).catch(() => null)
      return json({ error: 'Invalid response from payment provider' }, 502, origin)
    }

    const stored = await fetch(`${supabaseUrl}/rest/v1/payments?reference=eq.${encodeURIComponent(reference)}&status=eq.pending`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, Prefer: 'return=minimal' },
      body: JSON.stringify({ paystack_access_code: paystackData.data.access_code || null, authorization_url: paystackData.data.authorization_url, updated_at: new Date().toISOString() }),
    })
    if (!stored.ok) {
      console.error('Checkout access code could not be persisted', stored.status)
      await rpc(supabaseUrl, serviceKey, 'release_paystack_checkout', { p_reference: reference, p_user_id: user.id }).catch(() => null)
      return json({ error: 'Payment checkout could not be prepared. Please contact support with your payment reference.', reference }, 502, origin)
    }

    await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      body: JSON.stringify({
        company_id: companyId, action: 'payment.initiated', actor: user.email || user.id,
        actor_id: user.id, details: `Plan: ${plan}, Reference: ${reference}, Amount: ${PLAN_PRICES[plan].amount}`,
      }),
    }).catch(() => null)

    return json({
      success: true, authorization_url: paystackData.data.authorization_url,
      reference, amount: PLAN_PRICES[plan].amount, plan: PLAN_PRICES[plan].label,
    }, 200, origin)
  } catch (error) {
    console.error('Payment initialization error', error)
    return json({ error: 'Payment initialization failed' }, 500, origin)
  }
})
