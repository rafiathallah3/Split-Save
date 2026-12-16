import { config } from './config.js';

const API_BASE = config.apiBaseUrl;

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  getDashboard: (userId) => request(`/dashboard?userId=${userId}`),

  getUsers: () => request('/users'),
  createUser: (payload) => request('/users', { method: 'POST', body: JSON.stringify(payload) }),
  updateUser: (id, payload) => request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),

  getBills: (search = '') => request(`/bills${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createBill: (payload) => request('/bills', { method: 'POST', body: JSON.stringify(payload) }),
  updateBill: (id, payload) => request(`/bills/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBill: (id) => request(`/bills/${id}`, { method: 'DELETE' }),
  scanReceiptOcr: (file) => {
    const formData = new FormData();
    if (file) formData.append('receipt', file);
    return request('/bills/ocr', { method: 'POST', body: formData });
  },

  getDebts: (status = 'ALL', userId = '') => {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.set('status', status);
    if (userId) params.set('userId', userId);
    const qs = params.toString();
    return request(`/debts${qs ? `?${qs}` : ''}`);
  },
  updateDebtStatus: (id, status) =>
    request(`/debts/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteDebt: (id) => request(`/debts/${id}`, { method: 'DELETE' }),

  getGoals: () => request('/goals'),
  createGoal: (payload) => request('/goals', { method: 'POST', body: JSON.stringify(payload) }),
  updateGoal: (id, payload) => request(`/goals/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteGoal: (id) => request(`/goals/${id}`, { method: 'DELETE' }),

  addDeposit: (goalId, payload) =>
    request(`/goals/${goalId}/deposits`, { method: 'POST', body: JSON.stringify(payload) }),
  updateDeposit: (id, payload) =>
    request(`/deposits/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteDeposit: (id) => request(`/deposits/${id}`, { method: 'DELETE' }),
};

export function formatRp(amount) {
  return `${config.currencySymbol} ${Number(amount || 0).toLocaleString(config.currencyLocale)}`;
}
