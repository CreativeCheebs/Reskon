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

const studioBase = { ...defaultModern, family: "studio", layout: "compact", density: "compact", fontSize: 14 } as const;
const warm = { ...studioBase, style: "warm" } as const;
function Probe() {
  const { appearance, choice, theme } = useTheme();
  return <output>{[appearance.family, choice.id, theme.id].join("/")}</output>;
}

// The panel tests render the whole Appearance page; under a full parallel run they need more than the 5s default.
describe("interface appearance", { timeout: 20000 }, () => {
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
    expect(normalizeAppearance({ mode: "compact", style: "warm" })).toEqual(warm);
    expect(normalizeAppearance({ mode: "classic" })).toEqual(defaultModern);
    expect(normalizeAppearance({ family: "studio" })).toEqual(studioBase);
    expect(normalizeAppearance({ family: "studio", layout: "weird" })).toEqual(studioBase);
    expect(normalizeAppearance({ family: "modern", layout: "compact" })).toEqual({ ...defaultModern, layout: "compact", density: "compact", fontSize: 14 });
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
    expect(normalizeAppearance({ family: "studio", layout: "default", style: "terminal", motion: "wild", corners: 3, font: "serif" })).toEqual({ ...studioBase, layout: "default" });
    const custom = normalizeAppearance({ family: "studio", layout: "default", style: "quiet", density: "dense", fontSize: 13, motion: "lively", corners: 0, font: "mono" });
    expect(custom).toEqual({ family: "studio", layout: "default", style: "quiet", density: "dense", fontSize: 13, motion: "lively", corners: 0, font: "mono", widgetChrome: "boxed", cardChrome: "boxed", v: 2 });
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

  it("gives Modern its own 8px corners unless Corners says otherwise, and no movement when Still", () => {
    const classic = ant.getDesignToken(makeAntTheme({ ...defaultModern, family: "modern", corners: "style", motion: "still" }));
    expect(classic.borderRadius).toBe(8);
    expect(classic.motionDurationFast).toBe("0s");
    expect(ant.getDesignToken(makeAntTheme({ ...defaultModern, family: "modern", corners: 0 })).borderRadius).toBe(0);
    const subtle = ant.getDesignToken(makeAntTheme({ ...defaultModern, family: "studio", style: "quiet", corners: 4, motion: "subtle" }));
    expect(subtle.borderRadius).toBe(4);
    expect(subtle.motionDurationFast).not.toBe("0s");
  });

  it("gives Modern's compact layout tighter measures with the classic look", () => {
    const roomy = makeAntTheme({ ...defaultModern, family: "modern", layout: "default" });
    const tight = makeAntTheme({ ...defaultModern, family: "modern", layout: "compact", density: "compact", fontSize: 14 });
    expect(roomy.token?.controlHeight).toBe(36);
    expect(tight.token?.controlHeight).toBe(densities.compact.height);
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

  it("resets what Modern never showed in older saves, and keeps version 2 and Studio saves", () => {
    const old = { family: "modern", layout: "default", density: "dense", fontSize: 16, corners: 0, font: "mono", motion: "lively" };
    expect(normalizeAppearance(old)).toMatchObject({ density: "comfortable", fontSize: 13, corners: "style", font: "style", motion: "lively", v: 2 });
    expect(normalizeAppearance({ ...old, v: 2 })).toMatchObject({ density: "dense", fontSize: 16, corners: 0, font: "mono" });
    const studio = { family: "studio", layout: "compact", density: "dense", fontSize: 16, corners: 0, font: "mono" };
    expect(normalizeAppearance(studio)).toMatchObject({ density: "dense", fontSize: 16, corners: 0, font: "mono" });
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
    // Studio starts on its own layout, spacing and text size, with no Reset links.
    choose("Studio");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", studioBase));
    expect(screen.queryByRole("button", { name: /^Reset .* to default$/ })).toBeNull();
    chooseIn("Layout", "Default");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...studioBase, layout: "default" }));
    chooseIn("Layout", "Compact");
    await waitFor(() => expect(app.saveSetting).toHaveBeenLastCalledWith("appearance", studioBase));
    choose("Lively");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...studioBase, motion: "lively" }));
    choose("Round");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...studioBase, motion: "lively", corners: 4 }));
    choose("Mono");
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", { ...studioBase, motion: "lively", corners: 4, font: "mono" }));
  });

  it("saves the two choices separately and remembers Studio when switching back", async () => {
    app.boot.settings = { theme: { id: "light" } };
    render(<ThemeProvider>{() => <><ThemeSync/><Probe/><AppearanceSettings/></>}</ThemeProvider>);
    const studio = screen.getByRole("radio", { name: "Studio" });
    const label = studio.closest("label")!;
    expect(label.parentElement?.closest("label")).toBeNull();
    fireEvent.click(label);
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", studioBase));
    fireEvent.click(screen.getByRole("button", { name: "Use the Warm theme" }));
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", warm));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Interface" })).getByText("Modern"));
    await waitFor(() => expect(screen.getByText("modern/light/light")).toBeTruthy());
    await waitFor(() => expect(app.saveSetting).toHaveBeenLastCalledWith("appearance", { ...warm, family: "modern", layout: "default", density: "comfortable", fontSize: 13 }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Interface" })).getByText("Studio"));
    await waitFor(() => expect(screen.getByText("studio/light/warm")).toBeTruthy());
    expect(app.saveSetting.mock.calls.every(([key]) => key === "appearance")).toBe(true);
  });

  it("shows the same rows in both families and marks the defaults", async () => {
    const labels = () => screen.getAllByRole("radiogroup").map(g => g.getAttribute("aria-label"));
    render(<ThemeProvider>{() => <><ThemeSync /><AppearanceSettings /></>}</ThemeProvider>);
    const modernRows = labels();
    expect(modernRows).toEqual(["Interface", "Layout", "Density", "Text size", "Widget style", "Cards", "Corners", "Text", "Motion"]);
    expect(screen.getAllByTitle("Default")).toHaveLength(9);
    expect(screen.getByText(/Modern is the classic look\..* Default: Modern\./)).toBeTruthy();
    expect(screen.getByText(/How tightly rows.* Default: Comfortable\./)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Reset .* to default$/ })).toBeNull();
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Interface" })).getByText("Studio"));
    await waitFor(() => expect(screen.getByText(/Each Studio style has its own colours\./)).toBeTruthy());
    expect(labels()).toEqual(modernRows);
  });

  it("Layout resets Density and Text size, and a Reset link restores one option", async () => {
    render(<ThemeProvider>{() => <><ThemeSync /><AppearanceSettings /></>}</ThemeProvider>);
    const pick = (group: string, name: string) => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByText(name));
    pick("Density", "Dense");
    await waitFor(() => expect(app.saveSetting).toHaveBeenLastCalledWith("appearance", { ...defaultModern, density: "dense" }));
    fireEvent.click(await screen.findByRole("button", { name: "Reset Density to default" }));
    await waitFor(() => expect(app.saveSetting).toHaveBeenLastCalledWith("appearance", defaultModern));
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Reset .* to default$/ })).toBeNull());
    pick("Layout", "Compact");
    await waitFor(() => expect(app.saveSetting).toHaveBeenLastCalledWith("appearance", { ...defaultModern, layout: "compact", density: "compact", fontSize: 14 }));
  });

  it("puts every option back with Reset to defaults and keeps the style", async () => {
    app.boot.settings = { appearance: { ...warm, motion: "lively", corners: 2, widgetChrome: "flat" } };
    render(<ThemeProvider>{() => <><ThemeSync /><AppearanceSettings /></>}</ThemeProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    const buttons = await screen.findAllByRole("button", { name: "Reset" });
    fireEvent.click(buttons[buttons.length - 1]);
    await waitFor(() => expect(app.saveSetting).toHaveBeenCalledWith("appearance", warm));
  });
});
