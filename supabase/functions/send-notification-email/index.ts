import { SmtpClient } from "npm:smtp@0.1.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface NotificationPayload {
  to: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  notification_id?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const payload: NotificationPayload = await req.json();

    if (!payload.to) {
      return new Response(
        JSON.stringify({ error: "Missing recipient email" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const smtpHost = Deno.env.get("SMTP_HOST");
    const smtpPort = parseInt(Deno.env.get("SMTP_PORT") || "587", 10);
    const smtpUser = Deno.env.get("SMTP_USER");
    const smtpPass = Deno.env.get("SMTP_PASS");
    const fromEmail = Deno.env.get("SMTP_FROM") || "notifications@bizos.africa";
    const fromName = "Bizos Suite";

    const subject = payload.title || "New notification from Bizos Suite";

    const typeLabel =
      payload.type === "chat_message"
        ? "New Chat Message"
        : payload.type === "agent_request"
        ? "New Agent Request"
        : "Notification";

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
        <div style="background: #0F172A; padding: 20px 24px; border-radius: 8px 8px 0 0;">
          <h1 style="color: #fff; font-size: 18px; margin: 0; font-weight: 600;">${typeLabel}</h1>
        </div>
        <div style="background: #fff; border: 1px solid #E5E7EB; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
          <h2 style="color: #0F172A; font-size: 16px; margin: 0 0 12px;">${payload.title}</h2>
          <p style="color: #475569; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">${payload.message}</p>
          <a href="${Deno.env.get("SUPABASE_URL") || ""}" style="display: inline-block; background: #5D2A86; color: #fff; text-decoration: none; padding: 10px 24px; border-radius: 6px; font-size: 13px; font-weight: 600;">View in Bizos Suite</a>
          <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 20px 0;" />
          <p style="color: #94A3B8; font-size: 11px; margin: 0;">You received this email because you have notifications enabled in Bizos Suite. Log in to your dashboard to manage notification preferences.</p>
        </div>
      </div>
    `;

    if (smtpHost && smtpUser && smtpPass) {
      const client = new SmtpClient();
      await client.connect({
        hostname: smtpHost,
        port: smtpPort,
        username: smtpUser,
        password: smtpPass,
      });
      await client.send({
        from: `${fromName} <${fromEmail}>`,
        to: payload.to,
        subject,
        html,
        content: payload.message,
      });
      await client.close();
    } else {
      console.log("[send-notification-email] SMTP not configured — logging notification only");
      console.log(JSON.stringify({ to: payload.to, subject, message: payload.message }));
    }

    return new Response(
      JSON.stringify({ success: true, sent: !!(smtpHost && smtpUser && smtpPass) }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[send-notification-email] Error:", err.message);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
