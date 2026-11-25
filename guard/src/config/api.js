// Centralized API Configuration & Services for PortPass Guard Portal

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

  // If body is not FormData, default to application/json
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

  register: async (userData) => {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
    return res.data || res;
  },

  registerGuard: async (guardData) => {
    const res = await apiFetch('/api/auth/register-guard', {
      method: 'POST',
      body: JSON.stringify(guardData)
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

  logout: async () => {
    removeToken();
  }
};

// ================= GUARD API =================
export const guardApi = {
  getMyProfile: async () => {
    return await apiFetch('/api/guards/me');
  },

  updateMyProfile: async (updateData) => {
    return await apiFetch('/api/guards/me', {
      method: 'PUT',
      body: JSON.stringify(updateData)
    });
  },

  getGuards: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/guards${qs ? `?${qs}` : ''}`);
  },

  getGuardById: async (id) => {
    return await apiFetch(`/api/guards/${id}`);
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

  createPass: async (passData) => {
    return await apiFetch('/api/passes', {
      method: 'POST',
      body: JSON.stringify(passData)
    });
  },

  approvePass: async (id, note = '') => {
    return await apiFetch(`/api/passes/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ note })
    });
  },

  rejectPass: async (id, reason = '') => {
    return await apiFetch(`/api/passes/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  }
};

// ================= PASS VERIFICATION & CHECKPOINT API =================
export const verificationApi = {
  verifyPass: async ({ passId, passNumber, qrCodeData, credential, remarks, note }) => {
    return await apiFetch('/api/pass-verifications/verify', {
      method: 'POST',
      body: JSON.stringify({
        passId,
        passNumber,
        qrCodeData,
        credential,
        remarks,
        note
      })
    });
  },

  checkIn: async ({ passId, passNumber, qrCodeData, remarks, note }) => {
    return await apiFetch('/api/pass-verifications/check-in', {
      method: 'POST',
      body: JSON.stringify({
        passId,
        passNumber,
        qrCodeData,
        remarks,
        note
      })
    });
  },

  checkOut: async ({ passId, passNumber, qrCodeData, remarks, note }) => {
    return await apiFetch('/api/pass-verifications/check-out', {
      method: 'POST',
      body: JSON.stringify({
        passId,
        passNumber,
        qrCodeData,
        remarks,
        note
      })
    });
  },

  getHistory: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/pass-verifications/history${qs ? `?${qs}` : ''}`);
  },

  getPassHistory: async (passId) => {
    return await apiFetch(`/api/pass-verifications/pass/${passId}`);
  }
};

// ================= REPORT & ANALYTICS API =================
export const reportApi = {
  getGuardDashboard: async () => {
    return await apiFetch('/api/reports/dashboard/guard');
  },

  getReportSummary: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return await apiFetch(`/api/reports/summary${qs ? `?${qs}` : ''}`);
  },

  getGateTraffic: async () => {
    return await apiFetch('/api/reports/gates/traffic');
  },

  getPassStats: async () => {
    return await apiFetch('/api/reports/passes/stats');
  },

  getCheckpointStats: async () => {
    return await apiFetch('/api/reports/checkpoints/stats');
  }
};
