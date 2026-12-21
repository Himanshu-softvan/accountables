import { getSession, signOutWithError } from "./auth";

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const session = getSession();
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
      ...options?.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    if (response.status === 401)
      signOutWithError(
        body.detail || "Your session was rejected. Please sign in again.",
      );
    throw new Error(body.detail || `Request failed (${response.status})`);
  }
  return response.json();
}
