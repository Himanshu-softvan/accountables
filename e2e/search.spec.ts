import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
});

test("finds partial case-insensitive results across record types", async ({
  page,
}) => {
  const prefix = `Qz${Date.now()}`;
  await page.evaluate(async (name) => {
    const token = JSON.parse(
      localStorage.getItem("accountable-session") ?? "{}",
    ).access_token;
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
    await Promise.all([
      fetch("/api/organizations", {
        method: "POST",
        headers,
        body: JSON.stringify({ name: `${name} Organization` }),
      }),
      fetch("/api/contacts", {
        method: "POST",
        headers,
        body: JSON.stringify({ name: `${name} Contact` }),
      }),
      fetch("/api/deals", {
        method: "POST",
        headers,
        body: JSON.stringify({ name: `${name} Deal` }),
      }),
    ]);
  }, prefix);
  await page
    .getByRole("textbox", { name: "Search records" })
    .fill(prefix.toLowerCase());
  await expect(
    page.getByRole("heading", { name: "Organizations" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Contacts" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Deals", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: `${prefix} Organization` }).click();
  await expect(
    page.getByRole("heading", { name: `${prefix} Organization` }),
  ).toBeVisible();
});
