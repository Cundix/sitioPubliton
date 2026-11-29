// Configuración pública de la IA en el sitio publicado. Nada de esto es secreto.
// La clave de Gemini NO va acá: Google revoca cualquier clave que aparezca en un repositorio público.
// Vive como secreto en el servidor intermediario (carpeta worker/, Cloudflare Workers, plan gratuito).

// Dirección del servidor intermediario, p. ej. 'https://publiton-pitch-lab-ia.TU-USUARIO.workers.dev' (sin barra final). Vacía = cada persona carga su clave.
export const IA_PROXY_URL = 'https://publiton-pitch-lab-ia.publiton-pitch-lab.workers.dev';
export const IA_PUBLICA = ''; // en desuso: no se incluye ninguna clave
