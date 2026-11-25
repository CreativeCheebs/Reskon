import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "antd";

const apiMocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), del: vi.fn() }));
vi.mock("../api", () => ({ api: apiMocks }));
vi.mock("../theme/feedback", () => ({ message: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../offline", () => ({ WriteButton: (props: React.ComponentProps<typeof Button>) => <Button {...props} /> }));

const { McpSettings } = await import("./McpSettings");

const existing = { id: 7, name: "Laptop", prefix: "reskon_mcp_abcd", created_at: "2026-11-20T12:00:00Z", last_used_at: null };

describe("Settings › MCP server", () => {
  beforeEach(() => {
    apiMocks.get.mockReset().mockResolvedValue([existing]);
    apiMocks.post.mockReset();
    apiMocks.del.mockReset().mockResolvedValue({ ok: true });
  });

  it("shows the MCP endpoint, bearer setup, and token metadata without a full saved secret", async () => {
    render(<McpSettings />);
    expect(await screen.findByRole("textbox", { name: "MCP server address" })).toHaveValue(`${window.location.origin}/mcp`);
    expect(screen.getByText(/authorization header to/)).toHaveTextContent("Bearer");
    expect(await screen.findByText("Laptop")).toBeInTheDocument();
    expect(screen.getByText(/Not used yet/)).toBeInTheDocument();
    expect(screen.queryByDisplayValue(/reskon_mcp_abcd/)).toBeNull();
  });

  it("shows the created secret once and revokes a named token", async () => {
    const user = userEvent.setup();
    apiMocks.post.mockResolvedValue({ ...existing, id: 8, name: "Desktop assistant", token: "reskon_mcp_secret_once" });
    render(<McpSettings />);

    await user.type(await screen.findByPlaceholderText("For example, Desktop assistant"), "Desktop assistant");
    await user.click(screen.getByRole("button", { name: "Create token" }));

    expect(await screen.findByRole("textbox", { name: "New access token" })).toHaveValue("reskon_mcp_secret_once");
    expect(apiMocks.post).toHaveBeenCalledWith("/mcp/tokens", { name: "Desktop assistant" });
    expect(screen.getByText("Laptop")).toBeInTheDocument();
    expect(screen.getByText("Desktop assistant")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "I copied it" }));
    expect(screen.queryByRole("textbox", { name: "New access token" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Revoke Desktop assistant" }));
    await user.click(await screen.findByRole("button", { name: "Revoke" }));
    await waitFor(() => expect(apiMocks.del).toHaveBeenCalledWith("/mcp/tokens/8"));
    expect(screen.queryByRole("textbox", { name: "New access token" })).toBeNull();
    expect(screen.queryByText("Desktop assistant")).toBeNull();
  });
});
