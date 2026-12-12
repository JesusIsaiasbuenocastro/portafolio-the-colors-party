import { http } from './http.js';

export const authApi = {
  login: (username, password) => http.post('/api/v1/auth/login', { username, password }), // → { accessToken }
  register: (u) => http.post('/api/v1/auth/register', u),                            // { name, email, password, role }
  logout: () => http.post('/api/v1/auth/logout'),
};
