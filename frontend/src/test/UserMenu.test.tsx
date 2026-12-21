import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import UserMenu from "../UserMenu";

describe("UserMenu", () => {
  it("shows theme choices and signs out", () => {
    const setMode = vi.fn();
    render(
      <UserMenu email="maya.chen@example.com" mode="light" setMode={setMode} />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "User menu for maya.chen@example.com",
      }),
    );
    expect(
      screen.getByRole("menuitemradio", { name: "System" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Dark" }));
    expect(setMode).toHaveBeenCalledWith("dark");
    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
    expect(localStorage.getItem("accountable-session")).toBeNull();
  });
});
