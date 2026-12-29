import { http } from './http.js';
const TENANT_CODE = import.meta.env.VITE_TENANT;


export const authApi = {
  login: (username, password) => http.post('/api/v1/auth/login', { username, password }), // → { accessToken }
  register: (u) => http.post('/api/v1/auth/register', u),                            // { name, email, password, role }
  logout: (refreshToken) => http.post('/api/v1/auth/logout', { refreshToken }), // invalida el refresh token en el servidor
};

// Lista de usuarios: acepta un arreglo o una página de Spring ({ content: [...] }).
const asList = (r) => (Array.isArray(r) ? r : r?.content ?? r?.items ?? r?.data ?? []);

export const usersApi = {
  list: async () => asList(await http.get(`/api/v1/users?tenantCode=${TENANT_CODE}`)),
  // Página completa de la API: { content, page, size, totalElements, totalPages }
  page: (n = 0) => http.get(`/api/v1/users?tenantCode=${TENANT_CODE}&page=${n}`),
  create: (u) => http.post('/api/v1/users', u),          // { username, password, email, fullName, tenantId, role }
  update: (id, u) => http.patch(`/api/v1/users/${id}`, u), // { password?, email?, fullName?, role?, enabled? }
  remove: (id) => http.del(`/api/v1/users/${id}`),
};
