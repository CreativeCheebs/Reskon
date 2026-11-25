import { useLayoutEffect } from "react";
import { normalizeAppearance } from "./appearance";
import { useApp } from "../store";
import { useTheme } from "./ThemeProvider";
import { SYSTEM_THEME, BUILTIN_THEMES, parseTheme, type Theme } from "./themes";

// Once signed in, the theme saved on the account wins over whatever this
// browser last showed (e.g. after signing in on a new device).

/** The account's saved theme, if any. Stored as {id} for built-ins, or the
 *  full theme for uploaded ones. */
export function savedTheme(value: unknown): Theme | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as { id?: string };
  const builtin = BUILTIN_THEMES.find((b) => b.id === v.id);
  if (builtin) return builtin;
  return parseTheme(JSON.stringify(value)).theme;
}

export function ThemeSync() {
  const { boot } = useApp();
  const { appearance, setAppearance, choice, setTheme } = useTheme();
  const saved = savedTheme(boot.settings.theme) ?? SYSTEM_THEME;
  const savedAppearance = normalizeAppearance(boot.settings.appearance);
  useLayoutEffect(() => {
    // Compare the choice, not what is on screen: System shows as Dark or
    // Light, and a built-in is the same theme whatever its colours say.
    if (saved && (saved.id !== choice.id || (!saved.builtin && JSON.stringify(saved.colors) !== JSON.stringify(choice.colors)))) setTheme(saved);
    // Only when the account's setting changes, not on every local switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(boot.settings.theme)]);
  // AuthGate remounts the signed-in tree for every account. A missing setting
  // therefore restores Classic before the new account is painted.
  useLayoutEffect(() => {
    if (JSON.stringify(appearance) !== JSON.stringify(savedAppearance)) setAppearance(savedAppearance);
    // Only when the account value changes, including the first bootstrap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(savedAppearance)]);
  return null;
}
