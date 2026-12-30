import axios from 'axios';
// Production HTTP requests use the same-origin Vercel proxy (including refresh cookies).
const baseURL = import.meta.env.DEV ? (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') : '/api';
const api = axios.create({ baseURL, withCredentials: true, timeout: 30000 });
const sessionApi = axios.create({ baseURL, withCredentials: true, timeout: 30000 });
let accessToken = null;
let refreshPromise = null;
let generation = 0;
export function setAccessToken(token) {
  generation += 1;
  accessToken = token || null;
}
export function refreshSession() {
  if (!refreshPromise) {
    const started = generation;
    refreshPromise = sessionApi.post('/auth/refresh').then(({ data }) => {
      if (generation !== started) throw new Error('Session changed');
      accessToken = data.accessToken;
      return data;
    }).finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}
// Only used to avoid presenting expired tokens to the socket; server verifies all tokens.
export async function getSocketAccessToken() {
  if (accessToken) {
    try {
      const raw=accessToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      const payload=JSON.parse(atob(raw));
      if (payload.exp*1000 > Date.now()+30000) return accessToken;
    } catch { /* refresh below */ }
  }
  return (await refreshSession()).accessToken;
}
export async function endSession() {
  setAccessToken(null);
  // Wait for an already-started rotation before revoking its resulting cookie.
  if (refreshPromise) await refreshPromise.catch(() => {});
  return sessionApi.post('/auth/logout');
}
api.interceptors.request.use(config => {
  if (accessToken) config.headers.Authorization = 'Bearer ' + accessToken;
  return config;
});
api.interceptors.response.use(response => response, async error => {
  const request = error.config;
  if (error.response?.status !== 401 || !request || request._retry ||
      /^\/auth\/(login|signup|refresh|logout|demo-login)$/.test(request.url || '')) throw error;
  request._retry = true;
  const started = generation;
  try {
    await refreshSession();
    return api(request);
  } catch (failure) {
    if (generation === started) {
      setAccessToken(null);
      window.dispatchEvent(new Event('hackaknight:session-ended'));
    }
    throw failure;
  }
});
export default api;
