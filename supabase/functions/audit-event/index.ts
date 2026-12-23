const ALLOWED_ORIGINS = new Set([
  "https://bizos.vobels.com.ng",
  "https://bizossuite.com",
  "https://www.bizossuite.com",
  "http://localhost:5173",
  "http://localhost:5174",
]);

const ALLOWED_ACTIONS = new Set([
  "auth.login", "auth.logout", "auth.login_failed", "auth.password_reset", "auth.password_change",
  "user.created", "user.updated", "user.deleted", "user.role_changed",
  "company.created", "company.updated", "company.verified",
  "document.uploaded", "document.status_changed", "document.verified",
  "document.rejected", "document.deleted", "document.staff_upload_approved",
  "document.permission_granted", "document.permission_revoked", "document.access",
  "transaction.created", "transaction.updated", "transaction.deleted",
  "token.generated", "token.revoked", "token.accessed",
  "api_key.created", "api_key.revoked",
  "subscription.upgraded", "subscription.downgraded", "subscription.cancelled",
  "security.login_failed", "security.rate_limit_exceeded", "security.suspicious_activity",
]);

const ADMIN_ONLY = new Set([
  "user.created", "user.updated", "user.deleted", "user.role_changed",
  "company.verified", "document.verified", "api_key.created", "api_key.revoked",
]);
const OWNER_OR_ADMIN_ONLY = new Set([
  "company.updated", "document.status_changed", "document.rejected", "document.deleted",
  "document.staff_upload_approved", "document.permission_granted", "document.permission_revoked",
  "subscription.upgraded", "subscription.downgraded", "subscription.cancelled",
  "transaction.created", "transaction.updated", "transaction.deleted",
  "token.generated", "token.revoked", "token.accessed",
]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function headers(origin: string) {
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://bizos.vobels.com.ng";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
}
function json(body: unknown, status = 200, origin = "") {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const auth = req.headers.get("Authorization") || "";
    if (!url || !key) return json({ error: "Audit service unavailable" }, 500, origin);
    if (!auth.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401, origin);

    const userRes = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key, Authorization: auth },
    });
    if (!userRes.ok) return json({ error: "Authentication required" }, 401, origin);
    const user = await userRes.json();
    if (!user?.id || !UUID_RE.test(user.id)) return json({ error: "Authentication required" }, 401, origin);

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ error: "Invalid audit payload" }, 400, origin);
    }

    const companyId = typeof body.company_id === "string" ? body.company_id : "";
    const documentId = typeof body.document_id === "string" ? body.document_id : "";
    const action = typeof body.action === "string" ? body.action.trim().slice(0, 120) : "";
    if (!ALLOWED_ACTIONS.has(action)) return json({ error: "Unsupported audit action" }, 400, origin);
    if (companyId && !UUID_RE.test(companyId)) return json({ error: "Invalid company" }, 400, origin);
    if (documentId && !UUID_RE.test(documentId)) return json({ error: "Invalid document" }, 400, origin);
    if (documentId && !companyId) return json({ error: "Company required for document events" }, 400, origin);

    const restHeaders = { apikey: key, Authorization: `Bearer ${key}` };
    const profileUrl = new URL(`${url}/rest/v1/profiles`);
    profileUrl.searchParams.set("id", `eq.${user.id}`);
    profileUrl.searchParams.set("select", "role");
    const profileRes = await fetch(profileUrl, { headers: restHeaders });
    if (!profileRes.ok) return json({ error: "Unable to validate actor permissions" }, 503, origin);
    const profiles = await profileRes.json();
    const isAdmin = Array.isArray(profiles) && profiles.some((profile: { role?: string }) => profile.role === "admin");

    let isOwner = false;
    let isMember = false;
    if (companyId) {
      const ownerUrl = new URL(`${url}/rest/v1/companies`);
      ownerUrl.searchParams.set("id", `eq.${companyId}`);
      ownerUrl.searchParams.set("founder_id", `eq.${user.id}`);
      ownerUrl.searchParams.set("select", "id");
      const memberUrl = new URL(`${url}/rest/v1/staff_members`);
      memberUrl.searchParams.set("company_id", `eq.${companyId}`);
      memberUrl.searchParams.set("user_id", `eq.${user.id}`);
      memberUrl.searchParams.set("select", "id");
      const [ownerRes, memberRes] = await Promise.all([
        fetch(ownerUrl, { headers: restHeaders }),
        fetch(memberUrl, { headers: restHeaders }),
      ]);
      if (!ownerRes.ok || !memberRes.ok) return json({ error: "Unable to validate company membership" }, 503, origin);
      const owners = await ownerRes.json();
      const members = await memberRes.json();
      isOwner = Array.isArray(owners) && owners.length > 0;
      isMember = Array.isArray(members) && members.length > 0;
      if (!isAdmin && !isOwner && !isMember) return json({ error: "Company access denied" }, 403, origin);
    } else if (!isAdmin) {
      return json({ error: "Company context is required for this audit event" }, 400, origin);
    }

    if (ADMIN_ONLY.has(action) && !isAdmin) return json({ error: "Platform administrator access required" }, 403, origin);
    if (OWNER_OR_ADMIN_ONLY.has(action) && !isAdmin && !isOwner) {
      return json({ error: "Company owner access required" }, 403, origin);
    }

    if (documentId && action !== "document.deleted") {
      const docUrl = new URL(`${url}/rest/v1/governance_documents`);
      docUrl.searchParams.set("id", `eq.${documentId}`);
      docUrl.searchParams.set("company_id", `eq.${companyId}`);
      docUrl.searchParams.set("select", "id");
      const docRes = await fetch(docUrl, { headers: restHeaders });
      if (!docRes.ok) return json({ error: "Unable to validate document ownership" }, 503, origin);
      const docs = await docRes.json();
      if (!Array.isArray(docs) || docs.length !== 1) return json({ error: "Document access denied" }, 403, origin);
    }

    const metadata = body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)
      ? body.metadata
      : {};
    if (JSON.stringify(metadata).length > 8192) return json({ error: "Audit metadata is too large" }, 413, origin);
    const details = typeof body.details === "string"
      ? body.details.slice(0, 4000)
      : JSON.stringify(body.details ?? null).slice(0, 4000);
    const severity = ["info", "warning", "error", "critical"].includes(body.severity)
      ? body.severity
      : "info";

    const record = {
      company_id: companyId || null,
      document_id: documentId || null,
      action,
      event: action,
      actor: typeof user.email === "string" ? user.email.slice(0, 320) : user.id,
      actor_id: user.id,
      target: typeof body.target === "string" ? body.target.slice(0, 300) : null,
      details,
      severity,
      metadata,
      ip_address: req.headers.get("cf-connecting-ip") || null,
      user_agent: req.headers.get("user-agent") || null,
    };

    const saved = await fetch(`${url}/rest/v1/audit_logs`, {
      method: "POST",
      headers: { ...restHeaders, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(record),
    });
    if (!saved.ok) {
      console.error("Audit insert failed", saved.status);
      return json({ error: "Audit record could not be saved" }, 503, origin);
    }
    return json({ success: true }, 200, origin);
  } catch (error) {
    console.error("Audit event failed", error);
    return json({ error: "Audit service temporarily unavailable" }, 500, origin);
  }
});
