# Servidor intermediario de la IA (Cloudflare Workers, plan gratuito)

Hace que la IA ande **sola** en el sitio publicado, sin que nadie cargue una clave: la clave de Gemini vive como **secreto en el servidor** y el
navegador nunca la ve (por eso Google no la revoca). Solo reenvía lo necesario (consultar un modelo y generar contenido), solo desde
`https://cundix.github.io` y `localhost`, y sin guardar nada. Cloudflare Workers gratis: sin tarjeta, 100.000 pedidos por día.

## Publicarlo (una sola vez, ~5 minutos)

1. Creá una cuenta gratis en https://dash.cloudflare.com/sign-up (sin tarjeta).
2. En una terminal, dentro de `pitch-lab/worker`:

```powershell
npx wrangler login
npx wrangler deploy
npx wrangler secret put GEMINI_API_KEY
```

   El tercer comando te pide la clave de Gemini: pegala ahí (no se muestra y no queda en ningún archivo).
3. `deploy` imprime la dirección del Worker, algo como `https://publiton-pitch-lab-ia.publiton-pitch-lab.workers.dev` (ya desplegado el 2026-11-29). Pegala en
   `pitch-lab/js/config/ia-publica.js` como `IA_PROXY_URL` y subí el cambio a `main`.

Desde ahí, el sitio publicado usa la IA sin pedir clave. Quien ya haya cargado su propia clave sigue usando esa.

## Qué NO hace
- No limita el uso por persona: cualquiera que abra el sitio gasta de la misma cuota gratuita de Gemini.
- Si la clave se agota o Google la bloquea, la IA da error; se cambia con `npx wrangler secret put GEMINI_API_KEY`.
- Pruebas: `tests/unit/worker-proxy.test.js` (solo con un `fetch` simulado; no se probó desplegado).
