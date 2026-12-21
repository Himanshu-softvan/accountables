import { useEffect, useState } from "react";
import { signOut } from "./auth";
import { applyTheme, type ThemeMode } from "./theme";
import "./UserMenu.css";

const modes: ThemeMode[] = ["light", "dark", "system"];

export default function UserMenu({
  email,
  mode,
  setMode,
}: {
  email: string;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const initials = email
    .split("@")[0]
    .split(/[._-]/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  useEffect(() => {
    if (mode !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => applyTheme("system");
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [mode]);
  return (
    <div className="user-menu">
      <button
        className="avatar"
        type="button"
        aria-label={`User menu for ${email}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {initials}
      </button>
      {open && (
        <div className="user-menu-panel" role="menu" aria-label="User menu">
          <p className="user-email">{email}</p>
          <span className="menu-label">Theme</span>
          {modes.map((item) => (
            <button
              type="button"
              role="menuitemradio"
              aria-checked={mode === item}
              key={item}
              onClick={() => {
                applyTheme(item);
                setMode(item);
              }}
            >
              {item[0].toUpperCase() + item.slice(1)}
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            className="sign-out"
            onClick={() => signOut()}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
