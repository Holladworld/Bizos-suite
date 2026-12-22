import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function encodeStoragePath(path: string) {
  return path.split("/").map((part) => encodeURIComponent(part)).join("/");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return jsonResponse({ error: "Invalid or expired token" }, 404);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      console.error("Vault access function is missing required Supabase configuration");
      return jsonResponse({ error: "Vault access is temporarily unavailable" }, 500);
    }

    const headers = {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    };

    const tokenUrl = new URL(`${supabaseUrl}/rest/v1/investor_tokens`);
    tokenUrl.searchParams.set(
      "select",
      "id,company_id,investor_email,investor_name,expires_at,companies!inner(id,name,country,currency,industry,governance_score,readiness_score)",
    );
    tokenUrl.searchParams.set("token", `eq.${token}`);
    tokenUrl.searchParams.set("status", "eq.active");
    tokenUrl.searchParams.set("expires_at", `gt.${new Date().toISOString()}`);

    const tokenRes = await fetch(tokenUrl, { headers });
    if (!tokenRes.ok) {
      console.error("Vault token lookup failed", tokenRes.status);
      return jsonResponse({ error: "Vault access is temporarily unavailable" }, 500);
    }

    const tokenRows = await tokenRes.json();
    if (!Array.isArray(tokenRows) || tokenRows.length !== 1) {
      return jsonResponse({ error: "Invalid or expired token" }, 404);
    }

    const record = tokenRows[0];
    const company = record.companies;
    if (!company?.id) return jsonResponse({ error: "Invalid or expired token" }, 404);

    // Only verified evidence is made available to investors.
    const docsUrl = new URL(`${supabaseUrl}/rest/v1/governance_documents`);
    docsUrl.searchParams.set(
      "select",
      "id,label,category,status,file_name,file_url,created_at,updated_at",
    );
    docsUrl.searchParams.set("company_id", `eq.${company.id}`);
    docsUrl.searchParams.set("status", "eq.verified");
    docsUrl.searchParams.set("order", "category.asc");

    const docsRes = await fetch(docsUrl, { headers });
    if (!docsRes.ok) {
      console.error("Vault document lookup failed", docsRes.status);
      return jsonResponse({ error: "Unable to load verified documents" }, 500);
    }

    const rows = await docsRes.json();
    const documents = await Promise.all((Array.isArray(rows) ? rows : []).map(async (doc: Record<string, unknown>) => {
      const path = typeof doc.file_url === "string" ? doc.file_url : "";
      let signed_url: string | null = null;
      if (
        path &&
        path.startsWith(`${company.id}/`) &&
        !path.includes("..") &&
        !path.startsWith("/") &&
        !/^https?:\/\//i.test(path)
      ) {
        const signRes = await fetch(
          `${supabaseUrl}/storage/v1/object/sign/company_documents/${encodeStoragePath(path)}`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({ expiresIn: 300 }),
          },
        );
        if (signRes.ok) {
          const signed = await signRes.json();
          if (typeof signed.signedURL === "string") {
            signed_url = new URL(signed.signedURL, supabaseUrl).toString();
          }
        } else {
          console.error("Unable to sign an investor document", signRes.status);
        }
      }
      return {
        id: doc.id,
        label: doc.label,
        category: doc.category,
        status: doc.status,
        file_name: doc.file_name,
        created_at: doc.created_at,
        updated_at: doc.updated_at,
        signed_url,
      };
    }));

    // Record the access using the trusted server-side identity, never client-supplied actor data.
    await fetch(`${supabaseUrl}/rest/v1/data_access_logs`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        company_id: company.id,
        action: "vault_access",
        user_agent: req.headers.get("user-agent") || null,
      }),
    });

    return jsonResponse({
      company,
      documents,
      token_info: {
        investor_email: record.investor_email,
        investor_name: record.investor_name,
        expires_at: record.expires_at,
      },
    });
  } catch (err) {
    console.error("Vault access request failed", err);
    return jsonResponse({ error: "Vault access is temporarily unavailable" }, 500);
  }
});
