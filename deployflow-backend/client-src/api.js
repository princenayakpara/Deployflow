// client/src/utils/api.js
// ─────────────────────────────────────────────────────────
// Axios instance wired with:
//   • Bearer token injection on every request
//   • Automatic access-token refresh on 401 (TOKEN_EXPIRED)
//   • Queue concurrent requests while refreshing
//   • Auto-logout on refresh failure
// ─────────────────────────────────────────────────────────
import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// ── Token storage (in-memory — never localStorage) ────────
let accessToken  = null;
let refreshToken = null;

export const setTokens = (access, refresh) => {
  accessToken  = access;
  refreshToken = refresh;
};

export const clearTokens = () => {
  accessToken  = null;
  refreshToken = null;
};

export const getAccessToken  = () => accessToken;
export const getRefreshToken = () => refreshToken;

// ── Axios instance ─────────────────────────────────────────
const api = axios.create({
  baseURL:         BASE_URL,
  timeout:         15000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach Bearer token ───────────────
api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: refresh on TOKEN_EXPIRED ────────
let isRefreshing = false;
let failedQueue  = [];  // requests waiting for new token

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    error ? reject(error) : resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const isTokenExpired =
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !originalRequest._retry;

    if (!isTokenExpired) return Promise.reject(error);

    // ── Already refreshing: queue this request ─────────────
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    // ── Start refresh ──────────────────────────────────────
    originalRequest._retry = true;
    isRefreshing           = true;

    try {
      const { data } = await axios.post(
        `${BASE_URL}/auth/refresh`,
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' } }
      );

      setTokens(data.accessToken, data.refreshToken);
      api.defaults.headers.common.Authorization = `Bearer ${data.accessToken}`;

      processQueue(null, data.accessToken);

      originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(originalRequest);

    } catch (refreshError) {
      processQueue(refreshError, null);
      clearTokens();

      // Dispatch a custom event so AuthContext can react
      window.dispatchEvent(new CustomEvent('auth:logout', {
        detail: { reason: 'refresh_failed' },
      }));

      return Promise.reject(refreshError);

    } finally {
      isRefreshing = false;
    }
  }
);

// ── Typed API helpers ──────────────────────────────────────
export const authApi = {
  register:   (data)          => api.post('/auth/register', data),
  login:      (data)          => api.post('/auth/login', data),
  refresh:    (token)         => api.post('/auth/refresh', { refreshToken: token }),
  logout:     (token)         => api.post('/auth/logout', { refreshToken: token }),
  logoutAll:  ()              => api.post('/auth/logout-all'),
  me:         ()              => api.get('/auth/me'),
};

export const projectsApi = {
  list:       (params)        => api.get('/api/projects', { params }),
  get:        (id)            => api.get(`/api/projects/${id}`),
  create:     (data)          => api.post('/api/projects', data),
  update:     (id, data)      => api.patch(`/api/projects/${id}`, data),
  delete:     (id)            => api.delete(`/api/projects/${id}`),
  stats:      (id)            => api.get(`/api/projects/${id}/stats`),
};

export const deploymentsApi = {
  list:       (params)        => api.get('/api/deployments', { params }),
  get:        (id)            => api.get(`/api/deployments/${id}`),
  trigger:    (projectId)     => api.post('/api/deployments', { projectId }),
  logs:       (id)            => api.get(`/api/deployments/${id}/logs`),
  rollback:   (id)            => api.post(`/api/deployments/${id}/rollback`),
  delete:     (id)            => api.delete(`/api/deployments/${id}`),
};

export const domainsApi = {
  list:       (params)        => api.get('/api/domains', { params }),
  get:        (id)            => api.get(`/api/domains/${id}`),
  add:        (data)          => api.post('/api/domains', data),
  update:     (id, data)      => api.patch(`/api/domains/${id}`, data),
  delete:     (id)            => api.delete(`/api/domains/${id}`),
  verify:     (id)            => api.post(`/api/domains/${id}/verify`),
};

export default api;
