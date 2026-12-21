import { test, expect } from "@playwright/test";

test("theme menu persists choices and System follows device preference", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page
    .getByRole("button", { name: "User menu for maya@example.com" })
    .click();
  await page.getByRole("menuitemradio", { name: "System" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page
    .getByRole("button", { name: "User menu for maya@example.com" })
    .click();
  await expect(
    page.getByRole("menuitemradio", { name: "System" }),
  ).toHaveAttribute("aria-checked", "true");
});

test("sign-in and user menu stay usable at phone width in both themes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const hasOverflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  expect(await hasOverflow()).toBe(false);
  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  const navLinks = page.locator(".topbar .nav a");
  await expect(navLinks).toHaveCount(5);
  const navFitsViewport = await navLinks.evaluateAll((links) => {
    const nav = links[0]?.parentElement?.getBoundingClientRect();
    return Boolean(
      nav &&
      links.every((link) => {
        const rect = link.getBoundingClientRect();
        return rect.left >= nav.left && rect.right <= nav.right;
      }),
    );
  });
  expect(navFitsViewport).toBe(true);
  await page
    .getByRole("button", { name: "User menu for maya@example.com" })
    .click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await hasOverflow()).toBe(false);
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  expect(await hasOverflow()).toBe(false);
});
