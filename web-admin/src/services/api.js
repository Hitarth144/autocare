import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 8000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aci_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('aci_token');
      localStorage.removeItem('aci_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error.response?.data || error.message);
  }
);

// Vehicle API
export const vehicleApi = {
  async getAll(params = {}) {
    try {
      const res = await api.get('/vehicles', { params });
      return res.data || res;
    } catch (e) {
      console.warn('vehicleApi.getAll fallback to local cache:', e);
      return null;
    }
  },
  async getById(id) {
    try {
      const res = await api.get(`/vehicles/${id}`);
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async create(data) {
    try {
      const res = await api.post('/vehicles', data);
      return res.data || res;
    } catch (e) {
      console.warn('vehicleApi.create failed:', e);
      throw e;
    }
  },
  async update(id, data) {
    try {
      const res = await api.put(`/vehicles/${id}`, data);
      return res.data || res;
    } catch (e) {
      console.warn('Backend update failed or offline, falling back to local sync:', e);
      return null;
    }
  },
  async archive(id, reason) {
    try {
      const res = await api.post(`/vehicles/${id}/archive`, { reason });
      return res.data || res;
    } catch (e) {
      console.warn('vehicleApi.archive failed:', e);
      throw e;
    }
  },
};

// Inspection API
export const inspectionApi = {
  async getAll(params = {}) {
    try {
      const res = await api.get('/inspections', { params });
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async getById(id) {
    try {
      const res = await api.get(`/inspections/${id}`);
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async saveDraft(data) {
    try {
      const res = await api.post('/inspections/draft', data);
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
  async submit(data) {
    try {
      const res = await api.post('/inspections/submit', data);
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
  async amend(id, data) {
    try {
      const res = await api.post(`/inspections/${id}/amend`, data);
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
  async void(id, reason) {
    try {
      const res = await api.post(`/inspections/${id}/void`, { reason });
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
};

// Service Records API
export const serviceApi = {
  async getAll(params = {}) {
    try {
      const res = await api.get('/services', { params });
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async getById(id) {
    try {
      const res = await api.get(`/services/${id}`);
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async create(data) {
    try {
      const res = await api.post('/services', data);
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
  async updateDraft(id, data) {
    try {
      const res = await api.put(`/services/${id}`, data);
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
  async correct(id, data) {
    try {
      const res = await api.post(`/services/${id}/correct`, data);
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
  async void(id, reason) {
    try {
      const res = await api.post(`/services/${id}/void`, { reason });
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
};

// Mechanics API
export const mechanicApi = {
  async getAll() {
    try {
      const res = await api.get('/mechanics');
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async getById(id) {
    try {
      const res = await api.get(`/mechanics/${id}`);
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async getJobs(code) {
    try {
      const res = await api.get(`/mechanics/${code}/jobs`);
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async updateJobStatus(code, vehicleId, status) {
    try {
      const res = await api.put(`/mechanics/${code}/jobs/${vehicleId}/status`, { status });
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
};

// Dashboard Stats API
export const dashboardApi = {
  async getStats() {
    try {
      const res = await api.get('/dashboard/stats');
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
};

// Audit Logs API
export const auditApi = {
  async getLogs(params = {}) {
    try {
      const res = await api.get('/audit', { params });
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
};

// Customer API (Admin CRUD for customer/owner profiles -- backed by the
// same ownerProfilesDb the owner self-service portal below reads from, so a
// customer created here is a real, addressable owner immediately, not a
// page-local mock that disappears on refresh or isn't visible on other pages).
export const customerApi = {
  async getAll() {
    try {
      const res = await api.get('/customers');
      return res.data || res;
    } catch (e) {
      console.warn('customerApi.getAll fallback to local cache:', e);
      return null;
    }
  },
  async create(data) {
    try {
      const res = await api.post('/customers', data);
      return res.data || res;
    } catch (e) {
      console.warn('customerApi.create failed:', e);
      throw e;
    }
  },
};

// Owner Portal API
export const ownerApi = {
  async getVehicles(phone) {
    try {
      const res = await api.get('/owner/vehicles', { params: { ownerPhone: phone } });
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async getDashboard(vehicleId, phone) {
    try {
      const res = await api.get(`/owner/vehicles/${vehicleId}/dashboard`, { params: { ownerPhone: phone } });
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async getTrends(vehicleId, phone, range = 'all') {
    try {
      const res = await api.get(`/owner/vehicles/${vehicleId}/trends`, { params: { ownerPhone: phone, range } });
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async getHistory(vehicleId, phone) {
    try {
      const res = await api.get(`/owner/vehicles/${vehicleId}/history`, { params: { ownerPhone: phone } });
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async getAlerts(vehicleId, phone) {
    try {
      const res = await api.get(`/owner/vehicles/${vehicleId}/alerts`, { params: { ownerPhone: phone } });
      return res.data || res;
    } catch (e) {
      return null;
    }
  },
  async updateProfile(data) {
    try {
      const res = await api.put('/owner/profile', data);
      return res.data || res;
    } catch (e) {
      throw e;
    }
  },
};

export default api;
