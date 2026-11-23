import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const get = vi.fn();
const post = vi.fn();
const put = vi.fn();
const reload = vi.fn();
const success = vi.fn();
const error = vi.fn();
vi.mock("../api", () => ({ api: { get: (...a: unknown[]) => get(...a), post: (...a: unknown[]) => post(...a), put: (...a: unknown[]) => put(...a) } }));
vi.mock("../store", () => ({ useApp: () => ({ online: true, reloadBootstrap: reload }) }));
vi.mock("../theme/feedback", () => ({ message: { success: (...a: unknown[]) => success(...a), error: (...a: unknown[]) => error(...a) } }));
import { CaptureSettings } from "./CaptureSettings";

const effective = {
  provider: "fireworks", endpoint: "https://api.fireworks.ai/inference/v1", endpoint_source: "environment",
  model: "oss", model_source: "environment", reasoning_effort: "low", reasoning_effort_source: "environment",
  api_key_set: true, api_key_source: "environment",
};
const models = [
  { id: "oss", name: "GPT OSS", reasoning_efforts: ["low", "medium", "high"] },
  { id: "plain", name: "Plain model", reasoning_efforts: [] },
];
async function choose(label: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  const choices = await screen.findAllByText(option);
  fireEvent.click(choices[choices.length - 1]);
}
async function mount() {
  render(<CaptureSettings />);
  await waitFor(() => expect(post).toHaveBeenCalledWith("/capture/models", { provider: "fireworks" }));
  await screen.findByText("GPT OSS");
}

describe("Capture model settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    get.mockResolvedValue(effective);
    post.mockImplementation((path: string) => Promise.resolve(path === "/capture/models" ? { models } : { fallback: false, title: "STM32 demo" }));
    put.mockResolvedValue({});
    reload.mockResolvedValue(undefined);
  });

  it("loads the provider catalogue and the current model and reasoning", async () => {
    await mount();
    expect(screen.getByText("Fireworks AI")).toBeInTheDocument();
    expect(screen.getByText("Low")).toBeInTheDocument();
    expect(screen.getByText(/A key is set on the server/)).toBeInTheDocument();
    await choose("Reasoning", "High");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(put).toHaveBeenCalledWith("/settings/llm_reasoning_effort", "high"));
  });

  it("resets unsupported reasoning when another model is picked and tests after saving", async () => {
    await mount();
    await choose("Model", "Plain model");
    expect(screen.getByText(/No configurable reasoning is known/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save and test" }));
    expect(await screen.findByText("Model answered")).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith("/settings/llm_model", "plain");
    expect(put).toHaveBeenCalledWith("/settings/llm_reasoning_effort", "default");
    const captureIndex = post.mock.calls.findIndex(([path]) => path === "/capture");
    expect(put.mock.invocationCallOrder[put.mock.invocationCallOrder.length - 1]).toBeLessThan(post.mock.invocationCallOrder[captureIndex]);
  });

  it("keeps a saved model absent from the list and explains that it needs testing", async () => {
    get.mockResolvedValue({ ...effective, model: "old-model" });
    render(<CaptureSettings />);
    expect(await screen.findByText(/The saved model is not in the current list/)).toBeInTheDocument();
    expect(screen.getByText("old-model")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(put).toHaveBeenCalledWith("/settings/llm_model", "old-model"));
    expect(put).toHaveBeenCalledWith("/settings/llm_reasoning_effort", "low");
  });

  it("uses a newly entered key to refresh without saving it", async () => {
    await mount();
    await userEvent.type(screen.getByLabelText("API key"), "new-key");
    fireEvent.click(screen.getByRole("button", { name: "Refresh models" }));
    await waitFor(() => expect(post).toHaveBeenCalledWith("/capture/models", { provider: "fireworks", api_key: "new-key" }));
    expect(put).not.toHaveBeenCalled();
  });

  it("shows catalogue errors and does not test after a failed save", async () => {
    post.mockRejectedValue(new Error("Provider refused this key"));
    render(<CaptureSettings />);
    expect(await screen.findByText("Could not load models")).toBeInTheDocument();
    expect(screen.getByText(/Check the API key and press Refresh models/)).toBeInTheDocument();
    put.mockRejectedValue(new Error("Save failed"));
    fireEvent.click(screen.getByRole("button", { name: "Save and test" }));
    await waitFor(() => expect(error).toHaveBeenCalledWith("Save failed"));
    expect(post.mock.calls.some(([path]) => path === "/capture")).toBe(false);
  });

  it("keeps the current reasoning when the catalogue cannot be loaded", async () => {
    post.mockRejectedValue(new Error("Provider unavailable"));
    render(<CaptureSettings />);
    await screen.findByText("Could not load models");
    expect(screen.getByText("Low (current; support unverified)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(put).toHaveBeenCalledWith("/settings/llm_reasoning_effort", "low"));
  });

  it("preserves reasoning when saved while the catalogue is still loading", async () => {
    post.mockImplementation(() => new Promise(() => {}));
    render(<CaptureSettings />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(put).toHaveBeenCalledWith("/settings/llm_reasoning_effort", "low"));
  });

  it("keeps custom model servers editable", async () => {
    get.mockResolvedValue({ ...effective, provider: "custom", endpoint: "http://ollama:11434/v1", model: "local-model" });
    render(<CaptureSettings />);
    expect(await screen.findByDisplayValue("http://ollama:11434/v1")).toBeInTheDocument();
    expect(screen.getByDisplayValue("local-model")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(put).toHaveBeenCalledWith("/settings/llm_provider", "custom"));
  });

  it("preserves a custom server's current reasoning until its model is changed", async () => {
    get.mockResolvedValue({ ...effective, provider: "custom", endpoint: "http://ollama:11434/v1", model: "local-model", reasoning_effort: "xhigh" });
    render(<CaptureSettings />);
    await screen.findByDisplayValue("local-model");
    expect(screen.getByText("Xhigh (current; support unverified)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(put).toHaveBeenCalledWith("/settings/llm_reasoning_effort", "xhigh"));
    await waitFor(() => expect(screen.getByDisplayValue("local-model")).toBeEnabled());
    fireEvent.change(screen.getByDisplayValue("local-model"), { target: { value: "another-local-model" } });
    expect(screen.getByText("Model default")).toBeInTheDocument();
  });
});
