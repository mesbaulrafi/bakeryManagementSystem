const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

/**
 * Lightweight fetch wrapper for the Bakery Management REST API.
 * Automatically attaches JSON headers and Bearer token if present.
 */
export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("bakery_auth_token");
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  const isLoginRequest = endpoint.includes("/auth/login");
  if (response.status === 401 && !isLoginRequest && typeof window !== "undefined") {
    window.localStorage.removeItem("bakery_auth_token");
    window.localStorage.removeItem("bakery_current_user");
    window.dispatchEvent(new Event("bakery:unauthorized"));
    if (window.location.pathname !== "/login") {
      window.location.replace("/login");
    }
  }

  if (!response.ok || data?.ok === false) {
    throw new Error(data?.error || data?.message || `Request failed (${response.status})`);
  }

  return data;
}
