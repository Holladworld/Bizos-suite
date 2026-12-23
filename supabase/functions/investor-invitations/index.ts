const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

async function digest(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const auth = req.headers.get("Authorization") || "";
    if (!url || !key || !auth.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);
    const userRes = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: auth } });
    if (!userRes.ok) return json({ error: "Authentication required" }, 401);
    const user = await userRes.json();
    const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
    if (!user.id || !email || user.email_confirmed_at == null) return json({ error: "A verified email account is required" }, 403);
    const body = await req.json().catch(() => ({}));
    const operation = body?.operation;
    const headers = { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` };
    const rest = async (table: string, query: Record<string, string>, init: RequestInit = {}) => {
      const target = new URL(`${url}/rest/v1/${table}`);
      for (const [k, v] of Object.entries(query)) target.searchParams.set(k, v);
      return fetch(target, { ...init, headers: { ...headers, ...(init.headers || {}) } });
    };

    if (operation === "list" || operation === "create" || operation === "revoke") {
      const companyId = typeof body.company_id === "string" ? body.company_id : "";
      if (!UUID_RE.test(companyId)) return json({ error: "Invalid company" }, 400);
      const companyRes = await rest("companies", { select: "id", id: `eq.${companyId}`, founder_id: `eq.${user.id}` });
      const owned = await companyRes.json();
      if (!companyRes.ok || !Array.isArray(owned) || owned.length !== 1) return json({ error: "Company access denied" }, 403);

      if (operation === "list") {
        const listRes = await rest("investor_invitations", { select: "id,invited_email,status,expires_at,created_at,accepted_at,investor_document_permissions(document_id,can_view,can_download)", company_id: `eq.${companyId}`, order: "created_at.desc" });
        const rows = await listRes.json();
        return listRes.ok ? json({ invitations: rows }) : json({ error: "Unable to load invitations" }, 500);
      }
      if (operation === "revoke") {
        const id = typeof body.invitation_id === "string" ? body.invitation_id : "";
        if (!UUID_RE.test(id)) return json({ error: "Invalid invitation" }, 400);
        const revokeRes = await rest("investor_invitations", { id: `eq.${id}`, company_id: `eq.${companyId}`, status: "in.(pending,accepted)" }, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status: "revoked", revoked_at: new Date().toISOString(), revoked_by: user.id }) });
        const rows = await revokeRes.json();
        return revokeRes.ok && Array.isArray(rows) && rows.length ? json({ invitation: rows[0] }) : json({ error: "Invitation not found or already inactive" }, 404);
      }

      const inviteEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const documentIds: string[] = Array.isArray(body.document_ids) ? Array.from(new Set<string>(body.document_ids.filter((v: unknown): v is string => typeof v === "string" && UUID_RE.test(v)))) : [];
      const days = Number.isInteger(body.expires_in_days) ? Math.min(30, Math.max(1, body.expires_in_days)) : 7;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail) || !documentIds.length || documentIds.length > 100) {
        return json({ error: "Provide a valid investor email and at least one document" }, 400);
      }
      if (inviteEmail === email) {
        return json({ error: "Use a separate, verified investor account. The company owner's account cannot be invited as its own investor." }, 400);
      }

      const docsRes = await rest("governance_documents", { select: "id", id: `in.(${documentIds.join(",")})`, company_id: `eq.${companyId}`, status: "eq.Verified" });
      const docs = await docsRes.json();
      if (!docsRes.ok || !Array.isArray(docs) || docs.length !== documentIds.length) return json({ error: "Only verified documents belonging to this company can be shared" }, 400);

      const rawToken = randomToken();
      const insertRes = await rest("investor_invitations", { select: "id,invited_email,status,expires_at,created_at" }, {
        method: "POST", headers: { Prefer: "return=representation" },
        body: JSON.stringify({ company_id: companyId, invited_email: inviteEmail, token_hash: await digest(rawToken), invited_by: user.id, expires_at: new Date(Date.now() + days * 86400000).toISOString() }),
      });
      const inserted = await insertRes.json();
      if (!insertRes.ok || !Array.isArray(inserted) || inserted.length !== 1) return json({ error: "Unable to create invitation" }, 500);
      const permissionRes = await rest("investor_document_permissions", {}, {
        method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify(documentIds.map((documentId: string) => ({
          invitation_id: inserted[0].id, document_id: documentId,
          can_view: true, can_download: Array.isArray(body.download_document_ids) && body.download_document_ids.includes(documentId),
        }))),
      });
      if (!permissionRes.ok) {
        await rest("investor_invitations", { id: `eq.${inserted[0].id}` }, { method: "DELETE" });
        return json({ error: "Unable to save document permissions" }, 500);
      }
      return json({ invitation: inserted[0], token: rawToken });
    }
    return json({ error: "Unsupported operation" }, 400);
  } catch (error) {
    console.error("Investor invitation request failed", error);
    return json({ error: "Investor invitation service is temporarily unavailable" }, 500);
  }
});
