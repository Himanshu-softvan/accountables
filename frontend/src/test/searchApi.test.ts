import { describe, expect, it, vi } from "vitest";

const mockApi = vi.fn(async (...args: unknown[]) => {
  const [path] = args;
  if (typeof path !== "string" || !path)
    throw new Error("A search path is required");
  return {
    organizations: [{ id: 1, name: "Cedar Works" }],
    contacts: [],
    deals: [],
  };
});
vi.mock("../api", () => ({ api: (...args: unknown[]) => mockApi(...args) }));

import { searchRecords } from "../searchApi";

describe("search API", () => {
  it("encodes search terms and returns grouped results", async () => {
    await expect(searchRecords("Cedar & Co")).resolves.toMatchObject({
      organizations: [{ name: "Cedar Works" }],
    });
    expect(mockApi).toHaveBeenCalledWith("/search?term=Cedar%20%26%20Co");
  });
});
