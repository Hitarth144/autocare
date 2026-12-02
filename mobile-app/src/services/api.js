import { Platform } from 'react-native';

// Default host resolution for React Native:
// - Android Emulator: 10.0.2.2 points to host machine's localhost
// - iOS Simulator / Web / Expo Web: localhost
const DEFAULT_HOST = Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api';

let API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_HOST;

export const setApiBaseUrl = (url) => {
  if (url && typeof url === 'string') {
    API_BASE_URL = url.trim().replace(/\/+$/, '');
  }
};

export const getApiBaseUrl = () => API_BASE_URL;

async function apiRequest(endpoint, { method = 'GET', body = null, params = null, timeoutMs = 6000 } = {}) {
  let url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  if (params && typeof params === 'object') {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        searchParams.append(key, String(val));
      }
    });
    const qs = searchParams.toString();
    if (qs) {
      url += (url.includes('?') ? '&' : '?') + qs;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  };

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return {
        success: false,
        status: res.status,
        message: json?.message || `Request failed with status ${res.status}`,
        data: null,
      };
    }

    return {
      success: true,
      status: res.status,
      data: json?.data !== undefined ? json.data : json,
      raw: json,
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      success: false,
      status: 0,
      message: err.name === 'AbortError' ? 'Connection timed out' : err.message || 'Network request failed',
      data: null,
      isOffline: true,
    };
  }
}

// Health Check
export const checkBackendHealth = async () => {
  const rootUrl = API_BASE_URL.replace(/\/api\/?$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${rootUrl}/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { connected: false, status: res.status };
    const data = await res.json();
    return { connected: true, data };
  } catch (err) {
    clearTimeout(timer);
    return { connected: false, error: err.message };
  }
};

// Vehicles API
export const mobileVehiclesApi = {
  getAll: (params) => apiRequest('/vehicles', { method: 'GET', params }),
  getById: (id) => apiRequest(`/vehicles/${id}`, { method: 'GET' }),
  create: (data) => apiRequest('/vehicles', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/vehicles/${id}`, { method: 'PUT', body: data }),
};

// Mechanics API
export const mobileMechanicsApi = {
  getAll: () => apiRequest('/mechanics', { method: 'GET' }),
  getById: (id) => apiRequest(`/mechanics/${id}`, { method: 'GET' }),
  getJobs: (code) => apiRequest(`/mechanics/${code}/jobs`, { method: 'GET' }),
  updateJobStatus: (code, vehicleId, status) =>
    apiRequest(`/mechanics/${code}/jobs/${vehicleId}/status`, { method: 'PUT', body: { status } }),
};

// Inspections API
export const mobileInspectionsApi = {
  getAll: (params) => apiRequest('/inspections', { method: 'GET', params }),
  getById: (id) => apiRequest(`/inspections/${id}`, { method: 'GET' }),
  saveDraft: (data) => apiRequest('/inspections/draft', { method: 'POST', body: data }),
  submit: (data) => apiRequest('/inspections/submit', { method: 'POST', body: data }),
  amend: (id, data) => apiRequest(`/inspections/${id}/amend`, { method: 'POST', body: data }),
  void: (id, reason) => apiRequest(`/inspections/${id}/void`, { method: 'POST', body: { reason } }),
};

// Service Records API
export const mobileServicesApi = {
  getAll: (params) => apiRequest('/services', { method: 'GET', params }),
  getById: (id) => apiRequest(`/services/${id}`, { method: 'GET' }),
  create: (data) => apiRequest('/services', { method: 'POST', body: data }),
  updateDraft: (id, data) => apiRequest(`/services/${id}`, { method: 'PUT', body: data }),
  correct: (id, data) => apiRequest(`/services/${id}/correct`, { method: 'POST', body: data }),
  void: (id, reason) => apiRequest(`/services/${id}/void`, { method: 'POST', body: { reason } }),
};

// Owner Portal API
export const mobileOwnerApi = {
  getVehicles: (phone) => apiRequest('/owner/vehicles', { method: 'GET', params: { ownerPhone: phone } }),
  getDashboard: (vehicleId, phone) =>
    apiRequest(`/owner/vehicles/${vehicleId}/dashboard`, { method: 'GET', params: { ownerPhone: phone } }),
  getTrends: (vehicleId, phone, range = 'all') =>
    apiRequest(`/owner/vehicles/${vehicleId}/trends`, { method: 'GET', params: { ownerPhone: phone, range } }),
  getHistory: (vehicleId, phone) =>
    apiRequest(`/owner/vehicles/${vehicleId}/history`, { method: 'GET', params: { ownerPhone: phone } }),
  getAlerts: (vehicleId, phone) =>
    apiRequest(`/owner/vehicles/${vehicleId}/alerts`, { method: 'GET', params: { ownerPhone: phone } }),
  updateProfile: (data) => apiRequest('/owner/profile', { method: 'PUT', body: data }),
};

export default {
  setApiBaseUrl,
  getApiBaseUrl,
  checkBackendHealth,
  vehicles: mobileVehiclesApi,
  mechanics: mobileMechanicsApi,
  inspections: mobileInspectionsApi,
  services: mobileServicesApi,
  owner: mobileOwnerApi,
};
