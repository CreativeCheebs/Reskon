import { blend, palette } from "./palette";

// Compact surfaces use the same markup and controls as Classic.
export function compactCss(): string {
  const root = 'html[data-ui="studio"]';
  // Joined task rows (Studio's compact layout); the default layout keeps
  // separated, fully bordered cards.
  const joined = 'html[data-ui="studio"][data-layout="compact"]';
  // Modern away from its roomy look (the compact layout, or any other
  // spacing or text size) keeps the classic separated cards, but they use
  // the same sizing as Studio's rows (padding, row height, type sizes) so a
  // column fits the same number of cards. The joined-row look (shared edges,
  // transparent rows, hover wash) stays Studio-only below.
  const modernCompact = 'html[data-ui="modern"]:not([data-roomy])';
  // One descendant for both branches. A plain `${joined}, ${modernCompact}`
  // prefix would leave the first branch without the descendant (a selector
  // list splits into complete selectors), silently styling <html> instead
  // of the cards and un-sizing Studio. Every shared rule goes through here.
  const both = (tail: string) => `${joined} ${tail}, ${modernCompact} ${tail}`;
  // Type sizing: Studio uses it in both layouts (as before); Modern only
  // away from its roomy look.
  const bothType = (tail: string) => `${root} ${tail}, ${modernCompact} ${tail}`;
  const rowHover = blend(palette.hover, palette.panel, 0.75);
  return `
    ${root}, ${modernCompact} {
      --jb-secondary-size: max(11px, calc(var(--jb-font-size) - 2px));
      --jb-small-gap: max(3px, calc(var(--jb-gap) / 2));
    }
    ${root} :is(.jb-number, .jb-nav-count, .jb-snooze-num) {
      font-family: var(--jb-numeric-font);
      font-variant-numeric: tabular-nums;
    }
    ${root} .jb-content {
      padding: calc(var(--jb-spacing) * 1.5) !important;
    }
    ${root} .jb-content h1 {
      font-family: var(--jb-font);
    }
    ${root} .jb-page-title {
      font-size: calc(var(--jb-font-size) + 3px);
      line-height: 1.35;
      font-weight: 600;
    }
    ${root} .jb-page-head {
      gap: var(--jb-small-gap) var(--jb-spacing);
      margin-bottom: var(--jb-spacing);
    }
    ${root} :is(.jb-toolbar, .jb-dashboard-toolbar) {
      padding: var(--jb-small-gap) var(--jb-spacing);
      border-radius: var(--jb-radius);
    }
    ${root} .jb-toolbar-row, ${root} .jb-dashboard-toolbar {
      gap: var(--jb-small-gap) calc(var(--jb-spacing) * 1.5) !important;
    }
    ${root} .jb-toolbar-group {
      gap: var(--jb-small-gap);
    }
    ${root} .jb-toolbar-group + .jb-toolbar-group::before {
      left: calc(var(--jb-spacing) * -0.75);
    }
    ${root} .ant-segmented.ant-segmented,
    ${root} .ant-segmented :is(.ant-segmented-item, .ant-segmented-thumb),
    ${root} .ant-alert {
      border-radius: var(--jb-radius);
    }
    ${root} .ant-segmented.ant-segmented .ant-segmented-item-label {
      min-height: calc(var(--jb-control-height) - 6px);
      line-height: calc(var(--jb-control-height) - 6px);
      padding-inline: var(--jb-spacing);
    }
    ${root} .ant-form-vertical .ant-form-item-label > label {
      font-weight: 400;
    }
    ${root} .jb-settings-panel, ${root} .jb-task-panel .ant-descriptions {
      padding: var(--jb-spacing);
      border-radius: var(--jb-radius);
    }

    ${root} .jb-sider-top, ${root} .jb-sider-foot {
      padding-block: var(--jb-spacing);
      min-height: 0;
    }
    ${root} .jb-sider-name {
      font-family: var(--jb-font);
      font-size: calc(var(--jb-font-size) + 2px);
    }
    ${root} .jb-brand-mark {
      border-radius: var(--jb-radius);
    }
    ${root} .jb-sider .ant-menu-item-group-title {
      padding-block: var(--jb-spacing) var(--jb-small-gap) !important;
    }
    ${root} .jb-sider .ant-menu-item {
      margin-block: 2px;
      border-radius: var(--jb-radius);
    }
    ${root} .jb-nav-heading, ${root} .jb-sider-foot {
      font-size: var(--jb-secondary-size);
    }
    ${root} .jb-sider .jb-nav-divider {
      margin-block: var(--jb-small-gap) 0 !important;
    }

    ${root} .jb-board-column {
      border-radius: var(--jb-radius) !important;
      border-top-width: 1px !important;
    }
    ${bothType(".jb-board-column-heading")} {
      padding: var(--jb-small-gap) var(--jb-spacing) !important;
    }
    ${bothType(".jb-board-column-name")} {
      font-size: var(--jb-font-size) !important;
    }
    ${both(".jb-board-column-body")} {
      padding: 0 var(--jb-small-gap) var(--jb-small-gap) !important;
    }
    ${joined} .jb-board-rows {
      gap: 0 !important;
    }
    ${both(".jb-card")} {
      --jb-card-padding: var(--jb-small-gap);
      min-height: var(--jb-row);
      box-sizing: border-box;
      justify-content: center;
      gap: var(--jb-card-padding) !important;
      padding: var(--jb-card-padding) var(--jb-spacing) !important;
      border-radius: var(--jb-radius) !important;
    }
    ${joined} .jb-card {
      --jb-card-separator: ${palette.border};
      /* The row divider is an underline like the mock's, as thick as the
         attention edge (3px) so it reads as a division, not a hairline. */
      border-width: 0 0 3px !important;
      border-bottom-color: var(--jb-card-separator) !important;
      background: transparent;
      box-shadow: none !important;
    }
    ${both('.jb-card[data-card-density="compact"]')} {
      --jb-card-padding: max(2px, calc(var(--jb-small-gap) - 2px));
    }
    /* The dashboard Kanban widget uses one denser card in both families so
       the same column fits the same number of cards, whatever the family:
       Modern compact once had these rules to itself, and Studio cards came
       out a row taller (fewer fit). Board cards are untouched: same sizing
       source, only tighter gaps here. Studio's joined rows keep their zero
       gap from the rule above. */
    ${both(".jb-widget .jb-board-column")} {
      min-width: 150px;
    }
    ${modernCompact} .jb-widget .jb-board-rows {
      gap: 4px !important;
    }
    ${both(".jb-widget .jb-card-title")} {
      line-height: 1.3 !important;
    }
    /* Narrow widget columns: slimmer chips keep a card's chips on one line
       in both families (Terminal's flat chips wrapped sooner, which is what
       made Studio cards taller). */
    ${both(".jb-widget .jb-card")} {
      padding-inline: 8px !important;
    }
    ${both(".jb-widget .jb-card-meta")} {
      gap: 3px !important;
    }
    ${both(".jb-widget .jb-card-meta > span")} {
      padding: 1px 4px !important;
      line-height: 1.35 !important;
    }
    /* Attention is a left edge, never the divider: the divider stays the
       neutral border colour so an overdue row is marked without an awkward
       coloured underline. The chip text ("Overdue", "Stalled") still says it
       in words, so colour is never the only signal. */
    ${root} .jb-card[data-attention="stalled"] {
      box-shadow: inset 3px 0 0 ${palette.danger} !important;
    }
    ${root} .jb-card[data-attention="overdue"] {
      box-shadow: inset 3px 0 0 ${palette.warn} !important;
    }
    ${bothType(".jb-card-heading")} {
      gap: var(--jb-small-gap) !important;
    }
    ${bothType(".jb-card-title")} {
      font-size: var(--jb-font-size) !important;
      line-height: max(19px, 1.35em) !important;
    }
    ${bothType(".jb-card-meta > span")} {
      max-width: 100%;
      border-radius: var(--jb-radius) !important;
      font-size: var(--jb-secondary-size) !important;
      line-height: 1.45 !important;
      height: auto !important;
      padding-block: 2px !important;
      white-space: normal !important;
      overflow-wrap: anywhere;
    }
    ${bothType(".jb-card-details")} {
      gap: 2px var(--jb-spacing) !important;
      font-size: var(--jb-secondary-size) !important;
      line-height: 1.45 !important;
    }
    ${bothType(".jb-card-details > span")} {
      max-width: 100%;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    ${root} :is(.jb-sortable, .jb-card-wrap) {
      border-radius: var(--jb-radius);
    }
    ${joined} .jb-card.jb-clickable:hover,
    ${joined} .jb-card.jb-card-pinned,
    ${joined} .jb-card-wrap:hover .jb-card.jb-clickable {
      background: ${rowHover};
      border-bottom-color: var(--jb-card-separator) !important;
    }
    ${root} .jb-sortable:focus-visible {
      outline: 2px solid ${palette.accent};
      outline-offset: -2px;
      box-shadow: none;
    }
    ${joined} .jb-sortable:focus-visible .jb-card {
      border-bottom-color: var(--jb-card-separator) !important;
    }
    ${root} :is(.jb-card-rail, .jb-rail-btn, .jb-menu-panel),
    ${root} .jb-menu .ant-dropdown-menu {
      border-radius: var(--jb-radius);
    }

    ${root} .jb-widget {
      padding: var(--jb-spacing) !important;
      border-radius: var(--jb-radius) !important;
      font-size: var(--jb-font-size) !important;
    }
    ${root} .jb-widget-short {
      padding-block: var(--jb-small-gap) !important;
    }
    ${root} .jb-widget[data-chrome="flat"] {
      padding: 4px 2px !important;
    }
    ${root} .jb-widget-heading {
      margin-bottom: var(--jb-small-gap) !important;
      min-height: 0 !important;
    }
    ${root} .jb-widget-title {
      font-size: var(--jb-font-size) !important;
    }
    @media (max-width: 767px) {
      ${root} .jb-content {
        padding-top: 46px !important;
      }
    }
    @media (pointer: coarse) {
      ${root} .jb-sortable[role="button"],
      ${root} .jb-sortable[role="button"] > .jb-card,
      ${root} .jb-rail-btn {
        min-height: 44px;
      }
      ${root} .jb-rail-btn {
        min-width: 44px;
      }
      ${root} .jb-card:has(.jb-card-rail),
      ${root} .jb-card-wrap:has(> .jb-card-rail) .jb-card {
        min-height: 53px;
      }
    }
    @media (hover: none) {
      ${root} .jb-card:has(.jb-card-rail),
      ${root} .jb-card-wrap:has(> .jb-card-rail) .jb-card {
        padding-inline-end: max(var(--jb-spacing), 54px) !important;
      }
    }
  `;
}
