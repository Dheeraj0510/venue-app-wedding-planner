const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

let refreshPromise = null;

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    }).finally(() => {
      refreshPromise = null;
    });
  }
  const response = await refreshPromise;
  if (!response.ok) {
    const error = new Error("Session expired. Please sign in again.");
    error.status = 401;
    throw error;
  }
}

export async function apiRequest(path, options = {}, retryOnUnauthorized = true) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });

  if (
    response.status === 401 &&
    retryOnUnauthorized &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/register") &&
    !path.startsWith("/auth/refresh")
  ) {
    await refreshAccessToken();
    return apiRequest(path, options, false);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }

  return payload;
}

export async function getCurrentUser() {
  return apiRequest("/auth/me");
}

export async function updateProfile(data) {
  return apiRequest("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(data)
  });
}

export function dashboardForRole(role) {
  if (role === "owner") return "/owner";
  if (role === "admin") return "/admin";
  return "/";
}
