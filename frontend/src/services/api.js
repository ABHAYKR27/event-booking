export async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

export function parseJwtUser(token, email = "") {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return {
      id: payload.sub,
      email,
      role: payload.role || "customer",
      token,
    };
  } catch {
    return null;
  }
}

export const adminService = {
  getStats: (token) => apiRequest("/api/admin/stats", { token }),
  getAllBookings: (token) => apiRequest("/api/admin/bookings", { token }),
};
