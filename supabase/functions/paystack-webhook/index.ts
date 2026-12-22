import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Paystack-Signature",
  "Cache-Control": "no-store",
};

const PLAN_IDS = new Set(["seed", "growth", "enterprise"]);

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (!/^[a-f0-9]{128}$/i.test(a) || !/^[a-f0-9]{128}$/i.test(b)) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifySignature(rawBody: string, signature: string, secret: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(rawBody),
  );
  const expected = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return constantTimeHexEqual(expected, signature);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY");
  const webhookSecret = Deno.env.get("PAYSTACK_WEBHOOK_SECRET") || paystackKey;

  if (!supabaseUrl || !serviceKey || !paystackKey || !webhookSecret) {
    console.error("Paystack webhook is missing required server configuration");
    return jsonResponse({ error: "Payment webhook is not configured" }, 500);
  }

  // Read the body exactly once. The same bytes are authenticated and parsed.
  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature") || "";
  if (!signature || !(await verifySignature(rawBody, signature, webhookSecret))) {
    return jsonResponse({ error: "Invalid webhook signature" }, 401);
  }

  let event: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ error: "Invalid event payload" }, 400);
    }
    event = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  if (event.event !== "charge.success") {
    return jsonResponse({ status: "ignored", event: event.event ?? null });
  }

  const eventData = event.data;
  if (!eventData || typeof eventData !== "object" || Array.isArray(eventData)) {
    return jsonResponse({ error: "Invalid payment event data" }, 400);
  }
  const eventPayment = eventData as Record<string, unknown>;
  const reference = typeof eventPayment.reference === "string" ? eventPayment.reference : "";
  if (!reference || reference.length > 200) {
    return jsonResponse({ error: "Invalid payment reference" }, 400);
  }

  try {
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${paystackKey}` } },
    );

    if (!verifyRes.ok) {
      console.error("Paystack transaction verification failed", verifyRes.status);
      return jsonResponse({ error: "Payment verification temporarily failed" }, 502);
    }

    const verified = await verifyRes.json();
    const payment = verified?.data;
    if (verified?.status !== true || payment?.status !== "success") {
      return jsonResponse({ status: "payment_not_successful" });
    }

    if (payment.reference !== reference) {
      console.error("Paystack verification returned a different reference");
      return jsonResponse({ error: "Payment reference mismatch" }, 400);
    }
    if (payment.currency !== "NGN" || !Number.isSafeInteger(payment.amount) || payment.amount <= 0) {
      return jsonResponse({ error: "Unsupported or invalid payment amount" }, 400);
    }

    const metadata = payment.metadata;
    const companyId = typeof metadata?.company_id === "string" ? metadata.company_id : "";
    const userId = typeof metadata?.user_id === "string" ? metadata.user_id : "";
    const plan = typeof metadata?.plan === "string" ? metadata.plan : "";
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!companyId || !uuidPattern.test(companyId) || !userId || !uuidPattern.test(userId)) {
      return jsonResponse({ error: "Missing or invalid company or user metadata" }, 400);
    }
    if (!PLAN_IDS.has(plan)) {
      return jsonResponse({ error: "Missing or invalid plan metadata" }, 400);
    }

    // Paystack reports kobo; the BizOS payments table stores NGN.
    const amountNaira = payment.amount / 100;
    if (!Number.isFinite(amountNaira)) {
      return jsonResponse({ error: "Invalid payment amount" }, 400);
    }

    const processRes = await fetch(`${supabaseUrl}/rest/v1/rpc/process_paystack_payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        p_reference: reference,
        p_company_id: companyId,
        p_user_id: userId,
        p_plan: plan,
        p_amount: amountNaira,
        p_currency: payment.currency,
      }),
    });

    if (!processRes.ok) {
      console.error("Atomic payment processing failed", processRes.status);
      return jsonResponse({ error: "Payment processing temporarily failed" }, 502);
    }

    const result = await processRes.json();
    const status = result?.status;
    if (status === "success" || status === "already_processed") {
      return jsonResponse({ status, reference });
    }

    if (status === "payment_not_found" || status === "payment_mismatch" || status === "invalid_payment_state" || status === "invalid_payload") {
      console.error("Verified Paystack payment did not match a processable BizOS payment", status);
      return jsonResponse({ error: "Payment does not match a pending BizOS payment" }, 409);
    }

    console.error("Unexpected payment processor response");
    return jsonResponse({ error: "Payment processing failed" }, 502);
  } catch (error) {
    console.error("Paystack webhook processing failed", error);
    return jsonResponse({ error: "Payment processing temporarily failed" }, 500);
  }
});
