import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ConfigProvider } from "antd";
import { local } from "../offline";
import { makeAntTheme } from "./antTheme";
import { applyPalette, isDarkPalette, palette } from "./palette";
import { BUILTIN_THEMES, parseTheme, resolveTheme, SYSTEM_THEME, type Theme } from "./themes";
import { effectiveFonts, effectiveRadius, normalizeAppearance, type AppearancePreferences } from "./appearance";
import { compactThemes, densities } from "./compactStyles";
import { compactCss } from "./compactCss";
import { terminalCss } from "./terminalCss";
import { interactionCss, motionCss } from "./interactionStyles";

// Holds the active theme. Switching replaces the palette, rebuilds the Ant
// token block and the global styles, and re-renders the app. The last theme
// is remembered in this browser so the login page uses it too; once signed
// in, the theme saved on the account wins (see ThemeSync).

const LOCAL_KEY = "jitterbug.theme";

interface ThemeState {
  /** What is on screen now. When the choice is System, this is Dark or Light. */
  theme: Theme;
  appearance: AppearancePreferences;
  setAppearance: (value: AppearancePreferences) => void;
  /** What the person picked (may be System). */
  choice: Theme;
  setTheme: (t: Theme) => void;
}

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Does the computer prefer dark? Dark when it cannot be asked (the app's own look before System existed). */
function systemPrefersDark(): boolean {
  return typeof window.matchMedia !== "function" ? true : window.matchMedia(DARK_QUERY).matches;
}

const Ctx = createContext<ThemeState | null>(null);

export function useTheme(): ThemeState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useTheme outside ThemeProvider");
  return v;
}

function initialTheme(): Theme {
  const saved = local.get(LOCAL_KEY);
  if (saved) {
    const parsed = parseTheme(saved);
    if (parsed.theme) {
      const id = (JSON.parse(saved) as { id?: string }).id;
      return BUILTIN_THEMES.find((b) => b.id === id) ?? parsed.theme;
    }
  }
  return SYSTEM_THEME; // nothing chosen yet: follow the computer
}

const style = document.createElement("style");
document.head.appendChild(style);

/** Page-level styles that live outside Ant: body, scrollbars, and the
 *  hover and focus states of cards, toolbar and sidebar. */
function applyGlobalStyles(prefs: AppearancePreferences) {
  const root = document.documentElement;
  const compact = prefs.family === "studio";
  // Modern's compact layout borrows the compact measures while keeping the
  // classic look; Studio uses its chosen spacing in both layouts.
  const density = compact ? densities[prefs.density] : prefs.layout === "compact" ? densities.compact : densities.comfortable;
  const roomy = !compact && prefs.layout === "default";
  // The corner and text tokens live on the page in both families, so every
  // component reads them instead of hard-coding its own. Modern keeps 8px
  // corners and the reading font; Studio follows the chosen style and the
  // person's own corners and font choices.
  const radius = compact ? effectiveRadius(prefs) : 8;
  const fonts = compact ? effectiveFonts(prefs) : { font: "DM Sans, sans-serif", numericFont: "DM Sans, sans-serif" };
  root.dataset.ui = prefs.family;
  root.dataset.density = prefs.density;
  root.dataset.layout = prefs.layout;
  root.dataset.motion = prefs.motion;
  root.dataset.widgetChrome = prefs.widgetChrome;
  root.dataset.cardChrome = prefs.cardChrome;
  const properties = {
    "--jb-font-size": prefs.fontSize + "px", "--jb-spacing": density.padding + "px",
    "--jb-radius": radius + "px", "--jb-gap": density.gap + "px",
    "--jb-row": density.row + "px", "--jb-control-height": density.height + "px",
    "--jb-font": fonts.font, "--jb-numeric-font": fonts.numericFont,
  };
  for (const [key, value] of Object.entries(properties)) {
    if (!roomy || key === "--jb-radius" || key === "--jb-font" || key === "--jb-numeric-font") root.style.setProperty(key, value);
    else root.style.removeProperty(key);
  }
  document.body.style.fontFamily = compact ? fonts.font : "DM Sans, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  document.body.style.fontSize = roomy ? "" : prefs.fontSize + "px";
  document.body.style.background = palette.bg;
  document.body.style.color = palette.fg;
  style.textContent = `
    @font-face { font-family: "DM Sans"; src: url("/fonts/DM-Sans.ttf") format("truetype"); font-weight: 100 1000; font-style: normal; font-display: swap; }
    :root { color-scheme: ${isDarkPalette() ? "dark" : "light"}; }
    * { scrollbar-width: thin; scrollbar-color: ${palette.borderStrong} transparent; }
    ::-webkit-scrollbar { width: 10px; height: 10px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${palette.borderStrong}; border-radius: 6px; border: 2px solid ${palette.bg}; }
    ::-webkit-scrollbar-thumb:hover { background: ${palette.muted}; }
    ::-webkit-scrollbar-corner { background: transparent; }
  ` + interactionCss() + motionCss() + (compact ? compactCss() + (prefs.style === "terminal" ? terminalCss() : "") : "");
}

/** `children` is a render function, called on every theme change, so the
 *  whole tree is rebuilt and every inline style re-reads the palette
 *  (elements passed in from outside would keep their identity and skip
 *  re-rendering). */
export function ThemeProvider({ children }: { children: () => ReactNode }) {
  const [choice, setChoice] = useState<Theme>(initialTheme);
  const [dark, setDark] = useState(systemPrefersDark);
  const [appearance, updateAppearance] = useState(() => {
    try { return normalizeAppearance(JSON.parse(local.get("jitterbug.appearance") ?? "null")); }
    catch { return normalizeAppearance(null); }
  });
  const setAppearance = useCallback((value: AppearancePreferences) => {
    const prefs = normalizeAppearance(value);
    local.set("jitterbug.appearance", JSON.stringify(prefs));
    updateAppearance(prefs);
  }, []);
  const theme = appearance.family === "studio" ? compactThemes[appearance.style] : resolveTheme(choice, dark);
  // The palette is set while rendering, before any child reads it. (Doing it
  // again for the same theme is harmless.)
  const antTheme = useMemo(() => {
    applyPalette(theme.colors);
    applyGlobalStyles(appearance);
    return makeAntTheme(appearance);
  }, [appearance, theme]);

  const setTheme = useCallback((t: Theme) => {
    local.set(LOCAL_KEY, JSON.stringify(t));
    setChoice(t);
  }, []);

  // The computer's light/dark setting changed (sunset, or a shortcut): follow it live.
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(DARK_QUERY);
    const onChange = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener("change", onChange);
    setDark(mq.matches);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <Ctx.Provider value={{ theme, choice, setTheme, appearance, setAppearance }}>
      <ConfigProvider theme={antTheme}>{children()}</ConfigProvider>
    </Ctx.Provider>
  );
}
