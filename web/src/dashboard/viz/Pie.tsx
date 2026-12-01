import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useApp } from "../../store";
import { palette } from "../../theme/palette";
import { formatValue, formatShare, seriesColors } from "../format";
import { useChartAnim } from "./Charts";
import type { MetricResult, WidgetOptions } from "../types";

// pie: each group value's part of the whole (by energy type, by default),
// with its share and its own value beside it. Shares come from the server;
// the slices only draw them. Energy types and areas keep their colours.

export function PieViz({ res, options, narrow }: { res: MetricResult; options?: WidgetOptions; narrow?: boolean }) {
  const { boot } = useApp();
  const anim = useChartAnim();
  const slices = useMemo(() => {
    const own = res.group === "energy_type" ? boot.energy_types : res.group === "area" ? boot.areas : [];
    const withColor = res.points.map((p) => ({ ...p, color: own.find((x) => String(x.id) === p.key)?.color ?? null }));
    const colors = seriesColors(withColor, options?.series_colors);
    return withColor.map((p, i) => ({ ...p, fill: colors[i] })).filter((p) => p.value > 0);
  }, [res, options?.series_colors, boot.energy_types, boot.areas]);

  if (slices.length === 0) return <div style={{ color: palette.subtle, fontSize: 12 }}>Nothing in this range</div>;
  // The donut scales to its box; only the legend scrolls, inside itself,
  // so the widget never grows a scrollbar.
  return (
    <div style={{ height: "100%", minHeight: 0, display: "flex", flexDirection: narrow ? "column" : "row", alignItems: narrow ? "stretch" : "center", gap: "4px 14px" }}>
      <div style={{ flex: narrow ? "1 1 120px" : "1 1 140px", minHeight: 110, minWidth: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="label" innerRadius="52%" outerRadius="92%" paddingAngle={1} stroke={palette.panel} isAnimationActive={anim}>
              {slices.map((s) => (
                <Cell key={s.key} fill={s.fill} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: palette.overlay, border: `1px solid ${palette.border}`, borderRadius: "var(--jb-radius)", fontSize: 12 }}
              itemStyle={{ color: palette.muted }}
              formatter={(v: number, name: string, item) => [
                `${formatShare((item?.payload as { share?: number } | undefined)?.share)} · ${formatValue(v, res.unit, res.metric)}`,
                name,
              ]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div style={{ flex: narrow ? "none" : "1 1 150px", minHeight: 0, minWidth: 0, maxHeight: narrow ? 110 : undefined, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3, fontSize: 12 }}>
        {slices.map((s) => (
          <div key={s.key} style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: s.fill, flex: "none", alignSelf: "center" }} />
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, fontWeight: 500 }}>{s.label}</span>
            <span className="jb-number" style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{formatShare(s.share)}</span>
            <span className="jb-number" style={{ fontSize: 12, color: palette.muted, fontVariantNumeric: "tabular-nums", minWidth: 38, textAlign: "right" }}>
              {formatValue(s.value, res.unit, res.metric)}
            </span>
          </div>
        ))}
        <div style={{ display: "flex", gap: 6, borderTop: `1px solid ${palette.border}`, paddingTop: 3, marginTop: 1, color: palette.muted }}>
          <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>Total</span>
          <span className="jb-number" style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{formatValue(res.total, res.unit, res.metric)}</span>
        </div>
      </div>
    </div>
  );
}
