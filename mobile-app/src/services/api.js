import {
  checkBackendHealth,
  getApiBaseUrl,
  invalidateBackendConnection,
  resolveApiBaseUrl,
  setApiBaseUrl,
} from './backendConnection';

export { checkBackendHealth, getApiBaseUrl, setApiBaseUrl };

async function apiRequest(endpoint, { method = 'GET', body = null, params = null, timeoutMs = 6000, retry = true } = {}) {
  const baseUrl = await resolveApiBaseUrl();
  if (!baseUrl) {
    return { success: false, status: 0, message: 'Backend unreachable', data: null, isOffline: true };
  }
  let url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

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
    invalidateBackendConnection(baseUrl);
    if (method === 'GET' && retry) {
      const nextUrl = await resolveApiBaseUrl();
      if (nextUrl && nextUrl !== baseUrl) {
        return apiRequest(endpoint, { method, body, params, timeoutMs, retry: false });
      }
    }
    return {
      success: false,
      status: 0,
      message: err.name === 'AbortError' ? 'Connection timed out' : err.message || 'Network request failed',
      data: null,
      isOffline: true,
    };
  }
}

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
