import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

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

  it("words sources and results plainly", () => {
    expect(sourceText("phone sync pixel")).toBe("Phone sync pixel");
    expect(resultText(204)).toBe("Done");
    expect(resultText(404)).toBe("Not found (404)");
    expect(resultText(500)).toBe("Failed (500)");
  });
});
