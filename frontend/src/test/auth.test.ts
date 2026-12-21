import { afterEach, describe, expect, it } from "vitest";
import {
  getAuthError,
  getSession,
  signIn,
  signOut,
  signOutWithError,
} from "../auth";

afterEach(() => localStorage.removeItem("accountable-session"));

describe("auth session", () => {
  it("stores a test sign-in and reads the current session", async () => {
    const session = await signIn("maya@example.com", "test-password");
    expect(session.access_token).toBe("test-session");
    expect(getSession()).toEqual(session);
  });

  it("handles malformed stored sessions", () => {
    localStorage.setItem("accountable-session", "not-json");
    expect(getSession()).toBeNull();
  });

  it("clears the session when signing out", () => {
    localStorage.setItem("accountable-session", "{}");
    signOut();
    expect(getSession()).toBeNull();
  });

  it("keeps the API rejection reason visible after signing out", () => {
    localStorage.setItem("accountable-session", "{}");
    signOutWithError("Supabase rejected the session");
    expect(getSession()).toBeNull();
    expect(getAuthError()).toBe("Supabase rejected the session");
  });
});
