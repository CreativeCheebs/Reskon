import { palette } from "./palette";

// Added after the shared Compact rules, only while Terminal is selected.
// Classes keep these presentation changes off Classic and the other styles.
// Corners still read the corner token (square unless the person picked
// otherwise in Settings > Appearance > Corners).
export function terminalCss(): string {
  const root = 'html[data-ui="studio"]';
  // The joined card frame only applies in the compact layout; the default
  // layout keeps separated cards (with borderless text and square bars).
  const joined = 'html[data-ui="studio"][data-layout="compact"]';
  const r = "var(--jb-radius)";
  return `
    ${root} .jb-board-column {
      border-radius: ${r} !important;
      border-top-width: 1px !important;
    }
    ${root} .jb-board-column-heading {
      border-bottom: 1px solid ${palette.border};
      gap: var(--jb-small-gap) !important;
    }
    ${root} .jb-column-status {
      width: 5px !important;
      height: 9px !important;
      border-radius: ${r} !important;
    }
    ${root} .jb-column-count {
      min-width: 0 !important;
      height: auto !important;
      padding: 0 !important;
      border-radius: ${r} !important;
      background: transparent !important;
      color: ${palette.muted} !important;
      font-size: var(--jb-secondary-size) !important;
      font-weight: 400 !important;
      line-height: 1.45 !important;
    }
    ${root} .jb-column-limit {
      border: 0 !important;
      background: transparent !important;
      border-radius: ${r} !important;
      padding: 0 !important;
      color: ${palette.muted} !important;
      font-size: var(--jb-secondary-size) !important;
    }
    ${root} .jb-column-limit[data-tone="warn"] { color: ${palette.warn} !important; }
    ${root} .jb-column-limit[data-tone="danger"] { color: ${palette.danger} !important; }
    ${root} .jb-board-column-body { padding: 0 !important; }
    ${root} .jb-board-rows { gap: 0 !important; }
    ${joined} .jb-card {
      --jb-card-padding: var(--jb-small-gap);
      border-width: 0 0 1px !important;
      border-bottom-color: ${palette.border} !important;
      border-radius: ${r} !important;
      padding: var(--jb-card-padding) var(--jb-spacing) !important;
    }
    ${root} .jb-card[data-attention="stalled"] {
      box-shadow: inset 2px 0 0 ${palette.danger} !important;
    }
    ${root} .jb-card[data-attention="overdue"] {
      box-shadow: inset 2px 0 0 ${palette.warn} !important;
    }
    ${root} .jb-card-title { font-weight: 400 !important; }
    ${root} .jb-card-meta {
      gap: 2px var(--jb-spacing) !important;
    }
    ${root} .jb-card-meta > .jb-chip,
    ${root} .jb-card-meta > .jb-lozenge,
    ${root} :is(.jb-chip, .jb-lozenge) {
      background: transparent !important;
      color: var(--jb-plain-color) !important;
      border: 0 !important;
      border-radius: ${r} !important;
      padding: 0 !important;
      height: auto !important;
      line-height: 1.45 !important;
      font-weight: 400 !important;
    }
    ${root} .jb-time-meter {
      gap: var(--jb-small-gap) !important;
      font-size: var(--jb-secondary-size) !important;
    }
    ${root} .jb-time-track { height: 2px !important; border-radius: ${r} !important; }
    ${root} .jb-time-fill { border-radius: ${r} !important; }
    ${root} .jb-session-details { border-radius: ${r} !important; }
    ${root} .jb-task-table .ant-table {
      border: 1px solid ${palette.border};
      border-radius: ${r} !important;
    }
    ${root} .jb-task-table :is(.ant-table-thead > tr > th, .ant-table-tbody > tr > td) {
      padding-block: var(--jb-small-gap) !important;
    }
    ${root} :is(.jb-task-table .ant-tag, .jb-tag-select .ant-tag) {
      border: 0 !important;
      background: transparent !important;
      border-radius: ${r} !important;
      padding-inline: 0 !important;
      color: ${palette.fg};
    }
    ${root} .jb-task-table .ant-tag { margin-inline-end: var(--jb-spacing); }
    ${root} .jb-tag-select .ant-tag { margin-inline-end: var(--jb-small-gap); }
    ${root} .ant-select-multiple .ant-select-selection-item {
      background: transparent !important;
      border: 0 !important;
      border-radius: ${r} !important;
    }
    ${root} .jb-ranked-subtypes {
      border: 1px solid ${palette.border};
      border-radius: ${r};
      padding: var(--jb-small-gap);
    }
    ${root} .jb-ranked-subtype {
      border: 0 !important;
      border-radius: ${r} !important;
      background: transparent !important;
      margin-bottom: 0 !important;
      padding: 0 var(--jb-small-gap) !important;
    }
  `;
}
