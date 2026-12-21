import { useEffect, useMemo, useState } from "react";
import {
  searchRecords,
  type SearchGroup,
  type SearchResults,
} from "./searchApi";
import "./SearchBox.css";

const labels: Record<SearchGroup, string> = {
  organizations: "Organizations",
  contacts: "Contacts",
  deals: "Deals",
};

export default function SearchBox() {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<SearchResults>({
    organizations: [],
    contacts: [],
    deals: [],
  });
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!term.trim()) return;
    const timer = window.setTimeout(
      () =>
        searchRecords(term)
          .then(setResults)
          .catch(() =>
            setResults({ organizations: [], contacts: [], deals: [] }),
          ),
      160,
    );
    return () => window.clearTimeout(timer);
  }, [term]);
  const hasResults = useMemo(
    () => Object.values(results).some((rows) => rows.length > 0),
    [results],
  );
  return (
    <div className="global-search">
      <input
        aria-label="Search records"
        placeholder="Search records…"
        value={term}
        onChange={(event) => {
          setTerm(event.target.value);
          setResults({ organizations: [], contacts: [], deals: [] });
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      />
      {open && term.trim() && (
        <div className="search-results" aria-label="Search results">
          {hasResults ? (
            (
              Object.entries(results) as [
                SearchGroup,
                SearchResults[SearchGroup],
              ][]
            ).map(
              ([kind, rows]) =>
                rows.length > 0 && (
                  <section key={kind}>
                    <h3>{labels[kind]}</h3>
                    {rows.map((row) => (
                      <a
                        key={row.id}
                        href={`#${kind}/${row.id}`}
                        onClick={() => setOpen(false)}
                      >
                        {row.name}
                      </a>
                    ))}
                  </section>
                ),
            )
          ) : (
            <p>No matches</p>
          )}
        </div>
      )}
    </div>
  );
}
