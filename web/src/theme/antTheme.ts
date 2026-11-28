import { theme, type ThemeConfig } from "antd";
import { defaultModern, effectiveFonts, effectiveRadius, isRoomy, type AppearancePreferences } from "./appearance";
import { densities } from "./compactStyles";
import { blend, isDarkPalette, palette } from "./palette";

// One token block for the whole app: dark surface levels from the active
// theme, compact controls, rounded corners and no button shadows. Built from
// the palette each time the theme changes. Motion is about a third of
// Ant's default (0.1/0.2/0.3s), so panels and menus open without a wait.
export function makeAntTheme(prefs: AppearancePreferences = defaultModern): ThemeConfig {
  const compact = prefs.family === "studio";
  // Modern away from its roomy look keeps the classic look with the chosen
  // spacing and text size.
  const tight = !compact && !isRoomy(prefs);
  const height = compact || tight ? densities[prefs.density].height : 36;
  // Modern's own corners are 8 (6 small, 10 large); a fixed choice is used everywhere.
  const ownCorners = !compact && prefs.corners === "style";
  const motion = prefs.motion;
  const radius = effectiveRadius(prefs);
  const fonts = effectiveFonts(prefs);
  const baseAlgorithm = isDarkPalette() ? theme.darkAlgorithm : theme.defaultAlgorithm;
  // Ant uses the previous algorithm's small text as its new base size,
  // and subtracts four pixels from the regular control height.
  const compactAlgorithm: typeof theme.compactAlgorithm = (seed, previous) =>
    theme.compactAlgorithm(seed, { ...(previous ?? baseAlgorithm(seed)), fontSizeSM: prefs.fontSize, controlHeight: height + 4 });
  return {
    algorithm: [baseAlgorithm, compact || tight ? compactAlgorithm : theme.compactAlgorithm],
    token: {
      colorBgBase: palette.bg,
      colorBgLayout: palette.bg,
      colorBgContainer: palette.panel,
      colorBgElevated: palette.overlay,
      colorBgSpotlight: palette.overlay,
      colorBorder: palette.borderStrong,
      colorBorderSecondary: palette.border,
      colorSplit: palette.border,
      colorText: palette.fg,
      colorTextSecondary: palette.muted,
      colorTextTertiary: palette.subtle,
      colorTextPlaceholder: palette.subtle,
      colorTextDescription: palette.muted,
      colorPrimary: palette.accent,
      colorInfo: palette.accent,
      colorSuccess: palette.success,
      colorWarning: palette.warn,
      colorError: palette.danger,
      colorLink: palette.accent,
      controlItemBgHover: palette.hover,
      controlItemBgActive: palette.selected,
      controlItemBgActiveHover: palette.selected,
      borderRadius: radius,
      borderRadiusSM: ownCorners ? 6 : radius,
      borderRadiusLG: ownCorners ? 10 : radius,
      controlHeight: height,
      controlHeightSM: compact ? Math.max(24, height - 4) : tight ? Math.max(24, height - 4) : 32,
      controlHeightLG: compact ? height + 4 : tight ? height + 4 : 40,
      fontSize: compact || tight ? prefs.fontSize : 13,
      ...((compact || tight) && { fontSizeSM: Math.max(11, prefs.fontSize - 2) }),
      fontFamily: fonts.font,
      // Still means no movement at all, including pop-ups and menus.
      motionDurationFast: motion === "still" ? "0s" : "0.05s",
      motionDurationMid: motion === "still" ? "0s" : "0.08s",
      motionDurationSlow: motion === "still" ? "0s" : "0.12s",
      boxShadow: "none",
      boxShadowSecondary: `0 8px 12px ${palette.shadow}40, 0 0 1px ${palette.shadow}80`,
    },
    components: {
      Button: { primaryShadow: "none", defaultShadow: "none", dangerShadow: "none", primaryColor: palette.bg },
      Table: {
        cellPaddingBlockSM: 5,
        cellPaddingInlineSM: 8,
        headerBg: palette.panel,
        headerColor: palette.muted,
        rowHoverBg: palette.hover,
        borderColor: palette.border,
      },
      // The sidebar sits one step up from the page so it reads as its own
      // surface. Hover is a neutral wash; selected is an accent tint, so a
      // hovered row never looks like a second selection.
      Layout: { siderBg: palette.panel, headerBg: palette.bg, bodyBg: palette.bg, triggerBg: palette.panel },
      Menu: {
        darkItemBg: palette.panel,
        darkSubMenuItemBg: palette.panel,
        darkItemColor: palette.muted,
        darkItemHoverColor: palette.fg,
        darkItemHoverBg: blend(palette.fg, palette.panel, 0.06),
        darkItemSelectedBg: blend(palette.accent, palette.panel, 0.18),
        darkItemSelectedColor: palette.fg,
        darkGroupTitleColor: palette.subtle,
        darkItemDisabledColor: palette.subtle,
        itemHeight: compact || tight ? height : 38,
        itemMarginInline: 12,
        itemMarginBlock: 2,
        itemBorderRadius: ownCorners ? 7 : radius,
        iconSize: 16,
        collapsedIconSize: 16,
        iconMarginInlineEnd: 10,
      },
      Drawer: { colorBgElevated: palette.overlay },
      Modal: { contentBg: palette.overlay, headerBg: palette.overlay, footerBg: palette.overlay },
      // The chosen option: a clear accent tint with full-strength text.
      Segmented: {
        itemSelectedBg: blend(palette.accent, palette.bg, 0.32),
        itemSelectedColor: palette.fg,
        itemColor: palette.muted,
        itemHoverColor: palette.fg,
        trackBg: palette.panelDim,
      },
      Tabs: { itemColor: palette.muted },
      Tag: { defaultBg: palette.hover, defaultColor: palette.fg },
      Select: { optionSelectedBg: palette.selected },
      // A dark tooltip with light text in both looks: on a light palette the main text colour
      // is the background and the page colour the text; on a dark one the overlay colour and
      // the main text colour. Set here, not globally, because colorTextLightSolid is also the
      // text on primary buttons.
      Tooltip: isDarkPalette()
        ? { colorBgSpotlight: palette.overlay, colorTextLightSolid: palette.fg }
        : { colorBgSpotlight: palette.fg, colorTextLightSolid: palette.bg },
    },
  };
}
