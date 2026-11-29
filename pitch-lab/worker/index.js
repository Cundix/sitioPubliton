// Servidor intermediario para Gemini (Cloudflare Workers, plan gratuito).
// Guarda la clave en el servidor (secreto GEMINI_API_KEY) para que el navegador nunca la vea: así la IA anda sola en el sitio publicado.
// Solo deja pasar lo que el Pitch Lab necesita: consultar un modelo y generar contenido, desde el sitio permitido.

const UPSTREAM = 'https://generativelanguage.googleapis.com';
const DEFAULT_ORIGINS = ['https://cundix.github.io', 'http://localhost:8080', 'http://127.0.0.1:8080'];
const PATH = /^\/v1beta\/models\/gemini-[a-z0-9.-]+(:generateContent)?$/;
const MAX_BODY_BYTES = 15 * 1024 * 1024; // una grabación de 5 minutos en WAV 16 kHz pesa ~13 MB en base64

export function corsHeaders(origin) {
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type,x-goog-api-key',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

export default {
  async fetch(request, env) {
    const fetchImpl = env.__fetch || fetch; // `__fetch` solo lo usan las pruebas; el tercer parámetro de Workers es el contexto, no un fetch
    const origins = env.ALLOWED_ORIGINS ? String(env.ALLOWED_ORIGINS).split(',').map((s) => s.trim()) : DEFAULT_ORIGINS;
    const origin = request.headers.get('origin') || '';
    if (!origins.includes(origin)) return json(403, { error: 'Origen no permitido.' });
    const cors = corsHeaders(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const url = new URL(request.url);
    const isGenerate = url.pathname.endsWith(':generateContent');
    if (!PATH.test(url.pathname) || (isGenerate ? request.method !== 'POST' : request.method !== 'GET')) {
      return json(403, { error: 'Ruta no permitida.' }, cors);
    }
    if (!env.GEMINI_API_KEY) return json(500, { error: 'Falta configurar la clave en el servidor.' }, cors);
    if (Number(request.headers.get('content-length') || 0) > MAX_BODY_BYTES) return json(413, { error: 'El pedido es demasiado grande.' }, cors);

    const headers = { 'x-goog-api-key': env.GEMINI_API_KEY };
    if (isGenerate) headers['content-type'] = 'application/json';
    const upstream = await fetchImpl(`${UPSTREAM}${url.pathname}`, { method: request.method, headers, body: isGenerate ? request.body : undefined });
    return new Response(upstream.body, { status: upstream.status, headers: { 'content-type': upstream.headers.get('content-type') || 'application/json', ...cors } });
  },
};
