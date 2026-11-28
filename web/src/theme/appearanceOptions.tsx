import { Button, Form, Segmented, Space } from "antd";
import type { AppearancePreferences } from "./appearance";
import { densities } from "./compactStyles";
import { palette } from "./palette";

// The Appearance page's option rows. One list drives both families, so
// Modern and Studio always show the same rows in the same order.

export type OptionKey = "family" | "layout" | "density" | "fontSize" | "widgetChrome" | "cardChrome" | "corners" | "font" | "motion";
type Value = string | number;

export interface OptionRow {
  key: OptionKey;
  label: string;
  help: string;
  options: { value: Value; label: string }[];
}

export interface OptionSection {
  title: string;
  rows: OptionRow[];
}

export const OPTION_SECTIONS: OptionSection[] = [
  {
    title: "Look",
    rows: [{
      key: "family", label: "Interface", help: "Modern is the classic look. Studio is the tighter, tool-like look.",
      options: [{ value: "modern", label: "Modern" }, { value: "studio", label: "Studio" }],
    }],
  },
  {
    title: "Layout and spacing",
    rows: [
      {
        key: "layout", label: "Layout",
        help: "Default is roomy. Compact fits more on screen. Choosing one resets Density and Text size to its own.",
        options: [{ value: "default", label: "Default" }, { value: "compact", label: "Compact" }],
      },
      {
        key: "density", label: "Density", help: "How tightly rows, cards and buttons are packed.",
        options: (["comfortable", "compact", "dense"] as const).map(value => ({ value, label: densities[value].label })),
      },
      {
        key: "fontSize", label: "Text size", help: "Size of most text, in pixels.",
        options: [13, 14, 15, 16].map(value => ({ value, label: String(value) })),
      },
    ],
  },
  {
    title: "Surfaces",
    rows: [
      {
        key: "widgetChrome", label: "Widget style", help: "Boxed draws a frame around dashboard widgets. Flat removes it.",
        options: [{ value: "boxed", label: "Boxed" }, { value: "flat", label: "Flat" }],
      },
      {
        key: "cardChrome", label: "Cards", help: "Boxes frame each task card. Flat keeps only the shadow.",
        options: [{ value: "boxed", label: "Boxes" }, { value: "flat", label: "Flat" }],
      },
      {
        key: "corners", label: "Corners", help: "How rounded boxes and buttons are.",
        options: [{ value: "style", label: "Theme's own" }, { value: 0, label: "Square" }, { value: 2, label: "Soft" },
          { value: 4, label: "Round" }, { value: 8, label: "Classic" }],
      },
    ],
  },
  {
    title: "Text and motion",
    rows: [
      {
        key: "font", label: "Text", help: "Mono is typewriter-style. Sans is plain and clean.",
        options: [{ value: "style", label: "Theme's own" }, { value: "mono", label: "Mono" }, { value: "sans", label: "Sans" }],
      },
      {
        key: "motion", label: "Motion", help: "Fades and small lifts. Choose Still if movement bothers you.",
        options: [{ value: "still", label: "Still" }, { value: "subtle", label: "Subtle" }, { value: "lively", label: "Lively" }],
      },
    ],
  },
];

export const heading = { fontSize: 12, letterSpacing: 0.8, textTransform: "uppercase", color: palette.muted, margin: "0 0 12px" } as const;

/** One row: label, the choices (the default one marked), and Reset when changed. */
export function OptionFormRow({ row, value, defaultValue, disabled, onChange }: {
  row: OptionRow;
  value: AppearancePreferences[OptionKey];
  defaultValue: AppearancePreferences[OptionKey];
  disabled: boolean;
  onChange: (value: AppearancePreferences[OptionKey]) => void;
}) {
  const defaultLabel = row.options.find(o => o.value === defaultValue)?.label ?? "";
  const options = row.options.map(o => ({
    value: o.value,
    label: o.value === defaultValue
      ? <>{o.label}<span aria-hidden="true" title="Default" style={{
        display: "inline-block", width: 6, height: 6, borderRadius: "50%", marginLeft: 6, verticalAlign: "middle", background: palette.subtle,
      }} /></>
      : o.label,
  }));
  return (
    <Form.Item label={row.label} extra={<span style={{ fontSize: 12, color: palette.muted }}>{`${row.help} Default: ${defaultLabel}.`}</span>}>
      <Space wrap>
        <Segmented<Value> aria-label={row.label} disabled={disabled} options={options} value={value}
          onChange={v => onChange(v as AppearancePreferences[OptionKey])} />
        {/* Interface is a choice of look, not a tweak: no Reset there. */}
        {row.key !== "family" && value !== defaultValue && <Button type="link" size="small" disabled={disabled} aria-label={`Reset ${row.label} to default`} onClick={() => onChange(defaultValue)}>Reset</Button>}
      </Space>
    </Form.Item>
  );
}
