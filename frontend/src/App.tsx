import React, {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "./api";
import { applyTheme, getInitialTheme, type ThemeMode } from "./theme";
import { getSession, type Session } from "./auth";
import AuthForm from "./AuthForm";
import Header from "./Header";

type Org = {
  id: number;
  name: string;
  website?: string;
  industry?: string;
  notes?: string;
  contact_count?: number;
  open_deal_count?: number;
  open_value?: number;
  contacts?: Contact[];
  deals?: Deal[];
};
type Contact = {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  job_title?: string;
  organization_id?: number;
  organization?: string;
  status: string;
  timeline?: TimelineItem[];
};
type Deal = {
  id: number;
  name: string;
  organization_id?: number;
  organization?: string;
  main_contact_id?: number;
  main_contact?: string;
  stage: string;
  value: number;
  probability: number;
  close_date?: string;
  position: number;
  late_days?: number;
  expected_revenue?: number;
  timeline?: TimelineItem[];
};
type Activity = {
  id: number;
  type: string;
  description: string;
  happened_at: string;
  follow_up_date?: string;
  done: boolean;
  deal_id?: number;
  contact_id?: number;
  created_by?: string;
};
type ActivityTimeline = Activity & {
  kind: "activity";
  deal_name?: string;
};
type StageTimeline = {
  kind: "stage_change";
  id: number;
  deal_id: number;
  from_stage: string;
  to_stage: string;
  changed_at: string;
  deal_name?: string;
};
type TimelineItem = ActivityTimeline | StageTimeline;
type TableRow = {
  id: number;
  name: string;
  [key: string]: string | number | boolean | null | undefined;
};
type DashboardData = {
  revenue_won: number;
  deals_won: number;
  win_rate: number | null;
  open_pipeline: number;
  open_count: number;
  expected_revenue: number;
  revenue_won_chart: Array<{ label: string; value: number }>;
  deals_won_chart: Array<{ label: string; value: number }>;
  funnel: Array<{
    stage: string;
    count: number;
    value: number;
    expected: number;
  }>;
  followups: Activity[];
  recent_activity: TimelineItem[];
};
type ContactsResponse = {
  rows: Contact[];
  counts: Record<string, number>;
};
type PipelineColumn = {
  deals: Deal[];
  count: number;
  value: number;
  expected: number;
};
type PipelineData = {
  columns: Record<string, PipelineColumn>;
  open_count: number;
  open_value: number;
  open_expected: number;
};
type DetailRecord = {
  id: number;
  name: string;
  website?: string;
  industry?: string;
  notes?: string;
  status?: string;
  organization?: string;
  email?: string;
  phone?: string;
  job_title?: string;
  organization_id?: number;
  main_contact?: string;
  stage?: string;
  value?: number;
  probability?: number;
  close_date?: string;
  contacts?: Contact[];
  deals?: Deal[];
  timeline?: TimelineItem[];
  created_by?: string;
};
type RecordDraft = Partial<Org & Contact & Deal> & { id?: number };

const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
const STAGE_PROBABILITY: Record<string, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
};

function isDetailKind(
  value: string,
): value is "organizations" | "contacts" | "deals" {
  return value === "organizations" || value === "contacts" || value === "deals";
}

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function useRoute() {
  const [route, setRoute] = useState(location.hash.slice(1) || "dashboard");
  useEffect(() => {
    const handler = () => setRoute(location.hash.slice(1) || "dashboard");
    addEventListener("hashchange", handler);
    return () => removeEventListener("hashchange", handler);
  }, []);
  return route;
}

