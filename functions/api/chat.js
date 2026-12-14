// Cloudflare Pages Function adapter: reuses the existing Vercel handler in /api/chat.js unchanged.
import handler from "../../api/chat.js";

export async function onRequest(context) {
  const { request, env } = context;
  globalThis.process = globalThis.process || { env: {} };
  Object.assign(globalThis.process.env, env);
  let body;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.clone().json().catch(() => ({}));
  }
  const req = {
    method: request.method,
    headers: Object.fromEntries(request.headers),
    body,
  };
  let status = 200;
  const headers = {};
  let payload;
  const res = {
    setHeader(k, v) { headers[k] = v; return this; },
    status(c) { status = c; return this; },
    json(o) { payload = JSON.stringify(o); headers["Content-Type"] = "application/json"; return this; },
    end(o) { payload = o; return this; },
  };
  await handler(req, res);
  return new Response(payload ?? null, { status, headers });
}
