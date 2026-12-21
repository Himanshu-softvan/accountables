import type { ThemeMode } from "./theme";
import SearchBox from "./SearchBox";
import UserMenu from "./UserMenu";

export default function Header({
  route,
  email,
  themeMode,
  setThemeMode,
}: {
  route: string;
  email: string;
  themeMode: ThemeMode;
  setThemeMode: (theme: ThemeMode) => void;
}) {
  const items = [
    ["dashboard", "Dashboard"],
    ["organizations", "Organizations"],
    ["contacts", "Contacts"],
    ["deals", "Deals"],
    ["pipeline", "Pipeline"],
  ];
  return (
    <nav className="topbar">
      <a className="brand" href="#dashboard">
        <span>A</span>Accountable
      </a>
      <div className="nav">
        {items.map(([key, label]) => (
          <a
            key={key}
            className={route.startsWith(key) ? "active" : ""}
            href={`#${key}`}
          >
            {label}
          </a>
        ))}
      </div>
      <SearchBox />
      {route === "dashboard" && (
        <select
          className="period-picker"
          aria-label="Dashboard period"
          defaultValue="quarter"
          onChange={(e) =>
            dispatchEvent(
              new CustomEvent("accountable-period", { detail: e.target.value }),
            )
          }
        >
          <option value="quarter">Quarter to date</option>
          <option value="year">Year to date</option>
          <option value="last_quarter">Last quarter</option>
          <option value="last_year">Last year</option>
        </select>
      )}
      <UserMenu email={email} mode={themeMode} setMode={setThemeMode} />
    </nav>
  );
}
