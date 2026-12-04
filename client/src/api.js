const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const TOKEN_KEY = 'vaultkeeper_token';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setToken = token => sessionStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);
async function request(path, options = {}, protectedRoute = false) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (protectedRoute && getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const response = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.error || 'Request failed'); error.status = response.status; throw error; }
  return data;
}
export const api = {
  status: () => request('/auth/status'),
  setup: password => request('/auth/setup',{method:'POST',body:JSON.stringify({password})}),
  unlock: password => request('/auth/unlock',{method:'POST',body:JSON.stringify({password})}),
  verify: password => request('/auth/verify',{method:'POST',body:JSON.stringify({password})}),
  list: source => request(`/passwords${source ? `?source=${encodeURIComponent(source)}` : ''}`,{},true),
  save: data => request('/passwords',{method:'POST',body:JSON.stringify(data)},true),
  reveal: id => request(`/passwords/${id}/reveal`,{},true),
  remove: id => request(`/passwords/${id}`,{method:'DELETE'},true)
};
