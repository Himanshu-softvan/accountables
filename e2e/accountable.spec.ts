import { test, expect } from "@playwright/test";

test("loads dashboard and main sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Revenue won this quarter")).toBeVisible();
  await expect(page.getByText("Active pipeline")).toBeVisible();

  await page.getByRole("link", { name: "Organizations" }).click();
  await expect(
    page.getByRole("heading", { name: "Organizations" }),
  ).toBeVisible();
  await expect(page.getByPlaceholder("Search organizations")).toBeVisible();

  await page.getByRole("link", { name: "Contacts" }).click();
  await expect(page.getByRole("heading", { name: "Contacts" })).toBeVisible();

  await page.getByRole("link", { name: "Deals" }).click();
  await expect(page.getByRole("heading", { name: "Deals" })).toBeVisible();

  await page.getByRole("link", { name: "Pipeline" }).click();
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
  await expect(page.getByText("New", { exact: true }).first()).toBeVisible();
});

test("adds and searches an organization", async ({ page }) => {
  const name = `Browser Test ${Date.now()}`;
  await page.goto("/#organizations");
  await page.getByRole("button", { name: "New organization" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Industry").fill("Software");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByPlaceholder("Search organizations").fill(name);
  await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();
});
