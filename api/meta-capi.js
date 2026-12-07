// Meta Conversions API endpoint for Vercel (Node serverless, CommonJS).
// Files: place at /api/meta-capi.js in each project.
// Env vars to set in Vercel (Project > Settings > Environment Variables):
//   META_PIXEL_ID   = the dataset/pixel ID from Events Manager
//   META_CAPI_TOKEN = the Conversions API access token generated in the dataset
// Optional: META_API_VERSION (defaults to v26.0)
//
// The browser sends the same event_id it sent to the pixel, so Meta deduplicates
// the two copies instead of counting the event twice.

const crypto = require('crypto');

const API_VERSION = process.env.META_API_VERSION || 'v26.0';

function sha256(value) {
  if (!value) return undefined;
  return crypto.createHash('sha256').update(String(value).trim().toLowerCase()).digest('hex');
}

function firstHeader(req, name) {
  const value = req.headers[name];
  if (!value) return undefined;
  return Array.isArray(value) ? value[0] : String(value).split(',')[0].trim();
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'POST only' });
    return;
  }

  const pixelId = process.env.META_PIXEL_ID;
  const token = process.env.META_CAPI_TOKEN;
  if (!pixelId || !token) {
    // Never break the page: log and accept.
    console.error('meta-capi: META_PIXEL_ID or META_CAPI_TOKEN is not set');
    res.status(200).json({ ok: false, error: 'not configured' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  if (!body || typeof body !== 'object') body = {};

  const eventName = typeof body.event_name === 'string' ? body.event_name : 'PageView';
  const eventId = typeof body.event_id === 'string' ? body.event_id : undefined;

  const userData = {
    client_ip_address: firstHeader(req, 'x-forwarded-for') || firstHeader(req, 'x-real-ip'),
    client_user_agent: firstHeader(req, 'user-agent'),
    fbp: typeof body.fbp === 'string' ? body.fbp : undefined,
    fbc: typeof body.fbc === 'string' ? body.fbc : undefined,
  };
  // Advanced matching, only when the site actually has the value.
  const em = sha256(body.email);
  const ph = sha256(body.phone);
  if (em) userData.em = [em];
  if (ph) userData.ph = [ph];
  Object.keys(userData).forEach((key) => userData[key] === undefined && delete userData[key]);

  const payload = {
    data: [{
      event_name: eventName,
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId,
      event_source_url: typeof body.event_source_url === 'string' ? body.event_source_url : undefined,
      action_source: 'website',
      user_data: userData,
      custom_data: body.custom_data && typeof body.custom_data === 'object' ? body.custom_data : undefined,
    }],
    access_token: token,
  };

  try {
    const response = await fetch(`https://graph.facebook.com/${API_VERSION}/${pixelId}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const text = await response.text();
    if (!response.ok) console.error('meta-capi upstream', response.status, text);
    res.status(200).json({ ok: response.ok });
  } catch (error) {
    console.error('meta-capi failed', error && error.message);
    res.status(200).json({ ok: false });
  }
};
