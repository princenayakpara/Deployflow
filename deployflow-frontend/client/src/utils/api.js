import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// In-memory token store (never localStorage)
let accessToken  = null;
let refreshToken = null;

export const setTokens    = (at, rt) => { accessToken = at; refreshToken = rt; };
export const clearTokens  = ()       => { accessToken = null; refreshToken = null; };
export const getAccessToken  = ()    => accessToken;
export const getRefreshToken = ()    => refreshToken;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Attach Bearer token
api.interceptors.request.use(config => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// Auto-refresh on TOKEN_EXPIRED
let isRefreshing = false;
let failedQueue  = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => error ? reject(error) : resolve(token));
  failedQueue = [];
};

api.interceptors.response.use(
  res => res,
  async error => {
    const original = error.config;
    const isExpired =
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !original._retry;

    if (!isExpired) return Promise.reject(error);

    if (isRefreshing) {
      return new Promise((resolve, reject) => failedQueue.push({ resolve, reject }))
        .then(token => { original.headers.Authorization = `Bearer ${token}`; return api(original); });
    }

    original._retry = true;
    isRefreshing    = true;

    try {
      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
      setTokens(data.accessToken, data.refreshToken);
      sessionStorage.setItem('df_rt', data.refreshToken);
      processQueue(null, data.accessToken);
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch (err) {
      processQueue(err, null);
      clearTokens();
      window.dispatchEvent(new CustomEvent('auth:logout'));
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

export const authApi = {
  register:  data    => api.post('/auth/register', data),
  login:     data    => api.post('/auth/login', data),
  refresh:   token   => api.post('/auth/refresh', { refreshToken: token }),
  logout:    token   => api.post('/auth/logout', { refreshToken: token }),
  logoutAll: ()      => api.post('/auth/logout-all'),
  me:        ()      => api.get('/auth/me'),
};

export const projectsApi = {
  list:   params      => api.get('/api/projects', { params }),
  get:    id          => api.get(`/api/projects/${id}`),
  create: data        => api.post('/api/projects', data),
  update: (id, data)  => api.patch(`/api/projects/${id}`, data),
  delete: id          => api.delete(`/api/projects/${id}`),
  stats:  id          => api.get(`/api/projects/${id}/stats`),
};

export const deploymentsApi = {
  list:     params    => api.get('/api/deployments', { params }),
  get:      id        => api.get(`/api/deployments/${id}`),
  trigger:  projectId => api.post('/api/deployments', { projectId }),
  logs:     id        => api.get(`/api/deployments/${id}/logs`),
  rollback: id        => api.post(`/api/deployments/${id}/rollback`),
  delete:   id        => api.delete(`/api/deployments/${id}`),
};

export const domainsApi = {
  list:   params      => api.get('/api/domains', { params }),
  get:    id          => api.get(`/api/domains/${id}`),
  add:    data        => api.post('/api/domains', data),
  update: (id, data)  => api.patch(`/api/domains/${id}`, data),
  delete: id          => api.delete(`/api/domains/${id}`),
  verify: id          => api.post(`/api/domains/${id}/verify`),
};

export default api;
