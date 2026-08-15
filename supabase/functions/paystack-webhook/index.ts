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

// ✅ Verify webhook signature (Paystack sends x-paystack-signature header)
async function verifyWebhookSignature(req: Request, secret: string): Promise<boolean> {
  const signature = req.headers.get("x-paystack-signature");
  if (!signature) {
    console.warn("Missing Paystack signature header");
    return false;
  }

  // Get raw body for verification
  const rawBody = await req.text();
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const bodyData = encoder.encode(rawBody);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"]
  );

  const signatureBytes = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    bodyData
  );

  const computedSignature = Array.from(new Uint8Array(signatureBytes))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");

  // Clone the request for further use
  // Store the raw body for later parsing
  const reqClone = new Request(req.url, {
    method: req.method,
    headers: req.headers,
    body: rawBody,
  });

  // Parse JSON from raw body
  const event = JSON.parse(rawBody);
  
  // Check if signature matches
  const isValid = computedSignature === signature;
  
  if (!isValid) {
    console.warn("Invalid webhook signature");
    return false;
  }

  return true;
}

// ✅ Helper to get plan price
function getPlanPrice(plan: string): number {
  const prices = {
    seed: 15000,
    growth: 45000,
    enterprise: 150000,
  };
  return prices[plan as keyof typeof prices] || 15000;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY")!;
    const webhookSecret = Deno.env.get("PAYSTACK_WEBHOOK_SECRET") || paystackKey;

    // ============================================================
    // 1. VERIFY WEBHOOK - Ensure it's from Paystack
    // ============================================================

    // ✅ Verify signature (if webhook secret is configured)
    if (webhookSecret) {
      const isValid = await verifyWebhookSignature(req, webhookSecret);
      if (!isValid) {
        return new Response(
          JSON.stringify({ error: "Invalid webhook signature" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      console.warn("PAYSTACK_WEBHOOK_SECRET not configured - skipping signature verification");
    }

    // Parse event from request (after signature verification, body is consumed)
    const event = await req.json();

    // ============================================================
    // 2. EVENT FILTER - Only process charge.success
    // ============================================================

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

    // ============================================================
    // 3. VERIFY PAYMENT - Confirm with Paystack API
    // ============================================================

    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${paystackKey}`,
        },
      }
    );

    if (!verifyRes.ok) {
      console.error("Paystack verification failed:", verifyRes.status);
      return new Response(
        JSON.stringify({ error: "Payment verification failed" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const verifyData = await verifyRes.json();
    if (!verifyData?.status || verifyData?.data?.status !== "success") {
      console.warn("Payment not successful:", verifyData);
      return new Response(
        JSON.stringify({ status: "payment_not_successful" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ============================================================
    // 4. EXTRACT PAYMENT DATA
    // ============================================================

    const metadata = verifyData.data.metadata || {};
    const companyId = metadata.company_id;
    const plan = PLAN_MAP[metadata.plan] || "seed";
    const paidAmount = verifyData.data.amount / 100; // Convert from kobo

    if (!companyId) {
      return new Response(
        JSON.stringify({ error: "No company_id in metadata" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ============================================================
    // 5. VERIFY AMOUNT - Prevent amount tampering
    // ============================================================

    const expectedAmount = getPlanPrice(plan);
    if (paidAmount !== expectedAmount) {
      console.error(`Amount mismatch: Expected ${expectedAmount}, Paid ${paidAmount}`);
      return new Response(
        JSON.stringify({ 
          error: "Amount mismatch. Payment cannot be processed.",
          expected: expectedAmount,
          paid: paidAmount,
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ============================================================
    // 6. IDEMPOTENCY - Check if already processed
    // ============================================================

    const existingPayment = await fetch(
      `${supabaseUrl}/rest/v1/payments?reference=eq.${reference}&select=status,id`,
      {
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    const existingData = await existingPayment.json();

    if (existingData && existingData.length > 0 && existingData[0].status === "success") {
      // ✅ Already processed - return success (idempotent)
      console.log(`Payment ${reference} already processed`);
      return new Response(
        JSON.stringify({ status: "already_processed", reference }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ============================================================
    // 7. UPDATE PAYMENT STATUS
    // ============================================================

    const updatePayment = await fetch(`${supabaseUrl}/rest/v1/payments?reference=eq.${reference}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        status: "success",
        updated_at: new Date().toISOString(),
        verified_amount: paidAmount,
        verified_at: new Date().toISOString(),
      }),
    });

    if (!updatePayment.ok) {
      console.error("Failed to update payment:", await updatePayment.text());
    }

    // ============================================================
    // 8. UPDATE COMPANY SUBSCRIPTION
    // ============================================================

    // ✅ Get current subscription before updating
    const companyRes = await fetch(
      `${supabaseUrl}/rest/v1/companies?id=eq.${companyId}&select=subscription_tier,name`,
      {
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    const companyData = await companyRes.json();
    const previousPlan = companyData?.[0]?.subscription_tier || "none";

    // ✅ Update company subscription
    const updateCompany = await fetch(`${supabaseUrl}/rest/v1/companies?id=eq.${companyId}`, {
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

    if (!updateCompany.ok) {
      console.error("Failed to update company:", await updateCompany.text());
    }

    // ============================================================
    // 9. UPDATE OR CREATE SUBSCRIPTION RECORD
    // ============================================================

    const subCheckRes = await fetch(
      `${supabaseUrl}/rest/v1/subscriptions?company_id=eq.${companyId}&select=id,plan`,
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
    const renewalDateStr = renewalDate.toISOString().split("T")[0];

    if (existingSubs && existingSubs.length > 0) {
      // ✅ Update existing subscription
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
            renewal_date: renewalDateStr,
            updated_at: new Date().toISOString(),
          }),
        }
      );
    } else {
      // ✅ Create new subscription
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
          renewal_date: renewalDateStr,
          created_at: new Date().toISOString(),
        }),
      });
    }

    // ============================================================
    // 10. AUDIT LOGGING
    // ============================================================

    await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        company_id: companyId,
        action: "payment.success",
        actor: "system",
        details: `Plan: ${plan}, Previous: ${previousPlan}, Reference: ${reference}, Amount: ${paidAmount}`,
      }),
    }).catch(() => {}); // Don't fail if audit fails

    console.log(`Payment successful: ${reference} - ${plan} plan for company ${companyId}`);

    return new Response(
      JSON.stringify({ 
        status: "success", 
        plan, 
        company_id: companyId,
        reference,
        amount: paidAmount,
        previous_plan: previousPlan,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Webhook error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Webhook processing failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});