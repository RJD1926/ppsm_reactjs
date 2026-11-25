// Centralized API Configuration & Services for PortPass Admin Portal

export const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ||
  'http://localhost:5000';

const TOKEN_KEY = 'portpass_token';

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || localStorage.getItem('token');
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('token');
    }
  } catch (e) {
    console.warn('Failed to save token to localStorage:', e);
  }
};

export const removeToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('token');
  } catch (e) {
    console.warn('Failed to remove token from localStorage:', e);
  }
};

/**
 * Standard fetch wrapper with automatic JWT header & error parsing
 */
export const apiFetch = async (endpoint, options = {}) => {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const token = getToken();

  const headers = {
    ...options.headers
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  let data;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMessage =
      (typeof data === 'object' && data !== null && data.message) ||
      (typeof data === 'string' && data) ||
      `Request failed with status ${response.status}`;

    if (response.status === 401) {
      removeToken();
    }

    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

// ================= AUTH API =================
export const authApi = {
  login: async (email, password) => {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (res.data && res.data.token) {
      setToken(res.data.token);
    }
    return res.data || res;
  },

  getMe: async () => {
    const res = await apiFetch('/api/auth/me');
    return res.data || res;
  },

  updateMe: async (profileData) => {
    const res = await apiFetch('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
    return res.data || res;
  },

  logout: async () => {
    removeToken();
  }
};

// ================= CLIENT API =================
export const clientApi = {
  getClients: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/clients${qs ? `?${qs}` : ''}`);
  },

  getClientById: async (id) => {
    return await apiFetch(`/api/clients/${id}`);
  },

  createClient: async (clientData) => {
    return await apiFetch('/api/clients', {
      method: 'POST',
      body: JSON.stringify(clientData)
    });
  },

  updateClient: async (id, clientData) => {
    return await apiFetch(`/api/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(clientData)
    });
  },

  updateStatus: async (id, status) => {
    return await apiFetch(`/api/clients/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  deleteClient: async (id, permanent = false) => {
    return await apiFetch(`/api/clients/${id}${permanent ? '?permanent=true' : ''}`, {
      method: 'DELETE'
    });
  }
};

// ================= GUARD API =================
export const guardApi = {
  getGuards: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/guards${qs ? `?${qs}` : ''}`);
  },

  getGuardById: async (id) => {
    return await apiFetch(`/api/guards/${id}`);
  },

  createGuard: async (guardData) => {
    return await apiFetch('/api/guards', {
      method: 'POST',
      body: JSON.stringify(guardData)
    });
  },

  updateGuard: async (id, guardData) => {
    return await apiFetch(`/api/guards/${id}`, {
      method: 'PUT',
      body: JSON.stringify(guardData)
    });
  },

  updateStatus: async (id, status) => {
    return await apiFetch(`/api/guards/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  assignGate: async (id, gateIdentifier) => {
    return await apiFetch(`/api/guards/${id}/assign-gate`, {
      method: 'PATCH',
      body: JSON.stringify({ gateId: gateIdentifier, gate: gateIdentifier })
    });
  },

  deleteGuard: async (id, permanent = false) => {
    return await apiFetch(`/api/guards/${id}${permanent ? '?permanent=true' : ''}`, {
      method: 'DELETE'
    });
  }
};

// ================= GATE API =================
export const gateApi = {
  getGates: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/gates${qs ? `?${qs}` : ''}`);
  },

  getGateById: async (id) => {
    return await apiFetch(`/api/gates/${id}`);
  },

  createGate: async (gateData) => {
    return await apiFetch('/api/gates', {
      method: 'POST',
      body: JSON.stringify(gateData)
    });
  },

  updateGate: async (id, gateData) => {
    return await apiFetch(`/api/gates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(gateData)
    });
  },

  updateStatus: async (id, status) => {
    return await apiFetch(`/api/gates/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  deleteGate: async (id) => {
    return await apiFetch(`/api/gates/${id}`, {
      method: 'DELETE'
    });
  }
};

// ================= PASS API =================
export const passApi = {
  getPasses: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/passes${qs ? `?${qs}` : ''}`);
  },

  getPassById: async (id) => {
    return await apiFetch(`/api/passes/${id}`);
  },

  approvePass: async (id, note = '') => {
    return await apiFetch(`/api/passes/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ note })
    });
  },

  rejectPass: async (id, reason) => {
    return await apiFetch(`/api/passes/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  },

  cancelPass: async (id, reason = '') => {
    return await apiFetch(`/api/passes/${id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ reason })
    });
  }
};

// ================= REPORT & ANALYTICS API =================
export const reportApi = {
  getAdminDashboard: async () => {
    return await apiFetch('/api/reports/dashboard/admin');
  },

  getPassStats: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/reports/passes/stats${qs ? `?${qs}` : ''}`);
  },

  getClientStats: async () => {
    return await apiFetch('/api/reports/clients/stats');
  },

  getGateTraffic: async () => {
    return await apiFetch('/api/reports/gates/traffic');
  },

  getCheckpointStats: async () => {
    return await apiFetch('/api/reports/checkpoints/stats');
  },

  getReportSummary: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/reports/summary${qs ? `?${qs}` : ''}`);
  },

  getAuditSummary: async () => {
    return await apiFetch('/api/reports/audit/summary');
  }
};
