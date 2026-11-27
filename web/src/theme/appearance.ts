import { densities, styles, type CompactStyle, type Density } from "./compactStyles";

const MONO = 'Consolas, "Cascadia Mono", ui-monospace, monospace';
const SANS = '"Segoe UI", system-ui, sans-serif';

/** The design family: Modern (the classic themes) or Studio (the five styles). */
export type Family = "modern" | "studio";
/** The layout inside a family: the roomy default, or the tighter compact one. */
export type Layout = "default" | "compact";
/** How much the interface moves: none, quiet fades with a small lift on hover, or more. */
export type Motion = "still" | "subtle" | "lively";
/** Box corners: the style's own, or a fixed size. Labels match the mock. */
export type Corners = "style" | 0 | 2 | 4 | 8;
/** Text: the style's own, monospace everywhere, or sans-serif everywhere. */
export type AppFont = "style" | "mono" | "sans";
/** Widget and card boxes: boxed (the current look) or flat (no box, cards keep their shadow). */
export type Chrome = "boxed" | "flat";

export interface AppearancePreferences {
  family: Family;
  layout: Layout;
  style: CompactStyle;
  density: Density;
  fontSize: 13 | 14 | 15 | 16;
  motion: Motion;
  corners: Corners;
  font: AppFont;
  widgetChrome: Chrome;
  cardChrome: Chrome;
}
export const defaultModern: AppearancePreferences = {
  family: "modern", layout: "default", style: "terminal", density: "compact", fontSize: 14,
  motion: "subtle", corners: "style", font: "style",
  widgetChrome: "boxed", cardChrome: "boxed",
};

const FAMILIES: readonly Family[] = ["modern", "studio"];
const LAYOUTS: readonly Layout[] = ["default", "compact"];
const MOTIONS: readonly Motion[] = ["still", "subtle", "lively"];
const CORNERS: readonly Corners[] = ["style", 0, 2, 4, 8];
const FONTS: readonly AppFont[] = ["style", "mono", "sans"];

/** Old saves used `mode: "classic" | "compact"`; they read as Modern and Studio. */
function familyOf(v: Partial<AppearancePreferences> & { mode?: unknown }): Family {
  if (typeof v.family === "string" && (FAMILIES as readonly string[]).includes(v.family)) return v.family as Family;
  return v.mode === "compact" ? "studio" : "modern";
}

export function normalizeAppearance(value: unknown): AppearancePreferences {
  if (!value || typeof value !== "object") return defaultModern;
  const v = value as Partial<AppearancePreferences> & { mode?: unknown };
  const family = familyOf(v);
  // People who already used Studio keep its tighter look; everyone else
  // starts on the roomy default layout.
  const layout =
    typeof v.layout === "string" && (LAYOUTS as readonly string[]).includes(v.layout)
      ? (v.layout as Layout)
      : family === "studio" ? "compact" : "default";
  return {
    family,
    layout,
    style: typeof v.style === "string" && Object.prototype.hasOwnProperty.call(styles, v.style) ? v.style : defaultModern.style,
    density: typeof v.density === "string" && Object.prototype.hasOwnProperty.call(densities, v.density) ? v.density : defaultModern.density,
    fontSize: v.fontSize && [13, 14, 15, 16].includes(v.fontSize) ? v.fontSize : defaultModern.fontSize,
    motion: typeof v.motion === "string" && (MOTIONS as readonly string[]).includes(v.motion) ? (v.motion as Motion) : defaultModern.motion,
    corners: (typeof v.corners === "string" || typeof v.corners === "number") && (CORNERS as readonly unknown[]).includes(v.corners)
      ? (v.corners as Corners)
      : defaultModern.corners,
    font: typeof v.font === "string" && (FONTS as readonly string[]).includes(v.font) ? (v.font as AppFont) : defaultModern.font,
    widgetChrome: v.widgetChrome === "flat" ? "flat" : "boxed",
    cardChrome: v.cardChrome === "flat" ? "flat" : "boxed",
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
