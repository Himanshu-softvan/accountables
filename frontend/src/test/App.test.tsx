import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "../App";

vi.mock("../api", () => ({
  api: vi.fn(async (path: string) => {
    if (path === "/dashboard?period=quarter") return {
      revenue_won: 148500, deals_won: 6, win_rate: 55, open_pipeline: 482000,
      open_count: 17, expected_revenue: 218000,
      funnel: [], recent_activity: [], followups: []
    };
    if (path === "/pipeline") return { columns: {
      New:{deals:[],count:0,value:0,expected:0}, Qualified:{deals:[],count:0,value:0,expected:0},
      Proposal:{deals:[],count:0,value:0,expected:0}, Negotiation:{deals:[],count:0,value:0,expected:0},
      Won:{deals:[],count:0,value:0,expected:0}, Lost:{deals:[],count:0,value:0,expected:0}
    }};
    return [];
  })
}));

describe("Accountable", () => {
  it("renders Dashboard navigation and primary figures", async () => {
    render(<App />);
    expect(await screen.findByText("Revenue won this quarter")).toBeInTheDocument();
    expect(screen.getByText("Accountable")).toBeInTheDocument();
  });
});
