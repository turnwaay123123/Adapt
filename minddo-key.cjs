'use strict';
// Server only. Never add this module to the static asset allowlist.
let cached, pending;
const secrets = new Set();
function redact(value) {
  let text = String(value || '');
  for (const secret of [...secrets, process.env.KEYGEN_TOKEN, process.env.OPENAI_API_KEY, process.env.GARMIN_PERSONAL_API_KEY, process.env.USDA_API_KEY]) {
    if (secret) text = text.split(secret).join('[redacted]');
  }
  return text.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').replace(/sk-[\w-]+/g, '[redacted]');
}
function failure(message, fix) {
  return Object.assign(new Error(redact(message)), {status:503, fix:redact(fix)});
}
function isConfigured() {
  return ['KEYGEN_URL','KEYGEN_TOKEN'].every(k => process.env[k] && process.env[k] !== 'paste-here');
}
async function getKey(fetcher = fetch) {
  if (!isConfigured()) throw failure('AI is not configured yet.', 'Set KEYGEN_URL and KEYGEN_TOKEN in the server environment (.env locally or Vercel project settings), then restart or redeploy.');
  if (cached && Date.now() < cached.expiresAt) return cached.apiKey;
  if (pending) return pending;
  pending = (async () => {
    let url;
    try {
      url = new URL(process.env.KEYGEN_URL.replace(/\/+$/, '') + '/api/lookup-key');
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw Error();
    } catch { throw failure('AI key service is not configured correctly.', 'Use the HTTPS base URL supplied by MindDo for KEYGEN_URL.'); }
    let response, data;
    try {
      response = await fetcher(url.href, {method:'POST', headers:{Authorization:`Bearer ${process.env.KEYGEN_TOKEN}`}, redirect:'error', signal:AbortSignal.timeout(15000)});
      data = await response.json();
    } catch { throw failure('The AI key service could not be reached.', 'Check the MindDo URL, network connection, and service availability.'); }
    if (typeof data?.apiKey === 'string') secrets.add(data.apiKey);
    if (!response.ok || data?.error) throw failure(data?.error?.message || 'The AI key request failed.', data?.error?.fix || 'Check your MindDo configuration.');
    // Accept ISO dates or Unix timestamps in seconds/milliseconds.
    const expiry = typeof data?.expiresAt === 'number' ? (data.expiresAt < 1e12 ? data.expiresAt * 1000 : data.expiresAt) : Date.parse(data?.expiresAt);
    if (typeof data?.apiKey !== 'string' || !data.apiKey.trim() || !Number.isFinite(expiry) || expiry <= Date.now()) throw failure('The AI key service returned an unusable key.', 'Ask MindDo to check apiKey and expiresAt in its response.');
    cached = {apiKey:data.apiKey, expiresAt:expiry};
    return cached.apiKey;
  })();
  try { return await pending; } finally { pending = undefined; }
}
async function openAIRequest(url, options, fetcher = fetch) {
  // Fixed destination prevents accidental credential forwarding.
  if (url !== 'https://api.openai.com/v1/responses') throw failure('Unsupported AI endpoint.', 'Use the server Responses API endpoint.');
  for (let attempt = 0; attempt < 2; attempt++) {
    const key = await getKey(fetcher);
    let response;
    try { response = await fetcher(url, {...options, redirect:'error', headers:{...options.headers, Authorization:`Bearer ${key}`}}); }
    catch { throw failure('The AI service could not be reached.', 'Check network access and OpenAI availability.'); }
    let code;
    if (!response.ok) { try { code = (await response.clone().json()).error?.code; } catch {} }
    if (response.status !== 401 && code !== 'invalid_api_key') return response;
    if (cached?.apiKey === key) cached = undefined;
    if (attempt === 1) throw failure('The AI service rejected the refreshed key.', 'Ask MindDo to check the issued OpenAI key. No further retry was made.');
  }
}
module.exports = {getKey, openAIRequest, isConfigured, redact};
