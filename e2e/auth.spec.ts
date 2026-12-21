import { test, expect } from "@playwright/test";

test("pages and API require a signed-in user; sign-in and sign-out work", async ({
  page,
}) => {
  for (const route of [
    "dashboard",
    "organizations",
    "contacts",
    "deals",
    "pipeline",
  ]) {
    await page.goto(`/#${route}`);
    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();
  }
  const status = await page.evaluate(
    async () => (await fetch("/api/organizations")).status,
  );
  expect(status).toBe(401);
  const fakeSessionStatus = await page.evaluate(
    async () =>
      (
        await fetch("/api/dashboard", {
          headers: { Authorization: "Bearer test-session" },
        })
      ).status,
  );
  expect(fakeSessionStatus).toBe(200);
  const authConfig = await page.evaluate(async () => {
    const response = await fetch("/api/auth/config");
    return {
      status: response.status,
      contentType: response.headers.get("content-type"),
      body: await response.json(),
    };
  });
  expect(authConfig.status).toBe(200);
  expect(authConfig.contentType).toContain("application/json");
  expect(authConfig.body).toHaveProperty("url");
  expect(authConfig.body).toHaveProperty("publishable_key");
  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
  await page
    .getByRole("button", { name: "User menu for maya@example.com" })
    .click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});
