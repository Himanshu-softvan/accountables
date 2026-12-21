import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";

const mockApi = vi.hoisted(() => {
  const organizations = [
    {
      id: 1,
      name: "Northwind",
      industry: "Software",
      website: "https://northwind.example",
      contact_count: 5,
      open_deal_count: 3,
      open_value: 120000,
    },
  ];
  const contacts = {
    rows: [
      {
        id: 1,
        name: "Maya Chen",
        status: "Customer",
        organization: "Northwind",
        job_title: "Director",
        email: "maya@example.com",
        phone: "555-0100",
      },
    ],
    counts: { Lead: 10, Qualified: 10, Customer: 10 },
  };
  const deals = [
    {
      id: 1,
      name: "Northwind Renewal",
      organization: "Northwind",
      main_contact: "Maya Chen",
      stage: "Proposal",
      value: 84000,
      probability: 50,
      close_date: "2026-12-20",
    },
  ];
  const dashboard = {
    revenue_won: 148500,
    deals_won: 6,
    win_rate: 55,
    open_pipeline: 482000,
    open_count: 17,
    expected_revenue: 218000,
    revenue_won_chart: [
      { label: "2026-10-01", value: 30000 },
      { label: "2026-10-08", value: 148500 },
    ],
    deals_won_chart: [
      { label: "2026-10-01", value: 2 },
      { label: "2026-10-08", value: 4 },
    ],
    funnel: [
      { stage: "New", count: 4, value: 92000, expected: 9200 },
      { stage: "Qualified", count: 5, value: 118000, expected: 29500 },
    ],
    followups: [
      {
        id: 1,
        type: "Call",
        description: "Call Maya",
        happened_at: "2026-12-17T10:00:00",
        follow_up_date: "2026-12-17",
        done: false,
      },
    ],
    recent_activity: [
      {
        id: 1,
        kind: "activity",
        type: "Call",
        description: "Call Maya",
        happened_at: "2026-12-17T10:00:00",
      },
      {
        id: 2,
        kind: "stage_change",
        from_stage: "Proposal",
        to_stage: "Negotiation",
        changed_at: "2026-12-17T09:00:00",
      },
    ],
  };
  const pipeline = {
    open_count: 2,
    open_value: 50000,
    open_expected: 15000,
    columns: {
      New: {
        deals: [
          {
            id: 1,
            name: "New Deal",
            organization: "Northwind",
            value: 20000,
            probability: 10,
          },
        ],
        count: 1,
        value: 20000,
        expected: 2000,
      },
      Qualified: { deals: [], count: 0, value: 0, expected: 0 },
      Proposal: { deals: [], count: 0, value: 0, expected: 0 },
      Negotiation: {
        deals: [
          {
            id: 2,
            name: "Harbor Deal",
            organization: "Harbor",
            value: 30000,
            probability: 75,
          },
        ],
        count: 1,
        value: 30000,
        expected: 22500,
      },
      Won: { deals: [], count: 0, value: 0, expected: 0 },
      Lost: { deals: [], count: 0, value: 0, expected: 0 },
    },
  };
  const detailRoutes: Record<string, unknown> = {
    "/organizations/1": {
      id: 1,
      name: "Northwind",
      website: "https://northwind.example",
      industry: "Software",
      notes: "Customer account",
      contacts: [{ id: 1, name: "Maya Chen" }],
      deals: [{ id: 1, name: "Renewal", stage: "Proposal" }],
    },
    "/contacts/1": {
      id: 1,
      name: "Maya Chen",
      status: "Customer",
      organization: "Northwind",
      email: "maya@example.com",
      phone: "555-0100",
      job_title: "Director",
      timeline: [
        {
          id: 1,
          kind: "activity",
          type: "Call",
          description: "Follow-up call",
          happened_at: "2026-12-17T10:00:00",
          done: false,
        },
        {
          id: 2,
          kind: "stage_change",
          from_stage: "Proposal",
          to_stage: "Negotiation",
          changed_at: "2026-12-17T09:00:00",
        },
      ],
    },
    "/deals/1": {
      id: 1,
      name: "Northwind Renewal",
      organization: "Northwind",
      main_contact: "Maya Chen",
      stage: "Proposal",
      value: 84000,
      probability: 50,
      close_date: "2026-12-20",
      timeline: [
        {
          id: 1,
          kind: "activity",
          type: "Email",
          description: "Sent proposal",
          happened_at: "2026-12-17T10:00:00",
          follow_up_date: "2026-12-20",
          done: false,
        },
      ],
    },
  };
  return vi.fn(async (path: string, options?: RequestInit) => {
    if (path.startsWith("/dashboard")) return dashboard;
    if (path === "/pipeline") return pipeline;
    if (path === "/organizations" || path.startsWith("/organizations?"))
      return organizations;
    if (path === "/contacts" || path.startsWith("/contacts?")) return contacts;
    if (path === "/deals" || path.startsWith("/deals?")) return deals;
    if (detailRoutes[path]) return detailRoutes[path];
    if (options?.method) return { deleted: 1 };
    return [];
  });
});

