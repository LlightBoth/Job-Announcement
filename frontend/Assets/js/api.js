/* One API helper for local development and Render. */
(() => {
  const configured = window.API_BASE_URL || "";

  const isLocal = ["localhost", "127.0.0.1"].includes(
    window.location.hostname
  );

  const API_BASE = (
    configured || (
      isLocal
        ? "http://localhost:3000/api"
        : "https://job-announcement.onrender.com/api"
    )
  ).replace(/\/+$/, "");

  async function request(path, options = {}) {
    const endpoint = `${API_BASE}/${String(path).replace(/^\/+/, "")}`;

    const headers = new Headers(options.headers || {});

    let savedUser = null;

    try {
      savedUser = JSON.parse(
        localStorage.getItem("riverjobs_user") || "null"
      );
    } catch (error) {
      console.error("Could not read saved user:", error);
    }

    if (savedUser?.token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${savedUser.token}`);
    }

    const hasBody = options.body !== undefined && options.body !== null;

    if (
      hasBody &&
      !(options.body instanceof FormData) &&
      !headers.has("Content-Type")
    ) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(endpoint, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const message =
        data && typeof data === "object"
          ? data.message
          : data;

      throw new Error(message || `Request failed (${response.status})`);
    }

    return data;
  }

  window.API = {
    baseURL: API_BASE,
    get: (path) => request(path),
    post: (path, body) =>
      request(path, { method: "POST", body: JSON.stringify(body) }),
    upload: (path, formData) =>
      request(path, { method: "POST", body: formData }),
    put: (path, body) =>
      request(path, { method: "PUT", body: JSON.stringify(body) }),
    patch: (path, body) =>
      request(path, { method: "PATCH", body: JSON.stringify(body) }),
    delete: (path) =>
      request(path, { method: "DELETE" }),
  };
})();
