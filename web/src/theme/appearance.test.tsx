import { theme as ant } from "antd";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultClassic, effectiveFonts, effectiveRadius, normalizeAppearance } from "./appearance";
import { motionCss } from "./interactionStyles";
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
          const token = ant.getDesignToken(makeAntTheme({ ...defaultClassic, mode: "compact", style, density, fontSize }));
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

  it("normalizes motion, corners and text and derives the corner size and text", () => {
    expect(normalizeAppearance({ mode: "compact", style: "terminal", motion: "wild", corners: 3, font: "serif" })).toEqual({ ...defaultClassic, mode: "compact" });
    const custom = normalizeAppearance({ mode: "compact", style: "quiet", density: "dense", fontSize: 13, motion: "lively", corners: 0, font: "mono" });
    expect(custom).toEqual({ mode: "compact", style: "quiet", density: "dense", fontSize: 13, motion: "lively", corners: 0, font: "mono" });
    expect(effectiveRadius({ ...defaultClassic, mode: "compact", style: "terminal" })).toBe(0);
    expect(effectiveRadius({ ...defaultClassic, mode: "compact", style: "quiet" })).toBe(4);
    expect(effectiveRadius({ ...defaultClassic, mode: "compact", style: "quiet", corners: 8 })).toBe(8);
    expect(effectiveFonts({ ...defaultClassic, font: "mono" }).font).toContain("Consolas");
    expect(effectiveFonts({ ...defaultClassic, font: "sans" }).font).toContain("Segoe UI");
    expect(effectiveFonts({ ...defaultClassic, mode: "compact", style: "terminal" }).font).toContain("Consolas");
    expect(effectiveFonts({ ...defaultClassic, mode: "compact", style: "quiet" })).toEqual({ font: '"Segoe UI", system-ui, sans-serif', numericFont: '"Segoe UI", system-ui, sans-serif' });
    expect(normalizeAppearance({})).toEqual(defaultClassic);
    expect(normalizeAppearance(undefined)).toEqual(defaultClassic);
  });

  it("keeps Classic at 8px corners with no movement when Still, whatever Corners says", () => {
    const classic = ant.getDesignToken(makeAntTheme({ ...defaultClassic, mode: "classic", corners: 0, motion: "still" }));
    expect(classic.borderRadius).toBe(8);
    expect(classic.motionDurationFast).toBe("0s");
    const subtle = ant.getDesignToken(makeAntTheme({ ...defaultClassic, mode: "compact", style: "quiet", corners: 4, motion: "subtle" }));
    expect(subtle.borderRadius).toBe(4);
    expect(subtle.motionDurationFast).not.toBe("0s");
  });

  it("stops movement under Still, lifts on hover otherwise, and always honours reduced motion", () => {
    const css = motionCss();
    expect(css).toContain('[data-motion="still"]');
    expect(css).toContain(".jb-dots span { animation: none !important; }");
    expect(css).toContain(".jb-card.jb-clickable:hover { transform: translateY(-1px); }");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("saves motion, corners and text from the Compact controls", async () => {
    app.boot.settings = {};
    render(<ThemeProvider>{() => <><ThemeSync /><AppearanceSettings /></>}</ThemeProvider>);
    const choose = (name: string) => {
      const radio = screen.getByRole("radio", { name });
      fireEvent.click(radio.closest("label")!);
    };
    choose("Compact beta");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultClassic, mode: "compact" }));
    choose("Lively");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultClassic, mode: "compact", motion: "lively" }));
    choose("Round");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultClassic, mode: "compact", motion: "lively", corners: 4 }));
    choose("Mono");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultClassic, mode: "compact", motion: "lively", corners: 4, font: "mono" }));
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
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Interface" })).getByText("Classic"));
    await waitFor(() => expect(screen.getByText("classic/light/light")).toBeTruthy());
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Interface" })).getByText("Compact beta"));
    await waitFor(() => expect(screen.getByText("compact/light/warm")).toBeTruthy());
    expect(app.saveSetting.mock.calls.every(([key]) => key === "appearance")).toBe(true);
  });
});
