
/*
 * Central API configuration
 * Local development: localhost:3000
 * Production: Render backend
 */

(() => {
    const isLocal = ["localhost", "127.0.0.1"].includes(
        window.location.hostname
    );

    window.API_BASE_URL = isLocal
        ? "http://localhost:3000"
        : "https://job-announcement.onrender.com";

    // Shared fetch helper
    window.apiFetch = async function (path, options = {}) {
        const endpoint = `${window.API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

        const headers = new Headers(options.headers || {});

        if (
            options.body &&
            !(options.body instanceof FormData) &&
            !headers.has("Content-Type")
        ) {
            headers.set("Content-Type", "application/json");
        }

        const response = await fetch(endpoint, {
            ...options,
            headers,
            credentials: "include"
        });

        const contentType = response.headers.get("content-type") || "";

        const data = contentType.includes("application/json")
            ? await response.json()
            : await response.text();

        if (!response.ok) {
            throw new Error(
                typeof data === "object"
                    ? data?.message || `Request failed (${response.status})`
                    : data || `Request failed (${response.status})`
            );
        }

        return data;
    };
})();
