import { useApp } from "../store";
import { formatAge, formatHours } from "../format";
import { palette } from "../theme/palette";
import { Chip } from "../theme/Chip";
import { Lozenge } from "../theme/Lozenge";
import { levelName, type CardConfig, type Task } from "../types";
import { TypeIcon } from "../task/TypeIcon";
import { TaskTitle } from "../task/RoundTag";
import { DifficultyIcon, PriorityIcon, TimeIcon, priorityColor } from "../task/LevelIcons";
import { useEpics } from "../task/useEpics";
import { paceChip, TimeBar } from "../task/TimeBar";
import { useTerms } from "../terms";
import { useTags } from "../tags/tags";

// A board card, title first. Under it: labels (epic, area ...), then the
// signals as tinted chips (priority, intensity, time in status, due), then
// quieter figures as plain text, then the time bar. Each row wraps on its
// own. The status is never shown — the column says it — and neither is the
// task key, which lives only in the task panel. A coloured edge appears only
// when the card needs attention: stalled (red) or overdue (amber).
// On the board, the quick-action rail (CardActions) floats over the card's
// upper right corner on hover; it takes no space, so the card's size never
// changes.

export function TaskCard({
  task,
  config,
  onOpen,
  rail,
  pinned,
}: {
  task: Task;
  config: CardConfig;
  onOpen?: () => void;
  /** The quick-action rail, on board cards only (not while dragged or previewed). */
  rail?: React.ReactNode;
  /** Keeps the rail showing while one of its menus is open. */
  pinned?: boolean;
}) {
  const { boot } = useApp();
  const T = useTerms();
  const { byId: epicsById } = useEpics();
  const { namesOf } = useTags();
  const epic = task.epic_id ? epicsById.get(task.epic_id) : undefined;
  const show = config.show;
  const area = boot.areas.find((a) => a.id === task.area_id);
  const priority = boot.priorities.find((p) => p.id === task.priority_id);
  const energy = boot.energy_types.find((e) => e.id === task.energy_type_id);
  const compact = config.density === "compact";
  // Symbols only: priority and level show their symbol; the name is in the tooltip.
  const iconsOnly = config.icons_only;
  const overdue = task.days_to_due !== null && task.days_to_due < 0;

  const labels: React.ReactNode[] = [];
  if (show.epic && epic)
    labels.push(
      <Lozenge key="epic" color={palette.epic}>
        {epic.title}
      </Lozenge>,
    );
  if (show.area && area) labels.push(<Lozenge key="area" color={area.color}>{area.name}</Lozenge>);
  if (show.energy_type && energy) labels.push(<Lozenge key="energy" color={energy.color}>{energy.name}</Lozenge>);
  if (show.subtypes) for (const st of task.subtypes) labels.push(<Lozenge key={"st-" + st}>{st}</Lozenge>);
  if (show.tags) for (const name of namesOf(task.tag_ids)) labels.push(<Lozenge key={"tag-" + name}>#{name}</Lozenge>);

  const chips: React.ReactNode[] = [];
  if (show.priority && priority)
    chips.push(
      <Chip
        key="prio"
        color={priorityColor(priority, boot.priorities)}
        icon={<PriorityIcon priority={priority} all={boot.priorities} size={12} tip={false} decorative />}
        tip={`Priority: ${priority.name}`}
        label={iconsOnly ? `Priority: ${priority.name}` : undefined}
      >
        {iconsOnly ? undefined : priority.name}
      </Chip>,
    );
  if (show.difficulty && task.difficulty)
    chips.push(
      <Chip
        key="diff"
        color={palette[`difficulty${task.difficulty}` as "difficulty1"]}
        icon={<DifficultyIcon level={task.difficulty} size={12} tip={false} decorative />}
        tip={`${levelName(task.difficulty)} of 5`}
        label={iconsOnly ? `Level ${task.difficulty} of 5` : undefined}
      >
        {iconsOnly ? undefined : levelName(task.difficulty)}
      </Chip>,
    );
  if (task.type === "epic" && task.epic_tasks)
    chips.push(
      <Chip key="epicprog" color={palette.epic} tip={`${T.Tasks} done in this ${T.epic}`}>
        {task.epic_done}/{task.epic_tasks} done
      </Chip>,
    );
  if (task.blocked)
    chips.push(
      <Chip key="blocked" color={palette.warn} tip={`Waiting on ${task.blocked_by.filter((b) => b.behaviour !== "done" && b.behaviour !== "cancelled").map((b) => b.title).join(", ")}`}>
        Blocked
      </Chip>,
    );
  if (task.subtask_count > 0)
    chips.push(
      <Chip key="subtasks" tip="Subtasks done">
        {task.subtask_done}/{task.subtask_count} subtasks
      </Chip>,
    );
  if (show.time_in_status)
    chips.push(
      <Chip
        key="tis"
        color={task.stalled ? palette.danger : null}
        icon={<TimeIcon size={12} />}
        tip={task.stalled ? "Stalled: in this status longer than its alert threshold" : "Time in this status"}
      >
        {task.stalled ? "Stalled " : ""}
        {formatAge(task.time_in_status_h)}
      </Chip>,
    );
  // Overdue always says so, since it is what the card's amber edge means.
  if ((show.due || overdue) && task.due_at)
    chips.push(
      <Chip key="due" color={overdue ? palette.warn : null} tip={`Due ${task.due_at}`}>
        {overdue ? "Overdue" : "Due"} {shortDate(task.due_at)}
      </Chip>,
    );

  const details: React.ReactNode[] = [];
  // The time bar already says both, so neither is repeated beside it.
  const bar = show.progress_bar && task.progress_pct !== null;
  // The pace rides in the chip row rather than as a line under the bar.
  const pace = bar && show.pace ? paceChip(task) : null;
  if (pace) chips.push(pace);
  if (show.estimate && task.estimate_h !== null && !bar) details.push(<span key="est" title="Estimate"><span className="jb-number">{formatHours(task.estimate_h)}</span> est.</span>);
  if (show.logged && task.logged_h > 0 && !bar) details.push(<span key="logged" title="Logged">⏱ <span className="jb-number">{formatHours(task.logged_h)}</span></span>);
  if (show.created_age) details.push(<span key="cage" title="Created age">created <span className="jb-number">{formatAge(task.created_age_h)}</span></span>);
  if (show.start_date && task.start_date) details.push(<span key="start" title="Start date">start <span className="jb-number">{shortDate(task.start_date)}</span></span>);
  if (show.end_date && task.end_date) details.push(<span key="end" title="End date">end <span className="jb-number">{shortDate(task.end_date)}</span></span>);
  for (const key of show.custom) {
    const field = boot.custom_fields.find((f) => f.entity === "task" && f.key === key);
    const v = task.custom[key];
    if (field && v !== undefined && v !== null && v !== "")
      details.push(
        <span key={"cf-" + key} title={field.label}>
          {field.label}: {typeof v === "boolean" ? (v ? "yes" : "no") : String(v)}
        </span>,
      );
  }

  const edge = task.stalled ? palette.danger : overdue ? palette.warn : null;
  const row = { display: "flex", flexWrap: "wrap" as const, alignItems: "center", gap: 4 };
  const classes = ["jb-card", onOpen && "jb-clickable", pinned && "jb-card-pinned"].filter(Boolean).join(" ");

  return (
    <div
      // Mouse click only: the focusable wrapper around the card (Column.tsx) opens it from the keyboard.
      role="presentation"
      onClick={onOpen}
      className={classes}
      data-card-density={config.density}
      data-attention={task.stalled ? "stalled" : overdue ? "overdue" : undefined}
      style={{
        position: "relative",
        border: `1px solid ${palette.border}`,
        boxShadow: `0 1px 2px ${palette.shadow}66${edge ? `, inset 3px 0 0 ${edge}` : ""}`,
        borderRadius: "var(--jb-radius)",
        padding: compact ? "12px 13px" : "16px",
        cursor: onOpen ? "pointer" : "grabbing",
        userSelect: "none",
        display: "flex",
        flexDirection: "column",
        gap: compact ? 9 : 12,
      }}
    >
      <div className="jb-card-heading" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <span style={{ flex: "none", display: "flex", height: 19, alignItems: "center" }}>
          <TypeIcon type={task.type} />
        </span>
        <span className="jb-card-title" style={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: "19px", fontWeight: 600, color: palette.fg, overflowWrap: "anywhere" }}>
          <TaskTitle task={task} />
        </span>
      </div>
      {labels.length > 0 && <div className="jb-card-meta" style={row}>{labels}</div>}
      {chips.length > 0 && <div className="jb-card-meta" style={row}>{chips}</div>}
      {details.length > 0 && (
        <div className="jb-card-details" style={{ ...row, gap: "4px 12px", fontSize: 12, lineHeight: "17px", color: palette.subtle, whiteSpace: "nowrap" }}>{details}</div>
      )}
      {bar && <div><TimeBar task={task} pace={false} /></div>}
      {rail}
    </div>
  );
}

/** "3 Nov" for a YYYY-MM-DD date; the year only when it isn't this one. */
function shortDate(d: string): string {
  const date = new Date(d + "T00:00:00");
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}
