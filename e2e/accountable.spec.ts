import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Revenue won this quarter")).toBeVisible();
});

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

  await page
    .getByRole("button", { name: "User menu for maya@example.com" })
    .click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page
    .getByRole("button", { name: "User menu for maya@example.com" })
    .click();
  await page.getByRole("menuitemradio", { name: "Light" }).click();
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
    page.getByRole("button", { name: "User menu for maya@example.com" }),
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
    page.getByRole("button", { name: "User menu for maya@example.com" }),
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
    page.getByRole("button", { name: "User menu for maya@example.com" }),
  ).toBeVisible();
  const dashboardOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(dashboardOverflow).toBe(false);
});

test("hero text keeps contrast in both themes", async ({ page }) => {
  await page.goto("/#dashboard");
  await expect(page.locator(".main-metric")).toBeVisible();

  const contrast = async () =>
    page.evaluate(() => {
      const label = document.querySelector(".main-metric small");
      const card = document.querySelector(".main-metric");
      if (!(label instanceof HTMLElement) || !(card instanceof HTMLElement)) {
        throw new Error("Hero text or card was not rendered");
      }

      const parse = (color: string) =>
        color
          .match(/\d+(?:\.\d+)?/g)
          ?.slice(0, 3)
          .map((value) => Number(value)) ?? [];
      const luminance = (rgb: number[]) =>
        rgb
          .map((value) => {
            const channel = value / 255;
            return channel <= 0.03928
              ? channel / 12.92
              : ((channel + 0.055) / 1.055) ** 2.4;
          })
          .reduce(
            (sum, channel, index) =>
              sum + channel * [0.2126, 0.7152, 0.0722][index],
            0,
          );
      const labelColor = parse(getComputedStyle(label).color);
      const cardColor = parse(getComputedStyle(card).backgroundColor);
      const light = luminance(labelColor);
      const dark = luminance(cardColor);
      const ratio =
        (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);
      return ratio;
    });

  await expect.poll(() => contrast()).toBeGreaterThanOrEqual(4.5);

  await page
    .getByRole("button", { name: "User menu for maya@example.com" })
    .click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect.poll(() => contrast()).toBeGreaterThanOrEqual(4.5);
});
