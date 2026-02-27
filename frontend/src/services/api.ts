import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
    baseURL: API_BASE,
    headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('soc_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Redirect to login on 401 — but NOT when the 401 comes from the login
// endpoint itself (that would cause a redirect before the error is shown).
api.interceptors.response.use(
    (res) => res,
    (error) => {
        const isLoginRoute = error.config?.url?.includes('/auth/login');
        if (error.response?.status === 401 && !isLoginRoute) {
            // Session expired / token invalid — clear and redirect
            localStorage.removeItem('soc_token');
            localStorage.removeItem('soc_user');
            window.location.href = '/login';
        }
        // For login 401s, just propagate the error so the form can display it
        return Promise.reject(error);
    }
);

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
    login: (username: string, password: string) =>
        api.post('/auth/login', { username, password }),
    register: (data: { username: string; email: string; password: string; role: string }) =>
        api.post('/auth/register', data),
    me: () => api.get('/auth/me'),
};

// ─── Alerts ──────────────────────────────────────────────────────────────────
export const alertsApi = {
    list: (params?: {
        page?: number;
        page_size?: number;
        severity?: string;
        status?: string;
        event_type?: string;
    }) => api.get('/alerts/', { params }),

    create: (data: {
        source_ip: string;
        destination_ip: string;
        event_type: string;
        port?: number;
        raw_log: string;
        timestamp?: string;
    }) => api.post('/alerts/', data),

    get: (id: number) => api.get(`/alerts/${id}`),

    update: (id: number, data: { status?: string; analyst_notes?: string }) =>
        api.patch(`/alerts/${id}`, data),

    dashboardStats: () => api.get('/alerts/dashboard/stats'),
    severityDistribution: () => api.get('/alerts/dashboard/severity-distribution'),
    topSourceIps: (limit?: number) => api.get('/alerts/dashboard/top-source-ips', { params: { limit } }),
    alertsOverTime: (hours?: number) => api.get('/alerts/dashboard/alerts-over-time', { params: { hours } }),
};

export default api;
