import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../api";

afterEach(() => vi.unstubAllGlobals());

describe("api", () => {
  it("returns JSON for successful responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    await expect(api<{ ok: boolean }>("/test")).resolves.toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledWith(
      "/api/test",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-session",
        }),
      }),
    );
  });

  it("throws field detail for failed responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ detail: "Invalid name" }), {
            status: 422,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    await expect(api("/test")).rejects.toThrow("Invalid name");
  });

  it("uses status fallback for non-JSON failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("bad", { status: 500 })),
    );
    await expect(api("/test")).rejects.toThrow("Request failed (500)");
  });

  it("stores the API rejection reason before clearing a rejected session", async () => {
    localStorage.setItem(
      "accountable-session",
      JSON.stringify({
        access_token: "bad-session",
        user: { email: "user@example.com" },
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ detail: "Could not verify session" }), {
            status: 401,
          }),
      ),
    );
    await expect(api("/dashboard")).rejects.toThrow("Could not verify session");
    expect(localStorage.getItem("accountable-session")).toBeNull();
    expect(localStorage.getItem("accountable-auth-error")).toBe(
      "Could not verify session",
    );
  });
});
