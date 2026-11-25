import { densities, styles, type CompactStyle, type Density } from "./compactStyles";

export interface AppearancePreferences {
  mode: "classic" | "compact";
  style: CompactStyle;
  density: Density;
  fontSize: 13 | 14 | 15 | 16;
}
export const defaultClassic: AppearancePreferences = { mode: "classic", style: "terminal", density: "compact", fontSize: 14 };

export function normalizeAppearance(value: unknown): AppearancePreferences {
  if (!value || typeof value !== "object") return defaultClassic;
  const v = value as Partial<AppearancePreferences>;
  return {
    mode: v.mode === "compact" ? "compact" : "classic",
    style: typeof v.style === "string" && Object.prototype.hasOwnProperty.call(styles, v.style) ? v.style : defaultClassic.style,
    density: typeof v.density === "string" && Object.prototype.hasOwnProperty.call(densities, v.density) ? v.density : defaultClassic.density,
    fontSize: v.fontSize && [13, 14, 15, 16].includes(v.fontSize) ? v.fontSize : defaultClassic.fontSize,
  };
}
