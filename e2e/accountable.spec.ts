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

test("toggles theme and remembers it after reload", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.removeItem("accountable-theme"));
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");

  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("dashboard and pipeline remain contained at tablet widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/#dashboard");
  await expect(
    page.getByRole("button", { name: "Switch to dark mode" }),
  ).toBeVisible();
  const dashboardOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(dashboardOverflow).toBe(false);

  await page.goto("/#pipeline");
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
  const pipelineOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(pipelineOverflow).toBe(false);
});

test("dashboard and navigation remain contained at narrow widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#dashboard");
  await expect(
    page.getByRole("button", { name: "Switch to dark mode" }),
  ).toBeVisible();
  const dashboardOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(dashboardOverflow).toBe(false);
});

test("dashboard remains contained at laptop width", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/#dashboard");
  await expect(
    page.getByRole("button", { name: "Switch to dark mode" }),
  ).toBeVisible();
  const dashboardOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(dashboardOverflow).toBe(false);
});
