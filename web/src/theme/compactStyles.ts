import { blend, DEFAULT_COLORS } from "./palette";
import { LIGHT_COLORS, type Theme } from "./themes";

const mono = 'Consolas, "Cascadia Mono", ui-monospace, monospace';
const sans = '"Segoe UI", system-ui, sans-serif';
export const styles = {
  terminal: {
    label: 'Terminal', description: 'Monospace · graphite with cyan',
    dark: true, font: mono, numericFont: mono, radius: 2, accent: '#91d5dc',
    cyan: '#91d5dc', amber: '#ffc378', background: '#141719', panel: '#1b1f22',
    border: '#394247', text: '#e1e7e9', muted: '#a6b4bb', warning: '#ffc386',
    hover: '#252d31', track: '#293236',
  },
  quiet: {
    label: 'Quiet', description: 'Sans serif · charcoal with soft sage',
    dark: true, font: sans, numericFont: sans, radius: 4, accent: '#b4c9b9',
    cyan: '#a3cdd0', amber: '#e7be89', background: '#1b1d1d', panel: '#222424',
    border: '#353939', text: '#e8eae8', muted: '#adb5b2', warning: '#ebbc94',
    hover: '#292e2c', track: '#333936',
  },
  precision: {
    label: 'Precision', description: 'Sans serif · square navy panels and monospace numbers',
    dark: true, font: sans, numericFont: mono, radius: 0, accent: '#a9c8ff',
    cyan: '#94dbe9', amber: '#f3c387', background: '#121b2a', panel: '#192436',
    border: '#465971', text: '#e6edf9', muted: '#aebed5', warning: '#ffc599',
    hover: '#23334b', track: '#2d3e56',
  },
  warm: {
    label: 'Warm', description: 'Sans serif · brown charcoal with amber',
    dark: true, font: sans, numericFont: sans, radius: 2, accent: '#f1c082',
    cyan: '#a4d9dc', amber: '#f1c082', background: '#201c19', panel: '#29241f',
    border: '#4c4136', text: '#f0e8df', muted: '#c7b7a7', warning: '#ffc5a1',
    hover: '#362e26', track: '#42372d',
  },
  daylight: {
    label: 'Daylight', description: 'Sans serif · light neutrals with deep teal',
    dark: false, font: sans, numericFont: sans, radius: 2, accent: '#175c63',
    cyan: '#175c63', amber: '#804600', background: '#f1f3f4', panel: '#ffffff',
    border: '#c6ced0', text: '#182629', muted: '#4f6064', warning: '#8a4226',
    hover: '#e9f0f0', track: '#dde6e7',
  },
};

export const densities = {
  comfortable: { label: 'Comfortable', height: 40, padding: 14, gap: 12, row: 48 },
  compact: { label: 'Compact', height: 32, padding: 10, gap: 10, row: 37 },
  dense: { label: 'Dense', height: 28, padding: 7, gap: 7, row: 32 },
};

export type CompactStyle = keyof typeof styles;
export type Density = keyof typeof densities;
export const styleNames = Object.keys(styles) as CompactStyle[];

function buildTheme(id: CompactStyle): Theme {
  const s = styles[id];
  return {
    id, builtin: true, name: s.label, source: s.description,
    colors: {
      ...(s.dark ? DEFAULT_COLORS : LIGHT_COLORS),
      bg: s.background, panel: s.panel, panelDim: s.background, overlay: s.panel,
      hover: s.hover, selected: blend(s.accent, s.panel, 0.2), border: s.border,
      borderStrong: blend(s.muted, s.border, 0.45), fg: s.text, muted: s.muted,
      subtle: s.muted, accent: s.accent, warn: s.warning,
    },
  };
}

export const compactThemes = Object.fromEntries(styleNames.map(id => [id, buildTheme(id)])) as Record<CompactStyle, Theme>;
