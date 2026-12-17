const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

export function getToken() {
  return localStorage.getItem("token");
}

export function setToken(token: string) {
  localStorage.setItem("token", token);
}

export function clearToken() {
  localStorage.removeItem("token");
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json();

  if (!res.ok) {
    const message =
      data.error ||
      data.errors?.map((e: { message: string }) => e.message).join(", ") ||
      "Something went wrong";
    throw new Error(message);
  }

  return data as T;
}