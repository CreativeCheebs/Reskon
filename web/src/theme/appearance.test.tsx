import { theme as ant } from "antd";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultClassic, normalizeAppearance } from "./appearance";
import { compactThemes, densities, styleNames } from "./compactStyles";
import { makeAntTheme } from "./antTheme";
import { AppearanceSettings } from "./AppearanceSettings";
import { ThemeProvider, useTheme } from "./ThemeProvider";
import { ThemeSync } from "./ThemeSync";
import { checkContrast, LIGHT_THEME } from "./themes";
import { applyPalette, DEFAULT_COLORS, PALETTE_KEYS } from "./palette";

const app = vi.hoisted(() => ({
  boot: { settings: {} as Record<string, unknown> }, online: true,
  saveSetting: vi.fn(async (_key: string, _value: unknown) => {}),
}));
vi.mock("../store", () => ({ useApp: () => app }));
vi.mock("./feedback", () => ({
  autosave: (save: Promise<void>) => save, message: { error: vi.fn() },
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  app.boot.settings = {};
  app.saveSetting.mockClear();
  applyPalette(DEFAULT_COLORS);
});

const warm = { ...defaultClassic, mode: "compact", style: "warm" } as const;
function Probe() {
  const { appearance, choice, theme } = useTheme();
  return <output>{[appearance.mode, choice.id, theme.id].join("/")}</output>;
}

describe("interface appearance", () => {
  it("normalizes missing and malformed account settings", () => {
    expect(normalizeAppearance(null)).toEqual(defaultClassic);
    expect(normalizeAppearance({ mode: true, style: "constructor", density: {}, fontSize: "100" })).toEqual(defaultClassic);
    expect(normalizeAppearance({ ...warm, density: "other" })).toEqual(warm);
  });

  it("provides five readable palettes and the requested Ant sizes at every density", () => {
    expect(styleNames).toEqual(["terminal", "quiet", "precision", "warm", "daylight"]);
    for (const style of styleNames) {
      const colors = compactThemes[style].colors;
      expect(checkContrast(colors)).toEqual([]);
      for (const key of PALETTE_KEYS) expect(colors[key]).toMatch(/^#[a-f0-9]{6}$/i);
      applyPalette(colors);
      for (const density of ["comfortable", "compact", "dense"] as const) {
        for (const fontSize of [13, 14, 15, 16] as const) {
          const token = ant.getDesignToken(makeAntTheme({ mode: "compact", style, density, fontSize }));
          expect(token.controlHeight).toBe(densities[density].height);
          expect(token.fontSize).toBe(fontSize);
          expect(token.fontSizeSM).toBeGreaterThanOrEqual(11);
        }
      }
    }
  });

  it("applies a saved appearance on sign-in and restores defaults for a second account", () => {
    app.boot.settings = { appearance: warm, theme: { id: LIGHT_THEME.id } };
    const account = (id: number) => <ThemeProvider>{() => <><ThemeSync key={id}/><Probe /></>}</ThemeProvider>;
    const first = render(account(1));
    expect(screen.getByText("compact/light/warm")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("jitterbug.appearance")!)).toEqual(warm);
    app.boot.settings = {};
    first.rerender(account(2));
    expect(screen.getByText(/^classic\/system\//)).toBeTruthy();
    expect(document.documentElement.dataset.ui).toBe("classic");
  });

  it("saves the two choices separately and remembers Compact when switching back", async () => {
    app.boot.settings = { theme: { id: "light" } };
    render(<ThemeProvider>{() => <><ThemeSync/><Probe/><AppearanceSettings/></>}</ThemeProvider>);
    const compact = screen.getByRole("radio", { name: "Compact beta" });
    const label = compact.closest("label")!;
    expect(label.parentElement?.closest("label")).toBeNull();
    fireEvent.click(label);
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultClassic, mode: "compact" }));
    fireEvent.click(screen.getByRole("button", { name: "Use the Warm theme" }));
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", warm));
    fireEvent.click(screen.getByText("Classic"));
    await waitFor(() => expect(screen.getByText("classic/light/light")).toBeTruthy());
    fireEvent.click(screen.getByText("Compact beta"));
    await waitFor(() => expect(screen.getByText("compact/light/warm")).toBeTruthy());
    expect(app.saveSetting.mock.calls.every(([key]) => key === "appearance")).toBe(true);
  });
});