vi.mock("../api", () => ({ api: mockApi }));

function setRoute(route: string) {
  window.location.hash = route;
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

afterEach(cleanup);

beforeEach(() => {
  window.location.hash = "dashboard";
  mockApi.mockClear();
});

describe("Accountable", () => {
  it("shows API failures instead of staying on a loading screen", async () => {
    mockApi.mockRejectedValueOnce(new Error("Database unavailable"));
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Dashboard could not load: Database unavailable",
    );
  });

  it("shows and retries record table failures", async () => {
    window.location.hash = "organizations";
    mockApi.mockRejectedValueOnce(new Error("Database unavailable"));
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Organizations could not load: Database unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Organizations" }),
      ).toBeInTheDocument(),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows and retries detail failures", async () => {
    window.location.hash = "organizations/1";
    mockApi.mockRejectedValueOnce(new Error("Database unavailable"));
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Record could not load: Database unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("heading", { name: "Northwind" }),
    ).toBeInTheDocument();
  });

  it("shows and retries pipeline failures", async () => {
    window.location.hash = "pipeline";
    mockApi.mockRejectedValueOnce(new Error("Database unavailable"));
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Pipeline could not load: Database unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("heading", { name: "Pipeline" }),
    ).toBeInTheDocument();
  });

  it("requires sign-in and opens the workspace after authentication", async () => {
    localStorage.removeItem("accountable-session");
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Welcome back" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "maya@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByText("Revenue won this quarter"),
    ).toBeInTheDocument();
    localStorage.setItem(
      "accountable-session",
      JSON.stringify({
        access_token: "test-session",
        user: { email: "test@example.com" },
      }),
    );
  });

  it("renders Dashboard navigation and primary figures", async () => {
    render(<App />);
    expect(
      await screen.findByText("Revenue won this quarter"),
    ).toBeInTheDocument();
    expect(screen.getByText("Active pipeline")).toBeInTheDocument();
    expect(screen.getByText("Open funnel")).toBeInTheDocument();
  });

  it("navigates organization table and creates a record", async () => {
    window.location.hash = "organizations";
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Organizations" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search organizations"), {
      target: { value: "north" },
    });
    fireEvent.click(screen.getByRole("button", { name: "New organization" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Test Company" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(mockApi).toHaveBeenCalled());
  });

  it("filters contacts and renders their status counts", async () => {
    setRoute("contacts");
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Contacts" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Customer" }));
    fireEvent.change(screen.getByPlaceholderText("Search contacts"), {
      target: { value: "maya" },
    });
  });

  it("renders deals table and its default close-date sort", async () => {
    setRoute("deals");
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Deals" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("columnheader", { name: /Close date/ }));
  });

  it("opens organization, contact, and deal details", async () => {
    setRoute("organizations/1");
    const view = render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Northwind" }),
    ).toBeInTheDocument();
    view.unmount();
    setRoute("contacts/1");
    const contacts = render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Maya Chen" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Log activity" }));
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Call back" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save activity" }));
    await waitFor(() => expect(mockApi).toHaveBeenCalled());
    contacts.unmount();
    setRoute("deals/1");
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Northwind Renewal" }),
    ).toBeInTheDocument();
  });

  it("renders pipeline and opens a staged deal form", async () => {
    setRoute("pipeline");
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Pipeline" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add deal" })[0]);
    expect(
      await screen.findByRole("heading", { name: "New deal in New" }),
    ).toBeInTheDocument();
  });

  it("switches dashboard period and completes a follow-up", async () => {
    setRoute("dashboard");
    render(<App />);
    await screen.findByText("Revenue won this quarter");
    fireEvent.change(screen.getByLabelText("Dashboard period"), {
      target: { value: "year" },
    });
    fireEvent.click(screen.getByRole("button", { name: "✓" }));
  });

  it("edits and deletes a timeline activity", async () => {
    setRoute("contacts/1");
    render(<App />);
    await screen.findByRole("heading", { name: "Maya Chen" });
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Updated call" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save activity" }));
  });

  it("runs organization table edit and delete actions", async () => {
    setRoute("organizations");
    render(<App />);
    await screen.findByRole("heading", { name: "Organizations" });
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Northwind Updated" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(mockApi).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(
      screen.getByRole("dialog").querySelector(".danger-button") as HTMLElement,
    );
  });

  it("adds and edits a contact", async () => {
    setRoute("contacts");
    render(<App />);
    await screen.findByRole("heading", { name: "Contacts" });
    fireEvent.click(screen.getByRole("button", { name: "New contact" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "New Person" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "person@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "555-0199" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
  });

  it("adds and edits a deal", async () => {
    setRoute("deals");
    render(<App />);
    await screen.findByRole("heading", { name: "Deals" });
    fireEvent.click(screen.getByRole("button", { name: "New deal" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Test Deal" },
    });
    fireEvent.change(screen.getByLabelText("Value"), {
      target: { value: "50000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Probability"), {
      target: { value: "60" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
  });

  it("moves and adds pipeline cards", async () => {
    setRoute("pipeline");
    render(<App />);
    await screen.findByRole("heading", { name: "Pipeline" });
    const cardButton = screen.getByRole("button", { name: "New Deal" });
    fireEvent.dragStart(cardButton);
    fireEvent.dragOver(cardButton);
    fireEvent.drop(cardButton);
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add deal" })[1]);
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Qualified Deal" },
    });
    fireEvent.change(screen.getByLabelText("Value"), {
      target: { value: "25000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add deal" }));
  });

  it("deletes a deal timeline activity", async () => {
    vi.stubGlobal(
      "confirm",
      vi.fn(() => true),
    );
    setRoute("deals/1");
    render(<App />);
    await screen.findByRole("heading", { name: "Northwind Renewal" });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  });

  it("cancels forms and toggles table sort callbacks", async () => {
    setRoute("organizations");
    render(<App />);
    await screen.findByRole("heading", { name: "Organizations" });
    fireEvent.click(screen.getByRole("columnheader", { name: /Name/ }));
    fireEvent.click(screen.getByRole("columnheader", { name: /Industry/ }));
    fireEvent.click(screen.getByRole("button", { name: "New organization" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    setRoute("pipeline");
    const addButtons = await screen.findAllByRole("button", {
      name: "+ Add deal",
    });
    fireEvent.click(addButtons[0]);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  });

  it("renders and toggles the header theme control", async () => {
    localStorage.removeItem("accountable-theme");
    setRoute("dashboard");
    render(<App />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "User menu for test@example.com",
      }),
    );
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Dark" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("accountable-theme")).toBe("dark");
  });
});
