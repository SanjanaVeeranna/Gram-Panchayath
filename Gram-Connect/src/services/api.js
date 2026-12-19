// Single entry point the UI uses for all data access.
//
// VITE_USE_MOCK_API=true  -> localStorage mock (no backend needed)
// VITE_USE_MOCK_API=false -> real FastAPI backend (default, see .env)
//
// Requests go to the same origin (/api/...). In both dev and production the
// Express server in server.js proxies them to the FastAPI backend.
import { mockApi } from './mockApi.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API === 'true';
const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, { method = 'GET', token, json, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(API_BASE + path, { method, headers, body: formData || (json ? JSON.stringify(json) : undefined) });
  } catch {
    throw Object.assign(new Error('Cannot reach the server. Please check your connection and try again.'), { status: 0 });
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const detail = data && (data.detail || data.message);
    throw Object.assign(new Error(typeof detail === 'string' ? detail : 'Request failed. Please try again.'), { status: res.status });
  }
  return data;
}

// The UI hands over images as (compressed) data URLs; the API wants file uploads.
async function dataUrlToBlob(dataUrl) {
  return (await fetch(dataUrl)).blob();
}

const authHttp = (base) => ({
  signup: (body) => request(`${base}/signup`, { method: 'POST', json: body }),
  login: (body) => request(`${base}/login`, { method: 'POST', json: body }),
  me: (token) => request(`${base}/me`, { token }),
});

const enc = encodeURIComponent;

const http = {
  memberAuth: authHttp('/api/auth'),
  shgAuth: authHttp('/api/shg/auth'),
  complaints: {
    list: () => request('/api/complaints'),
    async create({ photo, ...fields }) {
      const fd = new FormData();
      for (const [k, v] of Object.entries(fields)) if (v !== null && v !== undefined && v !== '') fd.append(k, String(v));
      fd.append('photo', await dataUrlToBlob(photo), 'problem.jpg');
      return request('/api/complaints', { method: 'POST', formData: fd });
    },
    accept: (id, token) => request(`/api/complaints/${enc(id)}/accept`, { method: 'POST', token }),
    async solve(id, { solvedPhoto, resolution }, token) {
      const fd = new FormData();
      fd.append('solvedPhoto', await dataUrlToBlob(solvedPhoto), 'solved.jpg');
      fd.append('resolution', resolution || '');
      return request(`/api/complaints/${enc(id)}/solve`, { method: 'POST', token, formData: fd });
    },
    remove: (id, token) => request(`/api/complaints/${enc(id)}`, { method: 'DELETE', token }),
    feedback: (id, body) => request(`/api/complaints/${enc(id)}/feedback`, { method: 'POST', json: body }),
  },
  groups: {
    list: (token) => request('/api/groups', { token }),
    create: (body, token) => request('/api/groups', { method: 'POST', token, json: body }),
    remove: (id, token) => request(`/api/groups/${enc(id)}`, { method: 'DELETE', token }),
  },
};

export const api = USE_MOCK ? mockApi : http;
