import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const apiMocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../api", () => ({ api: apiMocks }));

const { ChangeHistorySettings, resultText, sourceText } = await import("./ChangeHistorySettings");

const page = {
  total: 2,
  sources: ["mcp:LibreChat", "web"],
  items: [
    { id: 2, at: "2026-12-02T09:00:00Z", source: "mcp:LibreChat", method: "POST", path: "/api/sessions", status: 400, summary: "create_session: sessions" },
    { id: 1, at: "2026-12-01T09:00:00Z", source: "web", method: "DELETE", path: "/api/day-items/12", status: 200, summary: "day-items 12" },
  ],
};

describe("Settings › Change history", () => {
  beforeEach(() => {
    apiMocks.get.mockReset().mockResolvedValue(page);
  });

  it("lists changes newest first with source, what and result", async () => {
    render(<ChangeHistorySettings />);
    expect(await screen.findByText("MCP: LibreChat")).toBeInTheDocument();
    expect(screen.getByText("Refused (400)")).toBeInTheDocument();
    expect(screen.getByText("Delete: day-items 12")).toBeInTheDocument();
    expect(screen.getByText("Web (signed in)")).toBeInTheDocument();
    await waitFor(() => expect(apiMocks.get).toHaveBeenCalledWith("/change-history?offset=0&limit=50"));
  });

  it("says when nothing is recorded yet", async () => {
    apiMocks.get.mockResolvedValue({ total: 0, sources: [], items: [] });
    render(<ChangeHistorySettings />);
    expect(await screen.findByText("No changes recorded yet.")).toBeInTheDocument();
  });

  it("counts one change as one", async () => {
    apiMocks.get.mockResolvedValue({ ...page, total: 1, items: page.items.slice(0, 1) });
    render(<ChangeHistorySettings />);
    expect(await screen.findByText("1 change")).toBeInTheDocument();
  });

  it("shows a failed load with Retry, not an empty list, and loads again on Retry", async () => {
    const user = userEvent.setup();
    apiMocks.get.mockRejectedValueOnce(new Error("The server cannot be reached."));
    render(<ChangeHistorySettings />);
    expect(await screen.findByText("The server cannot be reached.")).toBeInTheDocument();
    expect(screen.getByText("Could not load this.")).toBeInTheDocument();
    expect(screen.queryByText("No changes recorded yet.")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("MCP: LibreChat")).toBeInTheDocument();
    expect(screen.queryByText("The server cannot be reached.")).toBeNull();
  });

  it("pages through the server's list", async () => {
    const user = userEvent.setup();
    apiMocks.get.mockResolvedValue({ ...page, total: 120 });
    render(<ChangeHistorySettings />);
    expect(await screen.findByText("120 changes")).toBeInTheDocument();
    await user.click(screen.getByTitle("2"));
    await waitFor(() => expect(apiMocks.get).toHaveBeenLastCalledWith("/change-history?offset=50&limit=50"));
  });

  it("keeps the list and warns it may be out of date when a later load fails", async () => {
    const user = userEvent.setup();
    apiMocks.get.mockResolvedValueOnce({ ...page, total: 120 }).mockRejectedValueOnce(new Error("Timed out"));
    render(<ChangeHistorySettings />);
    await user.click(await screen.findByTitle("2"));
    expect(await screen.findByText("Could not refresh. What you see may be out of date.")).toBeInTheDocument();
    expect(screen.getByText("MCP: LibreChat")).toBeInTheDocument();
  });

  it("words sources and results plainly", () => {
    expect(sourceText("phone sync pixel")).toBe("Phone sync pixel");
    expect(resultText(204)).toBe("Done");
    expect(resultText(404)).toBe("Not found (404)");
    expect(resultText(500)).toBe("Failed (500)");
  });
});
