import { beforeEach, describe, expect, it } from "vitest";
import { applyTheme, getInitialTheme, THEME_STORAGE_KEY } from "../theme";

describe("theme preference", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("defaults to light", () => {
    expect(getInitialTheme()).toBe("light");
  });

  it("ignores invalid saved preferences", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "invalid");
    expect(getInitialTheme()).toBe("light");
  });

  it("initializes from a saved dark preference", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(getInitialTheme()).toBe("dark");
  });

  it("applies and persists dark mode", () => {
    applyTheme("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("applies and persists light mode", () => {
    applyTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("persists system and follows the device preference", () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => ({ matches: true }),
    });
    applyTheme("system");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
  });
});
