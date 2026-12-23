const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};
function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
async function digest(value: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function encodePath(path: string) {
  return path.split("/").map((part) => encodeURIComponent(part)).join("/");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!/^[a-f0-9]{64}$/i.test(token)) return response({ error: "Invalid or expired invitation" }, 404);
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const auth = req.headers.get("Authorization") || "";
    if (!url || !key) return response({ error: "Vault access is temporarily unavailable" }, 500);
    if (!auth.startsWith("Bearer ")) return response({ error: "Sign in with the invited email address to continue" }, 401);

    const userRes = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: auth } });
    if (!userRes.ok) return response({ error: "Sign in with the invited email address to continue" }, 401);
    const user = await userRes.json();
    const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
    if (!user.id || !email || user.email_confirmed_at == null) return response({ error: "Verify your email address before opening this invitation" }, 403);

    const headers = { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` };
    const query = new URL(`${url}/rest/v1/investor_invitations`);
    query.searchParams.set("select", "id,company_id,invited_email,expires_at,status,companies!inner(id,company_name,country,currency,industry,governance_score)");
    query.searchParams.set("token_hash", `eq.${await digest(token)}`);
    query.searchParams.set("status", "in.(pending,accepted)");
    query.searchParams.set("expires_at", `gt.${new Date().toISOString()}`);
    const inviteRes = await fetch(query, { headers });
    if (!inviteRes.ok) return response({ error: "Unable to validate invitation" }, 500);
    const invitations = await inviteRes.json();
    if (!Array.isArray(invitations) || invitations.length !== 1) return response({ error: "Invalid or expired invitation" }, 404);
    const invite = invitations[0];
    if (String(invite.invited_email).trim().toLowerCase() !== email) return response({ error: "This invitation was issued to a different email address" }, 403);

    const identityRes = await fetch(`${url}/rest/v1/investor_identities?on_conflict=user_id`, {
      method: "POST",
      headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ user_id: user.id, email, display_name: user.user_metadata?.full_name || null, last_seen_at: new Date().toISOString() }),
    });
    const identities = await identityRes.json();
    if (!identityRes.ok || !Array.isArray(identities) || identities.length !== 1) return response({ error: "Unable to establish investor identity" }, 500);
    const identity = identities[0];

    const acceptRes = await fetch(`${url}/rest/v1/rpc/accept_investor_invitation`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        p_invitation_id: invite.id,
        p_user_id: user.id,
        p_email: email,
      }),
    });
    const accepted = acceptRes.ok ? await acceptRes.json() : false;
    if (!acceptRes.ok || accepted !== true) {
      return response({ error: "This invitation is no longer active or does not match your verified email" }, 403);
    }

    const permissionsUrl = new URL(`${url}/rest/v1/investor_document_permissions`);
    permissionsUrl.searchParams.set("select", "can_view,can_download,governance_documents!inner(id,document_name,category,status,file_url,updated_at)");
    permissionsUrl.searchParams.set("invitation_id", `eq.${invite.id}`);
    permissionsUrl.searchParams.set("can_view", "eq.true");
    const permissionRes = await fetch(permissionsUrl, { headers });
    if (!permissionRes.ok) return response({ error: "Unable to load shared documents" }, 500);
    const permissions = await permissionRes.json();
    const documents = await Promise.all((Array.isArray(permissions) ? permissions : []).map(async (permission: Record<string, any>) => {
      const doc = permission.governance_documents;
      if (!doc || doc.status !== "Verified") return null;
      const path = typeof doc.file_url === "string" ? doc.file_url : "";
      let signed_url: string | null = null;
      if (path && path.startsWith(`${invite.company_id}/`) && !path.includes("..") && !path.startsWith("/") && !/^https?:\/\//i.test(path)) {
        const signRes = await fetch(`${url}/storage/v1/object/sign/company_documents/${encodePath(path)}`, {
          method: "POST", headers, body: JSON.stringify({ expiresIn: 300 }),
        });
        if (signRes.ok) {
          const signed = await signRes.json();
          if (typeof signed.signedURL === "string") signed_url = new URL(signed.signedURL, url).toString();
        }
      }
      return { id: doc.id, label: doc.document_name, category: doc.category, status: doc.status, file_name: doc.document_name, updated_at: doc.updated_at, can_view: true, can_download: permission.can_download === true, signed_url };
    }));
    const company = { ...invite.companies, name: invite.companies.company_name };
    const auditUrl = `${url}/rest/v1/rpc/record_investor_access`;
    const auditHeaders = { ...headers, Prefer: "return=minimal" };
    const auditBase = {
      p_company_id: company.id,
      p_investor_id: user.id,
      p_invitation_id: invite.id,
      p_ip_address: req.headers.get("cf-connecting-ip") || null,
      p_user_agent: req.headers.get("user-agent") || null,
    };
    const accessibleDocuments = documents.filter(
      (doc): doc is NonNullable<typeof doc> => doc !== null && typeof doc.signed_url === "string",
    );
    const accessEvents = [
      { ...auditBase, p_document_id: null, p_action: "investor_invitation_access" },
      ...accessibleDocuments.map((doc) => ({
        ...auditBase,
        p_document_id: doc.id,
        p_action: "investor_document_url_issued",
      })),
    ];
    const auditResults = await Promise.all(accessEvents.map((event) =>
      fetch(auditUrl, {
        method: "POST",
        headers: auditHeaders,
        body: JSON.stringify(event),
      })
    ));
    const failedAudit = auditResults.find((result) => !result.ok);
    if (failedAudit) {
      console.error("Investor vault access could not be audited", failedAudit.status);
      return response({ error: "Vault access could not be recorded. Please try again." }, 503);
    }
    return response({ company, documents: documents.filter(Boolean), investor: { email, name: identity.display_name }, invitation: { id: invite.id, expires_at: invite.expires_at } });
  } catch (error) {
    console.error("Investor vault access failed", error);
    return response({ error: "Vault access is temporarily unavailable" }, 500);
  }
});
