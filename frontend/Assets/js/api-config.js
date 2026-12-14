
/*
 * API configuration
 * Local frontend: localhost:3000
 * Cloudflare frontend: Render backend
 */

window.API_BASE_URL = window.API_BASE_URL || (
  ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? "http://localhost:3000"
    : "https://job-announcement.onrender.com"
);

window.apiFetch = async function apiFetch(path, options = {}) {
  const response = await fetch(`${window.API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...(options.headers || {})
    },
    credentials: "include"
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return {
    ok: response.ok,
    status: response.status,
    json: async () => data,
    data
  };
};