function Shell({
  route,
  children,
  email,
}: {
  route: string;
  children: React.ReactNode;
  email: string;
}) {
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialTheme);
  useEffect(() => {
    applyTheme(themeMode);
  }, [themeMode]);
  return (
    <div className="shell">
      <Header
        route={route}
        email={email}
        themeMode={themeMode}
        setThemeMode={setThemeMode}
      />
      <main>{children}</main>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Dashboard() {
  const [period, setPeriod] = useState("quarter");
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(
    () =>
      api<DashboardData>(`/dashboard?period=${period}`)
        .then((result) => {
          setData(result);
          setError("");
        })
        .catch((reason: unknown) =>
          setError(
            reason instanceof Error
              ? reason.message
              : "Dashboard could not load",
          ),
        ),
    [period],
  );
  useEffect(() => {
    const handler = (event: Event) =>
      setPeriod((event as CustomEvent<string>).detail);
    addEventListener("accountable-period", handler);
    return () => removeEventListener("accountable-period", handler);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  if (error)
    return (
      <div className="loading" role="alert">
        Dashboard could not load: {error}
      </div>
    );
  if (!data) return <div className="loading">Loading dashboard...</div>;
  return (
    <>
      <div className="hero">
        <div className="main-metric">
          <small>Revenue won this quarter</small>
          <strong>{money(data.revenue_won)}</strong>
        </div>
        <Kpi
          label="Deals won"
          value={String(data.deals_won)}
          detail={"+2 vs. last quarter"}
        />
        <Kpi
          label="Win rate"
          value={data.win_rate === null ? "-" : `${data.win_rate}%`}
          detail={`${data.deals_won} decisions`}
        />
        <Kpi
          label="Open pipeline"
          value={money(data.open_pipeline)}
          detail={`${data.open_count} deals`}
        />
        <Kpi
          label="Expected revenue"
          value={money(data.expected_revenue)}
          detail="45% weighted"
        />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-left">
          <div className="chart-grid">
            <section className="panel">
              <h2>Revenue won</h2>
              <LineChart points={data.revenue_won_chart || []} />
            </section>
            <section className="panel">
              <h2>Deals won</h2>
              <BarChart points={data.deals_won_chart || []} />
            </section>
          </div>
          <section className="pipeline-section">
            <div className="pipeline-title">
              <h2>Active pipeline</h2>
              <b>
                {money(data.open_pipeline)} open ·{" "}
                {money(data.expected_revenue)} expected
              </b>
            </div>
            <MiniBoard />
          </section>
        </div>
        <aside className="dashboard-side">
          <section className="panel funnel-panel">
            <h2>Open funnel</h2>
            {data.funnel
              .slice()
              .reverse()
              .map((f, i) => (
                <div className="funnel-row" key={f.stage}>
                  <span>{f.stage}</span>
                  <div className="track">
                    <i
                      style={{
                        width: `${70 - i * 8}%`,
                        background: [
                          "var(--cerulean)",
                          "var(--sea)",
                          "var(--coral)",
                          "var(--yellow)",
                        ][i],
                      }}
                    />
                  </div>
                  <b>{money(f.value)}</b>
                </div>
              ))}
          </section>
          <section className="panel feed-panel">
            <h2>Follow-ups</h2>
            {data.followups.slice(0, 4).map((a: Activity) => (
              <div className="feed-row" key={a.id}>
                <button
                  onClick={() =>
                    api(`/activities/${a.id}/done?done=true`, {
                      method: "PATCH",
                    }).then(load)
                  }
                >
                  ✓
                </button>
                <div>
                  <b>{a.description}</b>
                  <small>
                    {a.follow_up_date &&
                    a.follow_up_date < new Date().toISOString().slice(0, 10)
                      ? "Overdue"
                      : "Upcoming"}{" "}
                    · {a.follow_up_date}
                  </small>
                </div>
              </div>
            ))}
            <h2>Recent activity</h2>
            {data.recent_activity.slice(0, 4).map((a) => (
              <div className="feed-row" key={`${a.kind}-${a.id}`}>
                <div>
                  <b>
                    {a.kind === "activity"
                      ? a.description
                      : `Moved ${a.from_stage} to ${a.to_stage}`}
                  </b>
                  <small>Recent</small>
                </div>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </>
  );
}

function Kpi({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="metric">
      <small>{label}</small>
      <strong>{value}</strong>
      <em>{detail}</em>
    </div>
  );
}

function LineChart({
  points,
}: {
  points: Array<{ label: string; value: number }>;
}) {
  const values = points.map((p) => p.value);
  const max = Math.max(...values, 1);
  const coords = values
    .map((value, index) => {
      const x =
        values.length === 1 ? 215 : 20 + (index * 390) / (values.length - 1);
      const y = 134 - (value / max) * 106;
      return `${x},${y}`;
    })
    .join(" ");
  const coordParts = coords.split(" ");
  const last = coordParts.length
    ? coordParts[coordParts.length - 1].split(",")
    : ["410", "28"];
  return (
    <div className="line-chart">
      <svg viewBox="0 0 430 174" preserveAspectRatio="none">
        <g stroke="var(--divider)">
          <line x1="20" y1="20" x2="410" y2="20" />
          <line x1="20" y1="58" x2="410" y2="58" />
          <line x1="20" y1="96" x2="410" y2="96" />
          <line x1="20" y1="134" x2="410" y2="134" />
        </g>
        {values.length > 0 && (
          <>
            <polyline
              points={coords}
              fill="none"
              stroke="var(--success)"
              strokeWidth="5"
            />
            <circle cx={last[0]} cy={last[1]} r="6" fill="var(--sea)" />
          </>
        )}
      </svg>
    </div>
  );
}

function BarChart({
  points,
}: {
  points: Array<{ label: string; value: number }>;
}) {
  const bars = points.map((p) => p.value);
  const max = Math.max(...bars, 1);
  const colors = [
    "var(--yellow)",
    "var(--coral)",
    "var(--cerulean)",
    "var(--sea)",
    "var(--raspberry)",
    "var(--ink)",
  ];
  return (
    <div className="bar-chart">
      {bars.map((value, i) => (
        <i
          key={i}
          title={`${points[i]?.label}: ${value}`}
          style={{
            height: `${Math.max(8, (value / max) * 100)}%`,
            background: colors[i % colors.length],
          }}
        />
      ))}
    </div>
  );
}

function MiniBoard() {
  const [rows, setRows] = useState<PipelineData | null>(null);
  useEffect(() => {
    api<PipelineData>("/pipeline").then(setRows);
  }, []);
  if (!rows) return null;
  return (
    <div className="mini-board">
      {STAGES.map((stage) => {
        const col = rows.columns[stage];
        return (
          <div className="mini-column" key={stage}>
            <div className="mini-col-head">
              <div>
                <strong>{stage}</strong>
                <small>
                  {stage === "Won" || stage === "Lost"
                    ? "This quarter"
                    : `${money(col.value)} · ${money(col.expected)} exp.`}
                </small>
              </div>
              <b>{col.count}</b>
            </div>
            {col.deals.slice(0, 2).map((d: Deal) => (
              <div className="mini-card" key={d.id}>
                <strong>{d.name}</strong>
                <span>{d.organization || "No organization"}</span>
                <div>
                  <b>{money(d.value)}</b>
                  <small>{d.probability}%</small>
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function compareTableRows(
  a: TableRow,
  b: TableRow,
  kind: "organizations" | "contacts" | "deals",
  sort: { key: string; asc: boolean },
) {
  if (kind === "deals" && sort.key === "close_date") {
    if (!a.close_date && b.close_date) return 1;
    if (a.close_date && !b.close_date) return -1;
    if (!a.close_date && !b.close_date) return 0;
  }
  const av = a[sort.key] ?? "";
  const bv = b[sort.key] ?? "";
  const out =
    typeof av === "number" && typeof bv === "number"
      ? av - bv
      : String(av).localeCompare(String(bv));
  return sort.asc ? out : -out;
}

function RecordTable({
  kind,
}: {
  kind: "organizations" | "contacts" | "deals";
}) {
  const [rows, setRows] = useState<TableRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState(
    kind === "deals"
      ? { key: "close_date", asc: true }
      : { key: "name", asc: true },
  );
  const [editing, setEditing] = useState<RecordDraft | null>(null);
  const [confirm, setConfirm] = useState<RecordDraft | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    if (kind === "contacts") {
      return api<ContactsResponse>(
        `/contacts?search=${encodeURIComponent(search)}&status=${status}`,
      )
        .then((v) => {
          setRows(v.rows.map((row) => row as unknown as TableRow));
          setError("");
        })
        .catch((reason: unknown) =>
          setError(
            reason instanceof Error ? reason.message : "Please try again.",
          ),
        );
    }
    return api<TableRow[]>(`/${kind}?search=${encodeURIComponent(search)}`)
      .then((loadedRows) => {
        setRows(loadedRows);
        setError("");
      })
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error ? reason.message : "Please try again.",
        ),
      );
  }, [kind, search, status]);
  useEffect(() => {
    load();
  }, [load]);
  const sorted = useMemo(
    () => [...rows].sort((a, b) => compareTableRows(a, b, kind, sort)),
    [kind, rows, sort],
  );
  const deleteRecord = async () => {
    if (!confirm) return;
    await api(`/${kind}/${confirm.id}`, { method: "DELETE" });
    setConfirm(null);
    load();
  };
  const columns =
    kind === "organizations"
      ? [
          ["name", "Name"],
          ["industry", "Industry"],
          ["website", "Website"],
          ["open_deal_count", "Open deals"],
          ["open_value", "Open value"],
          ["created_by", "Added by"],
        ]
      : kind === "contacts"
        ? [
            ["name", "Name"],
            ["status", "Status"],
            ["organization", "Organization"],
            ["job_title", "Job title"],
            ["email", "Email"],
            ["phone", "Phone"],
            ["created_by", "Added by"],
          ]
        : [
            ["name", "Name"],
            ["organization", "Organization"],
            ["main_contact", "Main contact"],
            ["stage", "Stage"],
            ["value", "Value"],
            ["probability", "Probability"],
            ["close_date", "Close date"],
            ["created_by", "Added by"],
          ];
  return (
    <section>
      <div className="page-head">
        <div>
          <h1>{kind[0].toUpperCase() + kind.slice(1)}</h1>
          <p>
            {sorted.length} {kind}
          </p>
        </div>
        <button className="primary" onClick={() => setEditing({})}>
          New {kind.slice(0, -1)}
        </button>
      </div>
      <div className="table-toolbar">
        <input
          aria-label="Search"
          placeholder={`Search ${kind}`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {kind === "contacts" && (
          <div className="filters">
            {["All", "Lead", "Qualified", "Customer"].map((s) => (
              <button
                key={s}
                className={status === s ? "selected" : ""}
                onClick={() => setStatus(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      {error && (
        <div role="alert">
          {kind[0].toUpperCase() + kind.slice(1)} could not load: {error}{" "}
          <button onClick={load}>Retry</button>
        </div>
      )}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map(([key, label]) => (
                <th
                  key={key}
                  onClick={() =>
                    setSort((s) => ({
                      key,
                      asc: s.key === key ? !s.asc : true,
                    }))
                  }
                >
                  {label}
                  {sort.key === key ? (sort.asc ? " ↑" : " ↓") : ""}
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id}>
                {columns.map(([key]) => (
                  <td key={key}>
                    {key === "name" ? (
                      <button
                        className="table-link"
                        onClick={() => (location.hash = `${kind}/${row.id}`)}
                      >
                        {String(row[key] || "—")}
                      </button>
                    ) : key === "value" || key === "open_value" ? (
                      money(Number(row[key] || 0))
                    ) : key === "probability" ? (
                      `${row[key]}%`
                    ) : (
                      String(row[key] || "—")
                    )}
                  </td>
                ))}
                <td
                  className="row-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button onClick={() => setEditing(row)}>Edit</button>
                  <button className="danger" onClick={() => setConfirm(row)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <RecordForm
          kind={kind}
          record={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
      {confirm && (
        <Modal
          title={`Delete ${confirm.name}?`}
          onClose={() => setConfirm(null)}
        >
          <p>
            This action cannot be undone. Linked records may be removed or
            unlinked.
          </p>
          <div className="modal-actions">
            <button onClick={() => setConfirm(null)}>Cancel</button>
            <button className="danger-button" onClick={deleteRecord}>
              Delete
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}

function RecordForm({
  kind,
  record,
  onClose,
  onSaved,
}: {
  kind: "organizations" | "contacts" | "deals";
  record: RecordDraft;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  useEffect(() => {
    api<Org[]>("/organizations").then(setOrgs);
    if (kind === "deals")
      api<ContactsResponse>("/contacts").then((v) => setContacts(v.rows));
  }, [kind]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data: Record<string, string | number | null> = {};
    for (const [key, value] of fd.entries()) {
      if (typeof value !== "string") continue;
      data[key] = value === "" ? null : value;
    }
    if (data.organization_id)
      data.organization_id = Number(data.organization_id);
    if (data.main_contact_id)
      data.main_contact_id = Number(data.main_contact_id);
    if (data.value) data.value = Number(data.value);
    if (data.probability) data.probability = Number(data.probability);
    await api(`/${kind}${record.id ? `/${record.id}` : ""}`, {
      method: record.id ? "PUT" : "POST",
      body: JSON.stringify(data),
    });
    onSaved();
  };
  return (
    <Modal
      title={`${record.id ? "Edit" : "New"} ${kind.slice(0, -1)}`}
      onClose={onClose}
    >
      <form className="form" onSubmit={submit}>
        {kind === "organizations" && (
          <>
            <label>
              Name
              <input name="name" required defaultValue={record.name} />
            </label>
            <label>
              Website
              <input name="website" defaultValue={record.website} />
            </label>
            <label>
              Industry
              <input name="industry" defaultValue={record.industry} />
            </label>
            <label>
              Notes
              <textarea name="notes" defaultValue={record.notes} />
            </label>
          </>
        )}
        {kind === "contacts" && (
          <>
            <label>
              Name
              <input name="name" required defaultValue={record.name} />
            </label>
            <label>
              Email
              <input name="email" type="email" defaultValue={record.email} />
            </label>
            <label>
              Phone
              <input name="phone" defaultValue={record.phone} />
            </label>
            <label>
              Job title
              <input name="job_title" defaultValue={record.job_title} />
            </label>
            <label>
              Organization
              <select
                name="organization_id"
                defaultValue={record.organization_id || ""}
              >
                <option value="">None</option>
                {orgs.map((o) => (
                  <option value={o.id} key={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select name="status" defaultValue={record.status || "Lead"}>
                <option>Lead</option>
                <option>Qualified</option>
                <option>Customer</option>
              </select>
            </label>
          </>
        )}
        {kind === "deals" && (
          <>
            <label>
              Name
              <input name="name" required defaultValue={record.name} />
            </label>
            <label>
              Organization
              <select
                name="organization_id"
                defaultValue={record.organization_id || ""}
              >
                {orgs.map((o) => (
                  <option value={o.id} key={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Main contact
              <select
                name="main_contact_id"
                defaultValue={record.main_contact_id || ""}
              >
                <option value="">None</option>
                {contacts.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Stage
              <select name="stage" defaultValue={record.stage || "New"}>
                {STAGES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Value
              <input
                name="value"
                type="number"
                min="0"
                defaultValue={record.value || 0}
              />
            </label>
            <label>
              Probability
              <input
                name="probability"
                type="number"
                min="0"
                max="100"
                defaultValue={record.probability}
              />
            </label>
            <label>
              Close date
              <input
                name="close_date"
                type="date"
                defaultValue={record.close_date || ""}
              />
            </label>
          </>
        )}
        <div className="modal-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" type="submit">
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}

function LoadState({
  error,
  message,
  loading,
  onRetry,
}: {
  error: string;
  message: string;
  loading: string;
  onRetry: () => void;
}) {
  if (!error) return <div className="loading">{loading}</div>;
  return (
    <div role="alert">
      {message}: {error} <button onClick={onRetry}>Retry</button>
    </div>
  );
}

function Detail({
  kind,
  id,
}: {
  kind: "organizations" | "contacts" | "deals";
  id: number;
}) {
  const [row, setRow] = useState<DetailRecord | null>(null);
  const [error, setError] = useState("");
  const [activityOpen, setActivityOpen] = useState(false);
  const [editingActivity, setEditingActivity] =
    useState<ActivityTimeline | null>(null);
  const load = useCallback(() => {
    return api<DetailRecord>(`/${kind}/${id}`)
      .then((loadedRow) => {
        setRow(loadedRow);
        setError("");
      })
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error ? reason.message : "Please try again.",
        ),
      );
  }, [kind, id]);
  useEffect(() => {
    load();
  }, [load]);
  if (!row)
    return (
      <LoadState
        error={error}
        message="Record could not load"
        loading="Loading record..."
        onRetry={load}
      />
    );
  const title = kind === "organizations" ? row.name : row.name;
  return (
    <section className="detail">
      <a className="back" href={`#${kind}`}>
        ← {kind}
      </a>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p>{kind.slice(0, -1)}</p>
        </div>
        {kind !== "organizations" && (
          <button className="primary" onClick={() => setActivityOpen(true)}>
            Log activity
          </button>
        )}
      </div>
      <div className="detail-grid">
        <article className="panel detail-main">
          {kind === "organizations" && (
            <>
              <Info label="Website" value={row.website} />
              <Info label="Industry" value={row.industry} />
              <Info label="Notes" value={row.notes} />
              <h2>Contacts</h2>
              {row.contacts?.map((c: Contact) => (
                <a className="link-row" key={c.id} href={`#contacts/${c.id}`}>
                  {c.name}
                </a>
              ))}
              <h2>Deals</h2>
              {row.deals?.map((d: Deal) => (
                <a className="link-row" key={d.id} href={`#deals/${d.id}`}>
                  {d.name} · {d.stage}
                </a>
              ))}
            </>
          )}
          {kind === "contacts" && (
            <>
              <Info label="Status" value={row.status} />
              <Info label="Organization" value={row.organization} />
              <Info label="Email" value={row.email} />
              <Info label="Phone" value={row.phone} />
              <Info label="Job title" value={row.job_title} />
            </>
          )}
          {kind === "deals" && (
            <>
              <Info label="Organization" value={row.organization} />
              <Info label="Main contact" value={row.main_contact} />
              <Info label="Stage" value={row.stage} />
              <Info label="Value" value={money(row.value ?? 0)} />
              <Info label="Probability" value={`${row.probability ?? 0}%`} />
              <Info label="Close date" value={row.close_date} />
            </>
          )}
          <Info label="Added by" value={row.created_by} />
        </article>
        {kind !== "organizations" && (
          <article className="panel timeline">
            <h2>Timeline</h2>
            {row.timeline?.map((item: TimelineItem, i: number) => (
              <div className="timeline-row" key={i}>
                <span className={`timeline-dot ${item.kind}`} />
                <div>
                  {item.kind === "stage_change" ? (
                    <b>
                      Moved from {item.from_stage} to {item.to_stage}
                    </b>
                  ) : (
                    <>
                      <b>{item.type}</b>
                      <p>{item.description}</p>
                      {item.follow_up_date && (
                        <small>
                          Follow-up: {item.follow_up_date} ·{" "}
                          {item.done ? "Done" : "Open"}
                        </small>
                      )}
                    </>
                  )}
                  <small>
                    {item.kind === "activity"
                      ? item.happened_at
                      : item.changed_at}
                  </small>
                  {item.kind === "activity" && item.created_by && (
                    <small>Added by {item.created_by}</small>
                  )}
                  {item.kind === "activity" && (
                    <div className="timeline-actions">
                      <button onClick={() => setEditingActivity(item)}>
                        Edit
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm("Delete this activity?")) {
                            await api(`/activities/${item.id}`, {
                              method: "DELETE",
                            });
                            load();
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </article>
        )}
      </div>
      {activityOpen && (
        <ActivityForm
          kind={kind}
          id={id}
          onClose={() => setActivityOpen(false)}
          onSaved={() => {
            setActivityOpen(false);
            load();
          }}
        />
      )}
      {editingActivity && (
        <ActivityForm
          kind={kind}
          id={id}
          record={editingActivity}
          onClose={() => setEditingActivity(null)}
          onSaved={() => {
            setEditingActivity(null);
            load();
          }}
        />
      )}
    </section>
  );
}

function Info({ label, value }: { label: string; value?: string }) {
  return (
    <div className="info">
      <small>{label}</small>
      <b>{value || "—"}</b>
    </div>
  );
}

function ActivityForm({
  kind,
  id,
  record,
  onClose,
  onSaved,
}: {
  kind: "organizations" | "contacts" | "deals";
  id: number;
  record?: ActivityTimeline;
  onClose: () => void;
  onSaved: () => void;
}) {
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {
      type: fd.get("type"),
      description: fd.get("description"),
      happened_at: fd.get("happened_at"),
      follow_up_date: fd.get("follow_up_date") || null,
      done: fd.get("done") === "on",
      contact_id: kind === "contacts" ? id : null,
      deal_id: kind === "deals" ? id : null,
    };
    await api(record ? `/activities/${record.id}` : "/activities", {
      method: record ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    onSaved();
  };
  return (
    <Modal title={record ? "Edit activity" : "Log activity"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>
          Type
          <select name="type" defaultValue={record?.type || "Note"}>
            <option>Note</option>
            <option>Call</option>
            <option>Email</option>
          </select>
        </label>
        <label>
          Description
          <textarea
            name="description"
            required
            defaultValue={record?.description || ""}
          />
        </label>
        <label>
          When
          <input
            name="happened_at"
            type="datetime-local"
            defaultValue={
              record?.happened_at
                ? record.happened_at.slice(0, 16)
                : new Date().toISOString().slice(0, 16)
            }
          />
        </label>
        <label>
          Follow-up date
          <input
            name="follow_up_date"
            type="date"
            defaultValue={record?.follow_up_date || ""}
          />
        </label>
        <label className="check">
          <input
            name="done"
            type="checkbox"
            defaultChecked={record?.done || false}
          />{" "}
          Mark done
        </label>
        <div className="modal-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">Save activity</button>
        </div>
      </form>
    </Modal>
  );
}

function Pipeline() {
  const [data, setData] = useState<PipelineData | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState<number | null>(null);
  const [addStage, setAddStage] = useState<string | null>(null);
  const load = useCallback(() => {
    return api<PipelineData>("/pipeline")
      .then((loadedData) => {
        setData(loadedData);
        setError("");
      })
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error ? reason.message : "Please try again.",
        ),
      );
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const drop = async (stage: string, e: React.DragEvent, position: number) => {
    e.preventDefault();
    if (dragging === null || !data) return;
    await api(
      `/deals/${dragging}/move?stage=${encodeURIComponent(stage)}&position=${position}`,
      { method: "POST" },
    );
    setDragging(null);
    load();
  };
  if (!data)
    return (
      <LoadState
        error={error}
        message="Pipeline could not load"
        loading="Loading pipeline..."
        onRetry={load}
      />
    );
  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Pipeline</h1>
          <p>{data.open_count} open deals</p>
        </div>
        <div className="pipeline-total">
          <b>{money(data.open_value)} open</b>
          <span>{money(data.open_expected)} expected</span>
        </div>
      </div>
      <div className="board">
        {STAGES.map((stage) => {
          const col = data.columns[stage];
          return (
            <div
              className={`board-column ${stage.toLowerCase()}`}
              key={stage}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => drop(stage, e, col.deals.length)}
            >
              <div className="board-col-head">
                <div>
                  <strong>{stage}</strong>
                  <small>
                    {stage === "Won" || stage === "Lost"
                      ? "This quarter"
                      : `${money(col.value)} · ${money(col.expected)} exp.`}
                  </small>
                </div>
                <b>{col.count}</b>
              </div>
              {col.deals.map((d: Deal, index: number) => (
                <article
                  className="deal-card"
                  draggable
                  key={d.id}
                  onDragStart={() => setDragging(d.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    drop(stage, e, index);
                  }}
                >
                  <button
                    className="deal-card-link"
                    onClick={() => (location.hash = `deals/${d.id}`)}
                  >
                    <strong>{d.name}</strong>
                  </button>
                  <small>{d.organization || "No organization"}</small>
                  <div>
                    <b>{money(d.value)}</b>
                    {d.late_days ? (
                      <span className="late">Late {d.late_days}d</span>
                    ) : (
                      <span>{d.probability}%</span>
                    )}
                  </div>
                </article>
              ))}
              <button className="add-card" onClick={() => setAddStage(stage)}>
                + Add deal
              </button>
            </div>
          );
        })}
      </div>
      {addStage && (
        <PipelineDealForm
          stage={addStage}
          onClose={() => setAddStage(null)}
          onSaved={() => {
            setAddStage(null);
            load();
          }}
        />
      )}
    </section>
  );
}

function PipelineDealForm({
  stage,
  onClose,
  onSaved,
}: {
  stage: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  useEffect(() => {
    api<Org[]>("/organizations").then(setOrgs);
    api<ContactsResponse>("/contacts").then((v) => setContacts(v.rows));
  }, []);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      name: String(fd.get("name")),
      organization_id: Number(fd.get("organization_id")),
      main_contact_id: fd.get("main_contact_id")
        ? Number(fd.get("main_contact_id"))
        : null,
      stage,
      value: Number(fd.get("value")),
      probability: Number(fd.get("probability") || STAGE_PROBABILITY[stage]),
      close_date: fd.get("close_date") || null,
    };
    await api("/deals", { method: "POST", body: JSON.stringify(data) });
    onSaved();
  };
  return (
    <Modal title={`New deal in ${stage}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>
          Name
          <input name="name" required />
        </label>
        <label>
          Organization
          <select name="organization_id" required>
            {orgs.map((o) => (
              <option value={o.id} key={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Main contact
          <select name="main_contact_id">
            <option value="">None</option>
            {contacts.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Value
          <input name="value" type="number" min="0" defaultValue="0" />
        </label>
        <label>
          Probability
          <input
            name="probability"
            type="number"
            min="0"
            max="100"
            placeholder="Stage default"
          />
        </label>
        <label>
          Close date
          <input name="close_date" type="date" />
        </label>
        <div className="modal-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">Add deal</button>
        </div>
      </form>
    </Modal>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(getSession);
  const route = useRoute();
  useEffect(() => {
    const refresh = () => setSession(getSession());
    addEventListener("accountable-session-changed", refresh);
    return () => removeEventListener("accountable-session-changed", refresh);
  }, []);
  if (!session) return <AuthForm onSignedIn={() => setSession(getSession())} />;
  let content;
  if (route === "dashboard") content = <Dashboard />;
  else if (route === "organizations")
    content = <RecordTable kind="organizations" />;
  else if (route === "contacts") content = <RecordTable kind="contacts" />;
  else if (route === "deals") content = <RecordTable kind="deals" />;
  else if (route === "pipeline") content = <Pipeline />;
  else {
    const [kind, id] = route.split("/");
    if (isDetailKind(kind) && id)
      content = <Detail kind={kind} id={Number(id)} />;
    else content = <Dashboard />;
  }
  return (
    <Shell route={route} email={session.user.email}>
      {content}
    </Shell>
  );
}
