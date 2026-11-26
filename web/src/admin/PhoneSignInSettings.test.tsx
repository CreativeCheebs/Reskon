import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("../api", () => ({ api: { post: calls.post } }));
vi.mock("../store", () => ({ useApp: () => ({ online: true }) }));
vi.mock("antd", async (original) => ({
  ...await original<typeof import("antd")>(),
  QRCode: ({ value }: { value: string }) => <div data-testid="phone-qr" data-value={value} />,
}));
import { PhoneSignInSettings } from "./PhoneSignInSettings";

const codeA = "a".repeat(64);
const codeB = "b".repeat(64);
const ticket = (code = codeA) => ({ code, username: "alex", expires_at: new Date(Date.now() + 120_000).toISOString() });
const revoked = vi.fn();
function pending<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

beforeEach(() => {
  calls.post.mockReset();
  revoked.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", revoked);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const show = () => fireEvent.click(screen.getByRole("button", { name: "Show QR code" }));

describe("Phone sign-in settings", () => {
  it("creates only on request and puts the account, origin and one-use code in the QR payload", async () => {
    calls.post.mockResolvedValue(ticket());
    render(<PhoneSignInSettings />);
    expect(calls.post).not.toHaveBeenCalled();
    expect(revoked).not.toHaveBeenCalled();
    show();
    const qr = await screen.findByTestId("phone-qr");
    expect(calls.post).toHaveBeenCalledWith("/auth/qr");
    expect(JSON.parse(qr.dataset.value!)).toEqual({ reskon: 1, kind: "phone-login", server: location.origin, code: codeA, username: "alex" });
    expect(screen.queryByText(codeA)).toBeNull();
    expect(screen.getByText(/Anyone who scans it can sign in as you/)).toBeInTheDocument();
  });

  it("hides a canceled QR immediately and revokes that exact code without a URL secret", async () => {
    calls.post.mockResolvedValue(ticket());
    render(<PhoneSignInSettings />);
    show(); await screen.findByTestId("phone-qr");
    fireEvent.click(screen.getByRole("button", { name: "Cancel code" }));
    expect(screen.queryByTestId("phone-qr")).toBeNull();
    expect(revoked).toHaveBeenCalledWith("/api/auth/qr", expect.objectContaining({ method: "DELETE", body: JSON.stringify({ code: codeA }), keepalive: true }));
    expect(screen.getByRole("status")).toHaveTextContent("Code cancelled");
  });

  it("does not display a generation that completed after Cancel", async () => {
    const next = pending<ReturnType<typeof ticket>>();
    calls.post.mockReturnValue(next.promise);
    render(<PhoneSignInSettings />);
    show();
    fireEvent.click(screen.getByRole("button", { name: "Cancel code" }));
    await act(async () => next.resolve(ticket()));
    expect(screen.queryByTestId("phone-qr")).toBeNull();
    expect(revoked).toHaveBeenCalledWith("/api/auth/qr", expect.objectContaining({ body: JSON.stringify({ code: codeA }) }));
  });

  it("revokes a displayed QR when leaving the settings section", async () => {
    calls.post.mockResolvedValue(ticket());
    const view = render(<PhoneSignInSettings />);
    show(); await screen.findByTestId("phone-qr");
    view.unmount();
    expect(revoked).toHaveBeenCalledWith("/api/auth/qr", expect.objectContaining({ body: JSON.stringify({ code: codeA }), keepalive: true }));
  });

  it("keeps the code hidden and explains when cancellation could not be confirmed", async () => {
    calls.post.mockResolvedValue(ticket());
    revoked.mockResolvedValue(new Response(null, { status: 503 }));
    render(<PhoneSignInSettings />);
    show(); await screen.findByTestId("phone-qr");
    fireEvent.click(screen.getByRole("button", { name: "Cancel code" }));
    expect(screen.queryByTestId("phone-qr")).toBeNull();
    expect(await screen.findByText(/cancellation could not be confirmed/)).toBeInTheDocument();
  });

  it("revokes a late response after leaving settings", async () => {
    const next = pending<ReturnType<typeof ticket>>();
    calls.post.mockReturnValue(next.promise);
    const view = render(<PhoneSignInSettings />);
    show(); view.unmount();
    await act(async () => next.resolve(ticket()));
    expect(revoked).toHaveBeenCalledWith("/api/auth/qr", expect.objectContaining({ body: JSON.stringify({ code: codeA }) }));
  });

  it("clears and revokes the current QR when the tab is hidden", async () => {
    calls.post.mockResolvedValue(ticket());
    render(<PhoneSignInSettings />);
    show(); await screen.findByTestId("phone-qr");
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    fireEvent(document, new Event("visibilitychange"));
    expect(screen.queryByTestId("phone-qr")).toBeNull();
    expect(revoked).toHaveBeenCalledWith("/api/auth/qr", expect.objectContaining({ body: JSON.stringify({ code: codeA }) }));
  });

  it("clears an expired QR and offers a new code without generating automatically", async () => {
    vi.useFakeTimers();
    calls.post.mockResolvedValue(ticket());
    render(<PhoneSignInSettings />);
    await act(async () => { show(); });
    expect(screen.getByTestId("phone-qr")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(121_000); });
    expect(screen.queryByTestId("phone-qr")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Code expired");
    expect(calls.post).toHaveBeenCalledTimes(1);
  });

  it("replaces a displayed code, keeping cleanup tied to its old identity", async () => {
    calls.post.mockResolvedValueOnce(ticket()).mockResolvedValueOnce(ticket(codeB));
    render(<PhoneSignInSettings />);
    show(); await screen.findByTestId("phone-qr");
    fireEvent.click(screen.getByRole("button", { name: "Show a new code" }));
    await waitFor(() => expect(JSON.parse(screen.getByTestId("phone-qr").dataset.value!).code).toBe(codeB));
    expect(revoked).toHaveBeenCalledWith("/api/auth/qr", expect.objectContaining({ body: JSON.stringify({ code: codeA }) }));
    expect(revoked).not.toHaveBeenCalledWith("/api/auth/qr", expect.objectContaining({ body: JSON.stringify({ code: codeB }) }));
  });

  it("shows an issue and allows retry if generation fails", async () => {
    calls.post.mockRejectedValueOnce(new Error("Cannot reach the server")).mockResolvedValueOnce(ticket());
    render(<PhoneSignInSettings />);
    show();
    expect(await screen.findByText("Cannot reach the server")).toBeInTheDocument();
    expect(screen.queryByTestId("phone-qr")).toBeNull();
    show();
    await screen.findByTestId("phone-qr");
    expect(screen.queryByText("Cannot reach the server")).toBeNull();
  });
});
