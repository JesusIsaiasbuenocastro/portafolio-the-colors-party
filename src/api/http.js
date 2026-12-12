const BASE = import.meta.env.VITE_API_URL || '';
let token = null; // el access token vive solo en memoria (no en localStorage)
export const setToken = (t) => { token = t || null; };

export class ApiError extends Error {
  constructor(status, message, fields = {}) { super(message); this.status = status; this.fields = fields; }
}

const toFields = (d) => {
  const e = d?.errors ?? d?.fieldErrors;
  if (Array.isArray(e)) return Object.fromEntries(e.map((x) => [x.field, x.message]));
  return e && typeof e === 'object' ? e : {};
};

async function request(path, { method = 'GET', body, isImg = true} = {}) {
    let res;
    const isFormData = body instanceof FormData;
    
    try {
       res = await fetch(`${BASE}${path}`, {
        method,
        headers,
        body: body === undefined
            ? undefined
            : isFormData
            ? body
            : JSON.stringify(body)
        });
        const isAuth = path.startsWith('/api/v1/auth/login');
    

    } catch (error) {
        throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa que la API esté en ejecución.');
    }
 
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.detail || data?.message || data?.title || `Error ${res.status}`, toFields(data));
  return data;
}


export const http = {
  get: (p) => request(p),
  post: (p, b) => request(p, { method: 'POST', body: b }),
  put: (p, b) => request(p, { method: 'PUT', body: b }),
  patch: (p, b) => request(p, { method: 'PATCH', body: b }),
  del: (p) => request(p, { method: 'DELETE' }),
};