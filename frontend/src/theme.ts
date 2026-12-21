export type Theme = "light" | "dark";
export type ThemeMode = Theme | "system";

export const THEME_STORAGE_KEY = "accountable-theme";

export function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "system" ? saved : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(mode: ThemeMode): void {
  const theme =
    mode === "system" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : mode === "system"
        ? "light"
        : mode;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // The theme still applies when local storage is unavailable.
  }
}
