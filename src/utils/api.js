const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ─── Helper ────────────────────────────────────────────
const getToken = () => localStorage.getItem('token');

const headers = (isFormData = false) => {
    const h = {};
    const token = getToken();
    if (token) h['Authorization'] = `Bearer ${token}`;
    if (!isFormData) h['Content-Type'] = 'application/json';
    return h;
};

const handleResponse = async (res) => {
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
};

// ─── Auth ──────────────────────────────────────────────
export const authAPI = {
    login: async (email, password) => {
        const res = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({ email, password }),
        });
        return handleResponse(res);
    },
    register: async (data) => {
        const res = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(data),
        });
        return handleResponse(res);
    },
    me: async () => {
        const res = await fetch(`${API_BASE}/auth/me`, { headers: headers() });
        return handleResponse(res);
    },
};

// ─── Products ──────────────────────────────────────────
export const productsAPI = {
    getAll: async (params = {}) => {
        const query = new URLSearchParams(params).toString();
        const res = await fetch(`${API_BASE}/products${query ? `?${query}` : ''}`, { headers: headers() });
        return handleResponse(res);
    },
    getById: async (id) => {
        const res = await fetch(`${API_BASE}/products/${id}`, { headers: headers() });
        return handleResponse(res);
    },
    create: async (formData) => {
        const res = await fetch(`${API_BASE}/products`, {
            method: 'POST',
            headers: headers(true),
            body: formData,
        });
        return handleResponse(res);
    },
    update: async (id, formData) => {
        const res = await fetch(`${API_BASE}/products/${id}`, {
            method: 'PUT',
            headers: headers(true),
            body: formData,
        });
        return handleResponse(res);
    },
    delete: async (id) => {
        const res = await fetch(`${API_BASE}/products/${id}`, {
            method: 'DELETE',
            headers: headers(),
        });
        return handleResponse(res);
    },
};

// ─── Customers ─────────────────────────────────────────
export const customersAPI = {
    getAll: async (params = {}) => {
        const query = new URLSearchParams(params).toString();
        const res = await fetch(`${API_BASE}/customers${query ? `?${query}` : ''}`, { headers: headers() });
        return handleResponse(res);
    },
    getById: async (id) => {
        const res = await fetch(`${API_BASE}/customers/${id}`, { headers: headers() });
        return handleResponse(res);
    },
    create: async (data) => {
        const res = await fetch(`${API_BASE}/customers`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(data),
        });
        return handleResponse(res);
    },
    update: async (id, data) => {
        const res = await fetch(`${API_BASE}/customers/${id}`, {
            method: 'PUT',
            headers: headers(),
            body: JSON.stringify(data),
        });
        return handleResponse(res);
    },
};

// ─── Orders ────────────────────────────────────────────
export const ordersAPI = {
    getAll: async (params = {}) => {
        const query = new URLSearchParams(params).toString();
        const res = await fetch(`${API_BASE}/orders${query ? `?${query}` : ''}`, { headers: headers() });
        return handleResponse(res);
    },
    getById: async (id) => {
        const res = await fetch(`${API_BASE}/orders/${id}`, { headers: headers() });
        return handleResponse(res);
    },
    create: async (data) => {
        const res = await fetch(`${API_BASE}/orders`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(data),
        });
        return handleResponse(res);
    },
    updateStatus: async (id, status) => {
        const res = await fetch(`${API_BASE}/orders/${id}/status`, {
            method: 'PUT',
            headers: headers(),
            body: JSON.stringify({ status }),
        });
        return handleResponse(res);
    },
};

// ─── Silver Rate ───────────────────────────────────────
export const silverRateAPI = {
    getCurrent: async () => {
        const res = await fetch(`${API_BASE}/silver-rate`);
        return handleResponse(res);
    },
    refresh: async () => {
        const res = await fetch(`${API_BASE}/silver-rate/refresh`, {
            method: 'POST',
            headers: headers(),
        });
        return handleResponse(res);
    },
    override: async (ratePerGram) => {
        const res = await fetch(`${API_BASE}/silver-rate`, {
            method: 'PUT',
            headers: headers(),
            body: JSON.stringify({ ratePerGram }),
        });
        return handleResponse(res);
    },
};

// ─── Loyalty ───────────────────────────────────────────
export const loyaltyAPI = {
    getMyPoints: async () => {
        const res = await fetch(`${API_BASE}/customers/me`, { headers: headers() });
        return handleResponse(res);
    },
};

// ─── Analytics ─────────────────────────────────────────
export const analyticsAPI = {
    getDashboard: async () => {
        const res = await fetch(`${API_BASE}/analytics/dashboard`, { headers: headers() });
        return handleResponse(res);
    },
};
