import { theme as ant } from "antd";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultModern, effectiveFonts, effectiveRadius, normalizeAppearance } from "./appearance";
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

const warm = { ...defaultModern, family: "studio", layout: "compact", style: "warm" } as const;
function Probe() {
  const { appearance, choice, theme } = useTheme();
  return <output>{[appearance.family, choice.id, theme.id].join("/")}</output>;
}

describe("interface appearance", () => {
  it("normalizes missing and malformed account settings", () => {
    expect(normalizeAppearance(null)).toEqual(defaultModern);
    expect(normalizeAppearance({ family: true, style: "constructor", density: {}, fontSize: "100" })).toEqual(defaultModern);
    expect(normalizeAppearance({ ...warm, density: "other" })).toEqual(warm);
  });

  it("keeps boxes unless flat is picked, for widgets and cards", () => {
    expect(normalizeAppearance({})).toMatchObject({ widgetChrome: "boxed", cardChrome: "boxed" });
    expect(normalizeAppearance({ widgetChrome: "flat", cardChrome: "flat" })).toMatchObject({ widgetChrome: "flat", cardChrome: "flat" });
    expect(normalizeAppearance({ widgetChrome: "none", cardChrome: 0 })).toMatchObject({ widgetChrome: "boxed", cardChrome: "boxed" });
  });

  it("reads old Classic and Compact saves as Modern and Studio", () => {
    expect(normalizeAppearance({ mode: "compact", style: "warm" })).toEqual({ ...defaultModern, family: "studio", layout: "compact", style: "warm" });
    expect(normalizeAppearance({ mode: "classic" })).toEqual(defaultModern);
    expect(normalizeAppearance({ family: "studio" })).toEqual({ ...defaultModern, family: "studio", layout: "compact" });
    expect(normalizeAppearance({ family: "studio", layout: "weird" })).toEqual({ ...defaultModern, family: "studio", layout: "compact" });
    expect(normalizeAppearance({ family: "modern", layout: "compact" })).toEqual({ ...defaultModern, layout: "compact" });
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
          const token = ant.getDesignToken(makeAntTheme({ ...defaultModern, family: "studio", layout: "compact", style, density, fontSize }));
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
    expect(screen.getByText("studio/light/warm")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("jitterbug.appearance")!)).toEqual(warm);
    app.boot.settings = {};
    first.rerender(account(2));
    expect(screen.getByText(/^modern\/system\//)).toBeTruthy();
    expect(document.documentElement.dataset.ui).toBe("modern");
  });

  it("normalizes motion, corners and text and derives the corner size and text", () => {
    expect(normalizeAppearance({ family: "studio", layout: "default", style: "terminal", motion: "wild", corners: 3, font: "serif" })).toEqual({ ...defaultModern, family: "studio", layout: "default" });
    const custom = normalizeAppearance({ family: "studio", layout: "default", style: "quiet", density: "dense", fontSize: 13, motion: "lively", corners: 0, font: "mono" });
    expect(custom).toEqual({ family: "studio", layout: "default", style: "quiet", density: "dense", fontSize: 13, motion: "lively", corners: 0, font: "mono", widgetChrome: "boxed", cardChrome: "boxed" });
    expect(effectiveRadius({ ...defaultModern, family: "studio", style: "terminal" })).toBe(0);
    expect(effectiveRadius({ ...defaultModern, family: "studio", style: "quiet" })).toBe(4);
    expect(effectiveRadius({ ...defaultModern, family: "studio", style: "quiet", corners: 8 })).toBe(8);
    expect(effectiveFonts({ ...defaultModern, font: "mono" }).font).toContain("Consolas");
    expect(effectiveFonts({ ...defaultModern, font: "sans" }).font).toContain("Segoe UI");
    expect(effectiveFonts({ ...defaultModern, family: "studio", style: "terminal" }).font).toContain("Consolas");
    expect(effectiveFonts({ ...defaultModern, family: "studio", style: "quiet" })).toEqual({ font: '"Segoe UI", system-ui, sans-serif', numericFont: '"Segoe UI", system-ui, sans-serif' });
    expect(normalizeAppearance({})).toEqual(defaultModern);
    expect(normalizeAppearance(undefined)).toEqual(defaultModern);
  });

  it("keeps Modern at 8px corners with no movement when Still, whatever Corners says", () => {
    const classic = ant.getDesignToken(makeAntTheme({ ...defaultModern, family: "modern", corners: 0, motion: "still" }));
    expect(classic.borderRadius).toBe(8);
    expect(classic.motionDurationFast).toBe("0s");
    const subtle = ant.getDesignToken(makeAntTheme({ ...defaultModern, family: "studio", style: "quiet", corners: 4, motion: "subtle" }));
    expect(subtle.borderRadius).toBe(4);
    expect(subtle.motionDurationFast).not.toBe("0s");
  });

  it("gives Modern's compact layout tighter measures with the classic look", () => {
    const roomy = makeAntTheme({ ...defaultModern, family: "modern", layout: "default" });
    const tight = makeAntTheme({ ...defaultModern, family: "modern", layout: "compact" });
    expect(roomy.token?.controlHeight).toBe(36);
    expect(tight.token?.controlHeight).toBe(32);
    expect(roomy.token?.fontSize).toBe(13);
    expect(tight.token?.fontSize).toBe(14);
    expect((roomy.components?.Menu as { itemHeight: number }).itemHeight).toBe(38);
    expect((tight.components?.Menu as { itemHeight: number }).itemHeight).toBe(32);
    expect(tight.token?.borderRadius).toBe(8);
  });

  it("stops movement under Still, lifts on hover otherwise, and always honours reduced motion", () => {
    const css = motionCss();
    expect(css).toContain('[data-motion="still"]');
    expect(css).toContain(".jb-dots span { animation: none !important; }");
    expect(css).toContain(".jb-card.jb-clickable:hover { transform: translateY(-1px); }");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("saves motion, corners and text from the Studio controls", async () => {
    app.boot.settings = {};
    render(<ThemeProvider>{() => <><ThemeSync /><AppearanceSettings /></>}</ThemeProvider>);
    const choose = (name: string) => {
      const radio = screen.getByRole("radio", { name });
      fireEvent.click(radio.closest("label")!);
    };
    const chooseIn = (group: string, name: string) => {
      const radio = within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name });
      fireEvent.click(radio.closest("label")!);
    };
    choose("Studio");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultModern, family: "studio" }));
    chooseIn("Layout", "Compact");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultModern, family: "studio", layout: "compact" }));
    choose("Lively");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultModern, family: "studio", layout: "compact", motion: "lively" }));
    choose("Round");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultModern, family: "studio", layout: "compact", motion: "lively", corners: 4 }));
    choose("Mono");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultModern, family: "studio", layout: "compact", motion: "lively", corners: 4, font: "mono" }));
  });

  it("saves the two choices separately and remembers Studio when switching back", async () => {
    app.boot.settings = { theme: { id: "light" } };
    render(<ThemeProvider>{() => <><ThemeSync/><Probe/><AppearanceSettings/></>}</ThemeProvider>);
    const studio = screen.getByRole("radio", { name: "Studio" });
    const label = studio.closest("label")!;
    expect(label.parentElement?.closest("label")).toBeNull();
    fireEvent.click(label);
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultModern, family: "studio" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Layout" })).getByText("Compact"));
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...defaultModern, family: "studio", layout: "compact" }));
    fireEvent.click(screen.getByRole("button", { name: "Use the Warm theme" }));
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", warm));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Interface" })).getByText("Modern"));
    await waitFor(() => expect(screen.getByText("modern/light/light")).toBeTruthy());
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Interface" })).getByText("Studio"));
    await waitFor(() => expect(screen.getByText("studio/light/warm")).toBeTruthy());
    expect(app.saveSetting.mock.calls.every(([key]) => key === "appearance")).toBe(true);
  });
});
