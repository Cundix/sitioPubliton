import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../worker/index.js';

const ENV = { GEMINI_API_KEY: 'AQ.clave-de-prueba-solo-en-el-servidor' };
const GOOD = 'https://cundix.github.io';
const mk = (path, { method = 'POST', origin = GOOD, body = '{}' } = {}) => new Request(`https://proxy.test${path}`, { method, headers: { ...(origin ? { origin } : {}), 'content-type': 'application/json' }, body: method === 'GET' ? undefined : body });
const fakeFetch = (calls) => async (url, init) => { calls.push({ url, init }); return new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }); };

test('Worker: reenvía generateContent con la clave del servidor y deja el origen permitido', async () => {
  const calls = [];
  const res = await worker.fetch(mk('/v1beta/models/gemini-3.5-flash-lite:generateContent'), { ...ENV, __fetch: fakeFetch(calls) });
  assert.equal(res.status, 200);
  assert.equal(calls[0].url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
  assert.equal(calls[0].init.headers['x-goog-api-key'], ENV.GEMINI_API_KEY);
  assert.equal(res.headers.get('access-control-allow-origin'), GOOD);
  assert.ok(![...res.headers.values()].some((v) => v.includes(ENV.GEMINI_API_KEY)), 'la clave nunca vuelve al navegador');
});

test('Worker: rechaza otros orígenes, rutas y métodos', async () => {
  const calls = [];
  for (const req of [
    mk('/v1beta/models/gemini-3.5-flash-lite:generateContent', { origin: 'https://otro-sitio.com' }),
    mk('/v1beta/models/gemini-3.5-flash-lite:generateContent', { origin: '' }),
    mk('/v1beta/models'),
    mk('/v1beta/files', { method: 'GET' }),
    mk('/v1beta/models/gemini-3.5-flash-lite', { method: 'POST' }),
    mk('/v1beta/models/gemini-3.5-flash-lite:generateContent', { method: 'GET' }),
  ]) assert.equal((await worker.fetch(req, { ...ENV, __fetch: fakeFetch(calls) })).status, 403);
  assert.equal(calls.length, 0, 'no se llamó a Google');
});

test('Worker: responde el preflight CORS y avisa si falta la clave', async () => {
  const pre = await worker.fetch(mk('/v1beta/models/gemini-3.5-flash-lite:generateContent', { method: 'OPTIONS' }), ENV);
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get('access-control-allow-headers'), /x-goog-api-key/);
  assert.equal((await worker.fetch(mk('/v1beta/models/gemini-3.5-flash-lite:generateContent'), { __fetch: fakeFetch([]) })).status, 500);
});
