import { densities, styles, type CompactStyle, type Density } from "./compactStyles";

const MONO = 'Consolas, "Cascadia Mono", ui-monospace, monospace';
const SANS = '"Segoe UI", system-ui, sans-serif';
/** Modern's own reading font. */
export const MODERN = "DM Sans, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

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
  /** 2 since Density and Text size apply in Modern too (2026-11-28). Older
   *  saves carry Modern values that never showed, so they are reset once. */
  v: 2;
}

type FontSize = AppearancePreferences["fontSize"];

/** Each layout's own spacing and text size. Picking a layout resets both to
 *  these; Density and Text size then fine-tune. Modern's Default layout at
 *  Comfortable and 13 is the roomy look Modern always had. */
export function layoutDefaults(family: Family, layout: Layout): { density: Density; fontSize: FontSize } {
  return family === "modern" && layout === "default" ? { density: "comfortable", fontSize: 13 } : { density: "compact", fontSize: 14 };
}

/** What every option is before the person changes it, in this family and
 *  layout (the Settings panel marks these as the default). */
export function appearanceDefaults(family: Family, layout: Layout = family === "studio" ? "compact" : "default"): AppearancePreferences {
  return { ...defaultModern, family, layout, ...layoutDefaults(family, layout) };
}

/** Modern's Default layout at its own spacing and text size: the roomy
 *  look, drawn from Ant's own sizes with no spacing tokens on the page. */
export function isRoomy(prefs: AppearancePreferences): boolean {
  return prefs.family === "modern" && prefs.layout === "default" && prefs.density === "comfortable" && prefs.fontSize === 13;
}

export const defaultModern: AppearancePreferences = {
  family: "modern", layout: "default", style: "terminal", density: "comfortable", fontSize: 13,
  motion: "subtle", corners: "style", font: "style",
  widgetChrome: "boxed", cardChrome: "boxed", v: 2,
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
  const own = layoutDefaults(family, layout);
  // Before version 2, Modern ignored Density, Text size (in its Default
  // layout), Corners and Text, so a save may hold values the person never
  // saw. They start from what Modern showed instead, so nothing changes.
  const old = family === "modern" && v.v !== 2;
  const density = typeof v.density === "string" && Object.prototype.hasOwnProperty.call(densities, v.density) ? v.density : own.density;
  const fontSize = v.fontSize && [13, 14, 15, 16].includes(v.fontSize) ? v.fontSize : own.fontSize;
  return {
    family,
    layout,
    style: typeof v.style === "string" && Object.prototype.hasOwnProperty.call(styles, v.style) ? v.style : defaultModern.style,
    density: old ? own.density : density,
    fontSize: old && layout === "default" ? own.fontSize : fontSize,
    motion: typeof v.motion === "string" && (MOTIONS as readonly string[]).includes(v.motion) ? (v.motion as Motion) : defaultModern.motion,
    corners: !old && (typeof v.corners === "string" || typeof v.corners === "number") && (CORNERS as readonly unknown[]).includes(v.corners)
      ? (v.corners as Corners)
      : defaultModern.corners,
    font: !old && typeof v.font === "string" && (FONTS as readonly string[]).includes(v.font) ? (v.font as AppFont) : defaultModern.font,
    widgetChrome: v.widgetChrome === "flat" ? "flat" : "boxed",
    cardChrome: v.cardChrome === "flat" ? "flat" : "boxed",
    v: 2,
  };
}

/** The corner size in px: the look's own (Modern 8, a Studio style its
 *  own), unless the person picked a fixed one. */
export function effectiveRadius(prefs: AppearancePreferences): number {
  if (prefs.corners !== "style") return prefs.corners;
  return prefs.family === "studio" ? styles[prefs.style].radius : 8;
}

/** The text and numbers: the style's own, unless the person picked one. */
export function effectiveFonts(prefs: AppearancePreferences): { font: string; numericFont: string } {
  if (prefs.font === "mono") return { font: MONO, numericFont: MONO };
  if (prefs.font === "sans") return { font: SANS, numericFont: SANS };
  if (prefs.family === "modern") return { font: MODERN, numericFont: MODERN };
  const s = styles[prefs.style];
  return { font: s.font, numericFont: s.numericFont };
}
