// Cloudflare Pages Function port of /api/meta-capi.js (Vercel version kept unchanged).
const ALLOWED_EVENTS = new Set([
  "PageView", "ViewContent", "Lead", "Contact", "CompleteRegistration", "InitiateCheckout",
]);

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  return normalized ? sha256(normalized) : undefined;
}

async function hashPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits ? sha256(digits) : undefined;
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const pixelId = env.META_PIXEL_ID;
  const accessToken = env.META_CAPI_TOKEN;
  if (!pixelId || !accessToken) return json({ ok: false, skipped: true });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ error: "Invalid JSON" }, 400);
  const eventName = String(body.event_name || "");
  if (!ALLOWED_EVENTS.has(eventName)) return json({ error: "Unsupported event" }, 400);
  const userData = {
    client_ip_address:
      request.headers.get("cf-connecting-ip") ||
      (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || undefined,
    client_user_agent: request.headers.get("user-agent") || undefined,
    fbp: body.fbp || undefined,
    fbc: body.fbc || undefined,
  };
  const em = await hashEmail(body.email);
  if (em) userData.em = [em];
  const ph = await hashPhone(body.phone);
  if (ph) userData.ph = [ph];
  Object.keys(userData).forEach((k) => userData[k] === undefined && delete userData[k]);
  const event = {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    action_source: "website",
    event_source_url: body.event_source_url || request.headers.get("referer") || undefined,
    event_id: body.event_id || undefined,
    user_data: userData,
  };
  if (body.custom_data && typeof body.custom_data === "object") event.custom_data = body.custom_data;
  const payload = { data: [event] };
  if (env.META_TEST_EVENT_CODE) payload.test_event_code = env.META_TEST_EVENT_CODE;
  const apiVersion = env.META_API_VERSION || "v21.0";
  try {
    const r = await fetch(
      `https://graph.facebook.com/${apiVersion}/${pixelId}/events?access_token=${encodeURIComponent(accessToken)}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
    );
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("Meta CAPI error", r.status, data);
      return json({ ok: false }, 502);
    }
    return json({ ok: true });
  } catch (e) {
    console.error("Meta CAPI request failed", e);
    return json({ ok: false }, 502);
  }
}
