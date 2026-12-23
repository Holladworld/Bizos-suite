import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// ============================================================
// CORS CONFIGURATION (UNIFIED)
// ============================================================

const ALLOWED_ORIGINS = [
  'https://bizos.vobels.com.ng',
  'https://bizossuite.com',
  'https://www.bizossuite.com',
  'http://localhost:5173',
  'http://localhost:5174',
]

function getCorsHeaders(origin: string = '') {
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
    "Content-Type": "application/json",
  }
}

// ============================================================
// PLAN PRICES
// ============================================================

const PLAN_PRICES: Record<string, { amount: number; label: string }> = {
  seed: { amount: 15000, label: "Seed" },
  growth: { amount: 45000, label: "Growth" },
  enterprise: { amount: 150000, label: "Enterprise" },
};

function generateReference(userId: string, plan: string, companyId: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).slice(2, 8);
  return `bizos-${plan}-${companyId.slice(0, 8)}-${timestamp}-${random}`;
}

// ============================================================
// HANDLER
// ============================================================

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') || '';
  const corsHeaders = getCorsHeaders(origin);

  // Handle OPTIONS (CORS preflight)
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    // 1. AUTHENTICATION
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: corsHeaders }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY");

    if (!paystackKey) {
      console.error("PAYSTACK_SECRET_KEY not configured");
      return new Response(
        JSON.stringify({ error: "Payment service not configured" }),
        { status: 500, headers: corsHeaders }
      );
    }

    const userToken = authHeader.replace("Bearer ", "");

    // Get authenticated user
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${userToken}` },
    });

    if (!userRes.ok) {
      return new Response(
        JSON.stringify({ error: "Invalid session" }),
        { status: 401, headers: corsHeaders }
      );
    }

    const user = await userRes.json();
    const { plan, company_id, callback_url } = await req.json();

    // 2. VALIDATION
    if (!plan || !company_id) {
      return new Response(
        JSON.stringify({ error: "Plan and company_id are required" }),
        { status: 400, headers: corsHeaders }
      );
    }

    if (!PLAN_PRICES[plan]) {
      return new Response(
        JSON.stringify({ error: "Invalid plan selected" }),
        { status: 400, headers: corsHeaders }
      );
    }

    const priceInfo = PLAN_PRICES[plan];

    // 3. COMPANY VERIFICATION
    const companyRes = await fetch(
      `${supabaseUrl}/rest/v1/companies?id=eq.${company_id}&select=founder_id,company_name,subscription_tier`,
      {
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );

    if (!companyRes.ok) {
      return new Response(
        JSON.stringify({ error: "Company not found" }),
        { status: 404, headers: corsHeaders }
      );
    }

    const companies = await companyRes.json();
    if (!companies || companies.length === 0) {
      return new Response(
        JSON.stringify({ error: "Company not found" }),
        { status: 404, headers: corsHeaders }
      );
    }

    if (companies[0].founder_id !== user.id) {
      return new Response(
        JSON.stringify({ error: "You do not own this company" }),
        { status: 403, headers: corsHeaders }
      );
    }

    // 4. DUPLICATE PREVENTION
    if (companies[0].subscription_tier === plan) {
      return new Response(
        JSON.stringify({ 
          error: `Already on the ${plan} plan. Upgrade to a different plan.` 
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    const pendingCheck = await fetch(
      `${supabaseUrl}/rest/v1/payments?company_id=eq.${company_id}&plan=eq.${plan}&status=eq.pending&select=reference,created_at`,
      {
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    const pendingPayments = await pendingCheck.json();
    
    if (pendingPayments && pendingPayments.length > 0) {
      const pending = pendingPayments[0];
      const elapsed = Date.now() - new Date(pending.created_at).getTime();
      const tenMinutes = 10 * 60 * 1000;
      
      if (elapsed < tenMinutes) {
        return new Response(
          JSON.stringify({ 
            error: "A pending payment already exists. Please wait or contact support.",
            reference: pending.reference,
          }),
          { status: 400, headers: corsHeaders }
        );
      }
    }

    // 5. CREATE PAYMENT
    const reference = generateReference(user.id, plan, company_id);

    const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${paystackKey}`,
      },
      body: JSON.stringify({
        email: user.email,
        amount: priceInfo.amount * 100,
        currency: "NGN",
        reference,
        callback_url: callback_url || `${supabaseUrl}/functions/v1/paystack-payment`,
        metadata: {
          company_id,
          plan,
          user_id: user.id,
          environment: Deno.env.get("ENVIRONMENT") || "production",
          timestamp: new Date().toISOString(),
        },
      }),
    });

    if (!paystackRes.ok) {
      const errBody = await paystackRes.text();
      console.error("Paystack error:", errBody);
      return new Response(
        JSON.stringify({ error: "Payment initialization failed. Please try again." }),
        { status: 502, headers: corsHeaders }
      );
    }

    const paystackData = await paystackRes.json();

    if (!paystackData.status || !paystackData.data?.authorization_url) {
      console.error("Paystack invalid response:", paystackData);
      return new Response(
        JSON.stringify({ error: "Invalid response from payment provider" }),
        { status: 502, headers: corsHeaders }
      );
    }

    // 6. STORE PAYMENT BEFORE RETURNING THE CHECKOUT URL.
    // The webhook only activates a subscription for a matching pending row.
    const storePayment = await fetch(`${supabaseUrl}/rest/v1/payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        company_id,
        user_id: user.id,
        reference,
        amount: priceInfo.amount,
        currency: "NGN",
        plan,
        status: "pending",
        paystack_access_code: paystackData?.data?.access_code || null,
        created_at: new Date().toISOString(),
      }),
    });

    if (!storePayment.ok) {
      console.error("Could not persist pending payment record", storePayment.status);
      return new Response(
        JSON.stringify({ error: "Could not prepare the payment. Please try again." }),
        { status: 502, headers: corsHeaders }
      );
    }

    // ✅ Log audit event
    await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        company_id,
        action: "payment.initiated",
        actor: user.email || user.id,
        actor_id: user.id,
        details: `Plan: ${plan}, Reference: ${reference}, Amount: ${priceInfo.amount}`,
      }),
    }).catch(() => {});

    return new Response(
      JSON.stringify({
        success: true,
        authorization_url: paystackData.data.authorization_url,
        reference,
        amount: priceInfo.amount,
        plan: priceInfo.label,
      }),
      { status: 200, headers: corsHeaders }
    );
    
  } catch (err) {
    console.error("Payment initialization error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Payment initialization failed" }),
      { status: 500, headers: getCorsHeaders(req.headers.get('origin') || '') }
    );
  }
});