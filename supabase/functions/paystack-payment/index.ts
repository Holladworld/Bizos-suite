import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PLAN_PRICES: Record<string, { amount: number; label: string }> = {
  seed: { amount: 15000, label: "Seed" },
  growth: { amount: 45000, label: "Growth" },
  enterprise: { amount: 150000, label: "Enterprise" },
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY");

    const userToken = authHeader.replace("Bearer ", "");

    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${userToken}` },
    });

    if (!userRes.ok) {
      return new Response(
        JSON.stringify({ error: "Invalid session" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const user = await userRes.json();

    const { plan, company_id, callback_url } = await req.json();

    if (!plan || !company_id) {
      return new Response(
        JSON.stringify({ error: "Plan and company_id are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!PLAN_PRICES[plan]) {
      return new Response(
        JSON.stringify({ error: "Invalid plan" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const priceInfo = PLAN_PRICES[plan];

    const companyRes = await fetch(
      `${supabaseUrl}/rest/v1/companies?id=eq.${company_id}&select=owner_id,name`,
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
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const companies = await companyRes.json();
    if (!companies || companies.length === 0) {
      return new Response(
        JSON.stringify({ error: "Company not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (companies[0].owner_id !== user.id) {
      return new Response(
        JSON.stringify({ error: "You do not own this company" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const reference = `bizos-${plan}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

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
        },
      }),
    });

    if (!paystackRes.ok) {
      const errBody = await paystackRes.text();
      return new Response(
        JSON.stringify({ error: "Paystack initialization failed", details: errBody }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const paystackData = await paystackRes.json();

    await fetch(`${supabaseUrl}/rest/v1/payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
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
      }),
    });

    return new Response(
      JSON.stringify({
        success: true,
        authorization_url: paystackData?.data?.authorization_url,
        reference,
        amount: priceInfo.amount,
        plan: priceInfo.label,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
