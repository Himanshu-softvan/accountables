import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SearchBox from "../SearchBox";

vi.mock("../searchApi", () => ({
  searchRecords: vi.fn(async () => ({
    organizations: [{ id: 1, name: "Cedar Works" }],
    contacts: [{ id: 2, name: "Cedar Jones" }],
    deals: [{ id: 3, name: "Cedar Renewal" }],
  })),
}));

describe("SearchBox", () => {
  it("groups matches and links each record to its detail page", async () => {
    render(<SearchBox />);
    fireEvent.change(screen.getByRole("textbox", { name: "Search records" }), {
      target: { value: "ced" },
    });
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Cedar Works" })).toHaveAttribute(
        "href",
        "#organizations/1",
      ),
    );
    expect(
      screen.getByRole("heading", { name: "Contacts" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cedar Jones" })).toHaveAttribute(
      "href",
      "#contacts/2",
    );
    expect(screen.getByRole("link", { name: "Cedar Renewal" })).toHaveAttribute(
      "href",
      "#deals/3",
    );
  });
});
