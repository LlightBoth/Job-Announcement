
/*
 * Global API configuration
 * Frontend: Cloudflare Workers
 * Backend: Render
 */

window.API_BASE_URL = "https://job-announcement.onrender.com";

window.apiFetch = async function apiFetch(path, options = {}) {
    const normalizedPath = path.startsWith("/")
        ? path
        : `/${path}`;

    const response = await fetch(
        `${window.API_BASE_URL}${normalizedPath}`,
        {
            ...options,
            headers: {
                ...(options.body && !(options.body instanceof FormData)
                    ? { "Content-Type": "application/json" }
                    : {}),
                ...(options.headers || {})
            },
            credentials: "include"
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message || `Request failed (${response.status})`
        );
    }

    return {
        ok: response.ok,
        status: response.status,
        json: async () => data,
        data
    };
};
