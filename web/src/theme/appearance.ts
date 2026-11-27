import { densities, styles, type CompactStyle, type Density } from "./compactStyles";

const MONO = 'Consolas, "Cascadia Mono", ui-monospace, monospace';
const SANS = '"Segoe UI", system-ui, sans-serif';

/** How much the interface moves: none, quiet fades with a small lift on hover, or more. */
export type Motion = "still" | "subtle" | "lively";
/** Box corners: the style's own, or a fixed size. Labels match the mock. */
export type Corners = "style" | 0 | 2 | 4 | 8;
/** Text: the style's own, monospace everywhere, or sans-serif everywhere. */
export type AppFont = "style" | "mono" | "sans";

export interface AppearancePreferences {
  mode: "classic" | "compact";
  style: CompactStyle;
  density: Density;
  fontSize: 13 | 14 | 15 | 16;
  motion: Motion;
  corners: Corners;
  font: AppFont;
}
export const defaultClassic: AppearancePreferences = {
  mode: "classic", style: "terminal", density: "compact", fontSize: 14,
  motion: "subtle", corners: "style", font: "style",
};

const MOTIONS: readonly Motion[] = ["still", "subtle", "lively"];
const CORNERS: readonly Corners[] = ["style", 0, 2, 4, 8];
const FONTS: readonly AppFont[] = ["style", "mono", "sans"];

export function normalizeAppearance(value: unknown): AppearancePreferences {
  if (!value || typeof value !== "object") return defaultClassic;
  const v = value as Partial<AppearancePreferences>;
  return {
    mode: v.mode === "compact" ? "compact" : "classic",
    style: typeof v.style === "string" && Object.prototype.hasOwnProperty.call(styles, v.style) ? v.style : defaultClassic.style,
    density: typeof v.density === "string" && Object.prototype.hasOwnProperty.call(densities, v.density) ? v.density : defaultClassic.density,
    fontSize: v.fontSize && [13, 14, 15, 16].includes(v.fontSize) ? v.fontSize : defaultClassic.fontSize,
    motion: typeof v.motion === "string" && (MOTIONS as readonly string[]).includes(v.motion) ? (v.motion as Motion) : defaultClassic.motion,
    corners: (typeof v.corners === "string" || typeof v.corners === "number") && (CORNERS as readonly unknown[]).includes(v.corners)
      ? (v.corners as Corners)
      : defaultClassic.corners,
    font: typeof v.font === "string" && (FONTS as readonly string[]).includes(v.font) ? (v.font as AppFont) : defaultClassic.font,
  };
}

/** The corner size in px: the style's own, unless the person picked a fixed one. */
export function effectiveRadius(prefs: AppearancePreferences): number {
  return prefs.corners === "style" ? styles[prefs.style].radius : prefs.corners;
}

/** The text and numbers: the style's own, unless the person picked one. */
export function effectiveFonts(prefs: AppearancePreferences): { font: string; numericFont: string } {
  if (prefs.font === "mono") return { font: MONO, numericFont: MONO };
  if (prefs.font === "sans") return { font: SANS, numericFont: SANS };
  const s = styles[prefs.style];
  return { font: s.font, numericFont: s.numericFont };
}
