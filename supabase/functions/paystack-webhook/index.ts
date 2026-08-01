import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PLAN_MAP: Record<string, string> = {
  seed: "seed",
  growth: "growth",
  enterprise: "enterprise",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY")!;

    const event = await req.json();

    if (event.event !== "charge.success") {
      return new Response(
        JSON.stringify({ status: "ignored", event: event.event }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const reference = event.data?.reference;
    if (!reference) {
      return new Response(
        JSON.stringify({ error: "No reference in payload" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${paystackKey}`,
        },
      }
    );

    if (!verifyRes.ok) {
      return new Response(
        JSON.stringify({ error: "Verification failed" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const verifyData = await verifyRes.json();
    if (!verifyData?.status || verifyData?.data?.status !== "success") {
      return new Response(
        JSON.stringify({ status: "payment_not_successful" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const metadata = verifyData.data.metadata || {};
    const companyId = metadata.company_id;
    const plan = PLAN_MAP[metadata.plan] || "seed";

    if (!companyId) {
      return new Response(
        JSON.stringify({ error: "No company_id in metadata" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await fetch(`${supabaseUrl}/rest/v1/payments?reference=eq.${reference}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        status: "success",
        updated_at: new Date().toISOString(),
      }),
    });

    await fetch(`${supabaseUrl}/rest/v1/companies?id=eq.${companyId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        subscription_tier: plan,
        updated_at: new Date().toISOString(),
      }),
    });

    const subCheckRes = await fetch(
      `${supabaseUrl}/rest/v1/subscriptions?company_id=eq.${companyId}&select=id`,
      {
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    const existingSubs = await subCheckRes.json();

    const renewalDate = new Date();
    renewalDate.setFullYear(renewalDate.getFullYear() + 1);

    if (existingSubs && existingSubs.length > 0) {
      await fetch(
        `${supabaseUrl}/rest/v1/subscriptions?company_id=eq.${companyId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
          body: JSON.stringify({
            plan,
            status: "active",
            renewal_date: renewalDate.toISOString().split("T")[0],
          }),
        }
      );
    } else {
      await fetch(`${supabaseUrl}/rest/v1/subscriptions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({
          company_id: companyId,
          plan,
          status: "active",
          renewal_date: renewalDate.toISOString().split("T")[0],
        }),
      });
    }

    return new Response(
      JSON.stringify({ status: "success", plan, company_id: companyId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
