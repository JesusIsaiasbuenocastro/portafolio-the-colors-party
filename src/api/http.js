const BASE = import.meta.env.VITE_API_URL || '';
const TENANT_CODE = import.meta.env.VITE_TENANT;
// El JWT vive solo en memoria. El refresh token se guarda además en sessionStorage para recuperar la sesión
// al recargar; el navegador lo borra al cerrar la pestaña. (Un XSS podría leerlo: lo ideal a futuro es una cookie HttpOnly.)
const RT_KEY = `rt:${TENANT_CODE}`;
const storage = {
  get: () => { try { return sessionStorage.getItem(RT_KEY); } catch { return null; } },
  set: (t) => { try { if (t) sessionStorage.setItem(RT_KEY, t); else sessionStorage.removeItem(RT_KEY); } catch { /* almacenamiento bloqueado: queda solo en memoria */ } },
};
let token = null;        // JWT de acceso (campo "token" del login/refresh)
let refreshToken = storage.get(); // refresh token opaco (campo "refreshToken"); el backend lo rota en cada refresh
export const setToken = (t) => { token = t || null; };
export const getToken = () => token;

/* Guarda la sesión con la respuesta de /auth/login o /auth/refresh:
   { token, tokenType, expiresInSeconds, refreshToken } */
export const setSession = (r) => {
  token = r?.token ?? r?.accessToken ?? null;
  refreshToken = r?.refreshToken ?? null;
  storage.set(refreshToken);
};
export const clearSession = () => setSession(null);
export const getRefreshToken = () => refreshToken;

/* Datos de la cuenta logueada, leídos del JWT (no se valida la firma: solo para la UI).
   { sub: username, uid: id del usuario, tid: id del tenant, role: 'ADMIN' | 'USER' } */
export const getClaims = () => {
  if (!token) return null;
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(atob(b64).split('').map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''));
    return JSON.parse(json);
  } catch { return null; }
};

export class ApiError extends Error {
  constructor(status, message, fields = {}) { 
    super(message); 
    this.status = status; 
    this.fields = fields; 
  }
}

const toFields = (d) =>  {
  if (!d?.errors) return {};  

  return Object.entries(d.errors).reduce((acc, [field, message]) => {
    acc[field] = message;
    return acc;
  }, {});
}

/* ───────────── REFRESH TOKEN ─────────────
   Punto único donde se renueva el access token.
   request() lo llama automáticamente cuando la API responde 401 y luego reintenta la petición.
   Contrato: POST /api/v1/auth/refresh  body { refreshToken }  →  { token, refreshToken, ... } */
const REFRESH_PATH = '/api/v1/auth/refresh';
const EXPIRED = 'Tu sesión expiró. Vuelve a iniciar sesión.';
let refreshing = null; // evita varios refresh simultáneos: todas las peticiones esperan la misma promesa

async function refreshAccessToken() {
  if (!refreshToken) throw new ApiError(401, EXPIRED);
  if (!refreshing) {
    refreshing = (async () => {
      const used = refreshToken;
      let res;
      try {
        res = await fetch(`${BASE}${REFRESH_PATH}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: used }),
        });
      } catch {
        throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa que la API esté en ejecución.');
      }
      // Falla temporal del servidor: se conserva la sesión para poder reintentar.
      if (res.status >= 500) throw new ApiError(res.status, 'El servidor no está disponible. Intenta de nuevo en un momento.');
      const data = res.ok ? await res.json().catch(() => null) : null;
      // Si mientras tanto se cerró la sesión, no hay que revivirla con esta respuesta.
      if (refreshToken !== used) throw new ApiError(401, EXPIRED);
      if (!data?.token) { clearSession(); throw new ApiError(401, EXPIRED); }
      // El backend rota el refresh token: hay que guardar el nuevo, el anterior ya no sirve.
      setSession(data);
      return data;
    })().finally(() => { refreshing = null; });
  }
  return refreshing;
}

/* Recupera la sesión al abrir el panel. Devuelve true si hay sesión, false si hay que iniciar sesión.
   Lanza ApiError si el refresh token venció o si no se pudo contactar a la API. */
export async function restoreSession() {
  if (token) return true;
  if (!refreshToken) return false;
  await refreshAccessToken();
  return true;
}

const NO_REFRESH = ['/api/v1/auth/login', '/api/v1/auth/register', '/api/v1/auth/logout', REFRESH_PATH];
const LOGIN_API = ['/api/v1/auth/login'];


async function request(path, { method = 'GET', body, retry = true } = {}) {
  const isFormData = body instanceof FormData;
  // Con FormData NO se pone Content-Type: el navegador agrega multipart/form-data con su boundary.
  const headers = {
    ...(isFormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(LOGIN_API.some((p) => path.startsWith(p)) ? {'X-Tenant-Code' : TENANT_CODE } : {})
  };

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method : method,
      headers : headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa que la API esté en ejecución.');
  }

  // Access token vencido → renovar una vez y reintentar la misma petición.
  if (res.status === 401 && retry && !NO_REFRESH.some((p) => path.startsWith(p))) {
    await refreshAccessToken();
    return request(path, { method, body, retry: false });
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Si la API trae errores por campo se unen en el mensaje; si no (401, 500, sin cuerpo…) se usa detail/message.
    const fieldMsgs = data?.errors && typeof data.errors === 'object' ? Object.values(data.errors).join(' ') : '';
    throw new ApiError(res.status, fieldMsgs || data?.detail || data?.message || data?.title || `Error ${res.status}`, toFields(data));
  }
  return data;
}

export const http = {
  get: (p) => request(p),
  post: (p, b) => request(p, { method: 'POST', body: b }),
  put: (p, b) => request(p, { method: 'PUT', body: b }),
  patch: (p, b) => request(p, { method: 'PATCH', body: b }),
  del: (p) => request(p, { method: 'DELETE' }),
};
