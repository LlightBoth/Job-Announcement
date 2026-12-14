/*
 * Same-origin production deployment is the default.
 * For local Live Server, API calls go to localhost:3000.
 * If frontend and backend are deployed separately, set window.API_BASE_URL
 * to the backend origin before this file is loaded (or edit the value below).
 */
window.API_BASE_URL = window.API_BASE_URL || (
  ['localhost', '127.0.0.1'].includes(window.location.hostname) && window.location.port !== '3000'
    ? 'http://localhost:3000'
    : ''
);

window.apiFetch = async function apiFetch(path, options = {}) {
  const response = await fetch(`${window.API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    },
    credentials: 'include'
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return { ok: response.ok, status: response.status, json: async () => data, data };
};
