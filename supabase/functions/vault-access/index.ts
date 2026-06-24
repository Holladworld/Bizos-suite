import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");
    const path = url.pathname;

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Token is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const headers = {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    };

    // Validate token
    const tokenRes = await fetch(
      `${supabaseUrl}/rest/v1/investor_tokens?select=*,companies!inner(*)&token=eq.${token}&status=eq.active`,
      { headers }
    );

    if (!tokenRes.ok) {
      return new Response(
        JSON.stringify({ error: "Failed to validate token" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tokenData = await tokenRes.json();
    if (!tokenData || tokenData.length === 0) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const record = tokenData[0];
    const company = record.companies;

    // Log access
    await fetch(`${supabaseUrl}/rest/v1/data_access_logs`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        company_id: company.id,
        action: "vault_access",
        user_agent: req.headers.get("user-agent") || null,
      }),
    });

    // Return company metadata + verified docs only
    if (path.includes("/docs")) {
      const docsRes = await fetch(
        `${supabaseUrl}/rest/v1/governance_documents?company_id=eq.${company.id}&status=in.(verified,awaiting)&select=id,label,category,status,file_name,created_at,updated_at`,
        { headers }
      );
      const docs = await docsRes.json();
      return new Response(
        JSON.stringify({ company: { name: company.name, country: company.country }, documents: docs }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Default: return company read-only data
    return new Response(
      JSON.stringify({
        company: {
          id: company.id,
          name: company.name,
          country: company.country,
          currency: company.currency,
          industry: company.industry,
          governance_score: company.governance_score,
          readiness_score: company.readiness_score,
        },
        token_info: {
          investor_email: record.investor_email,
          investor_name: record.investor_name,
          expires_at: record.expires_at,
        },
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
