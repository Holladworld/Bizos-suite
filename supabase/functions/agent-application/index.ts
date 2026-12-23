const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const authorization = req.headers.get("Authorization") || "";
    if (!url || !key || !authorization.startsWith("Bearer ")) {
      return json({ error: "Authentication required" }, 401);
    }

    const userResponse = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key, Authorization: authorization },
    });
    if (!userResponse.ok) return json({ error: "Authentication required" }, 401);

    const user = await userResponse.json();
    const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
    if (!user.id || !email || user.email_confirmed_at == null) {
      return json({ error: "A verified email account is required" }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const fullName = typeof body?.full_name === "string"
      ? body.full_name.trim()
      : typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const country = typeof body?.country === "string" ? body.country.trim() : "Nigeria";

    if (!fullName || fullName.length > 120 || !phone || phone.length > 40 || !country || country.length > 80) {
      return json({ error: "Provide a valid name, phone number and country" }, 400);
    }

    const headers = {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${key}`,
    };
    const rest = async (query: Record<string, string>, init: RequestInit = {}) => {
      const target = new URL(`${url}/rest/v1/agents`);
      for (const [name, value] of Object.entries(query)) target.searchParams.set(name, value);
      return fetch(target, { ...init, headers: { ...headers, ...(init.headers || {}) } });
    };

    // An admin may have pre-created an agent invitation. Bind it only when its
    // email exactly matches the verified Auth email; never change its status or commission.
    const existingResponse = await rest({
      select: "id,user_id,full_name,country,status,created_at",
      email: `ilike.${email}`,
      limit: "2",
    });
    const existingRows = await existingResponse.json();
    if (!existingResponse.ok || !Array.isArray(existingRows)) {
      return json({ error: "Unable to check existing agent registration" }, 500);
    }
    if (existingRows.length > 1) {
      return json({ error: "Multiple agent records match this email; contact an administrator" }, 409);
    }
    if (existingRows.length === 1) {
      const existing = existingRows[0];
      if (existing.user_id && existing.user_id !== user.id) {
        return json({ error: "This agent record is already linked to another account" }, 409);
      }
      if (!existing.user_id) {
        const bindResponse = await rest(
          { id: `eq.${existing.id}`, user_id: "is.null" },
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({ user_id: user.id }),
          },
        );
        const boundRows = await bindResponse.json();
        if (!bindResponse.ok || !Array.isArray(boundRows) || boundRows.length !== 1) {
          return json({ error: "Unable to securely link this agent record" }, 409);
        }
        return json({ agent: boundRows[0] });
      }
      return json({ agent: existing });
    }

    const insertResponse = await rest(
      { select: "id,user_id,full_name,country,status,created_at" },
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          user_id: user.id,
          full_name: fullName,
          email,
          phone,
          country,
          commission_rate: 20,
          status: "pending",
        }),
      },
    );
    const inserted = await insertResponse.json();
    if (!insertResponse.ok || !Array.isArray(inserted) || inserted.length !== 1) {
      return json({ error: "Unable to submit agent application" }, 500);
    }
    return json({ agent: inserted[0] }, 201);
  } catch (error) {
    console.error("Agent application failed", error);
    return json({ error: "Agent application is temporarily unavailable" }, 500);
  }
});
