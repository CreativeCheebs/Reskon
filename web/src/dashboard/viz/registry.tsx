import type { ReactNode } from "react";
import type { MetricResult, Viz, WidgetOptions } from "../types";
import { Chart } from "./Charts";
import { ListViz, NumberViz, TableViz } from "./Simple";
import { BandsViz } from "./Bands";
import { SmallMultiplesViz } from "./SmallMultiples";
import { PieViz } from "./Pie";
import { ComboViz } from "./Combo";
import { AppTableViz, ChecklistViz } from "./Checklist";

// Every way a widget can be drawn, in one list. A new chart type is one
// entry here (and its name in the server's WidgetVizzes, or for app data
// only in AppDataVizzes); nothing else in the dashboard needs to change.

export interface DrawProps {
  res: MetricResult;
  options: WidgetOptions;
  /** The widget is narrower than this chart's minimum width. */
  narrow: boolean;
}

export interface VizEntry {
  draw: (p: DrawProps) => ReactNode;
  /** Its content can be taller than the widget, so the widget scrolls. */
  scrolls?: boolean;
  /** It draws something useful with no points (so no "no data" message). */
  drawsEmpty?: boolean;
  /** Too narrow, it draws itself smaller instead of becoming a single number. */
  keepsWhenNarrow?: boolean;
}

const chart = (viz: Viz): VizEntry => ({ draw: ({ res, options }) => <Chart res={res} viz={viz} options={options} /> });

export const VIZZES: Record<Viz, VizEntry> = {
  bar: chart("bar"),
  line: chart("line"),
  cumulative: chart("cumulative"),
  split_bar: chart("split_bar"),
  share_bar: chart("share_bar"),
  // Two measures of one metric (points and hours), each on its own axis.
  combo: { draw: ({ res, options, narrow }) => <ComboViz res={res} options={options} narrow={narrow} />, drawsEmpty: false, keepsWhenNarrow: true },
  number: { draw: ({ res }) => <NumberViz res={res} />, drawsEmpty: true },
  list: { draw: ({ res }) => <ListViz res={res} />, scrolls: true },
  // An app's table brings its own columns; a metric's is drawn from points.
  table: { draw: ({ res, options }) => (res.table ? <AppTableViz res={res} options={options} /> : <TableViz res={res} />), scrolls: true },
  bands: { draw: ({ res }) => <BandsViz res={res} />, drawsEmpty: true },
  pie: { draw: ({ res, options, narrow }) => <PieViz res={res} options={options} narrow={narrow} />, keepsWhenNarrow: true },
  // Small multiples fall back per type, never to one summed number.
  small_multiples: { draw: ({ res, narrow, options }) => <SmallMultiplesViz res={res} narrow={narrow} options={options} />, scrolls: true, keepsWhenNarrow: true },
  // An app's checklist (app data widgets only): read-only ticks.
  checklist: { draw: ({ res }) => <ChecklistViz res={res} />, scrolls: true, keepsWhenNarrow: true },
};
