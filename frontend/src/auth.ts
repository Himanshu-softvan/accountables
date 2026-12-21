export type Session = {
  access_token: string;
  user: { email: string };
};

const SESSION_KEY = "accountable-session";
const AUTH_ERROR_KEY = "accountable-auth-error";

export function getSession(): Session | null {
  try {
    const value = localStorage.getItem(SESSION_KEY);
    return value ? (JSON.parse(value) as Session) : null;
  } catch {
    return null;
  }
}

function storeSession(session: Session): Session {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function signIn(
  email: string,
  password: string,
): Promise<Session> {
  if (
    import.meta.env.MODE === "test" ||
    import.meta.env.VITE_TEST_AUTH === "true"
  ) {
    if (!email || !password) throw new Error("Enter your email and password");
    return storeSession({ access_token: "test-session", user: { email } });
  }
  const configResponse = await fetch("/api/auth/config");
  const config = await configResponse.json();
  if (!config.url || !config.publishable_key)
    throw new Error("Sign in is not configured");
  const response = await fetch(
    `${config.url}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.publishable_key,
      },
      body: JSON.stringify({ email, password }),
    },
  );
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.msg || result.message || "Sign in failed");
  return storeSession({ access_token: result.access_token, user: result.user });
}

export function signOut(): void {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(AUTH_ERROR_KEY);
  window.dispatchEvent(new Event("accountable-session-changed"));
}

export function getAuthError(): string {
  try {
    return localStorage.getItem(AUTH_ERROR_KEY) ?? "";
  } catch {
    return "";
  }
}

export function signOutWithError(message: string): void {
  localStorage.removeItem(SESSION_KEY);
  localStorage.setItem(AUTH_ERROR_KEY, message);
  window.dispatchEvent(new Event("accountable-session-changed"));
}
