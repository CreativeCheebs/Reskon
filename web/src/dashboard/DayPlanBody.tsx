import { useEffect, useState } from "react";
import { Alert, Button, Spin } from "antd";
import { SettingOutlined } from "@ant-design/icons";
import { api } from "../api";
import { message } from "../theme/feedback";
import { useApp } from "../store";
import { palette } from "../theme/palette";
import { today } from "../format";
import { SessionModal } from "../sessions/SessionModal";
import { usePlanner } from "../day/usePlanner";
import { Totals } from "../day/Totals";
import { InForce } from "../day/InForce";
import { TimerStrip } from "../day/TimerStrip";
import { TimerDialogs } from "../day/TimerDialogs";
import { timingOn } from "../day/plan";
import { useTimers } from "../day/useTimers";
import { PlanList } from "../day/PlanList";
import { AddToPlanModal } from "../day/AddToPlanModal";
import { RescheduleModal } from "../day/RescheduleModal";
import { LinePlanModal, type LineTarget } from "../day/LinePlanModal";
import { PlannerSettings } from "../day/PlannerSettings";
import { TaskPanel } from "../task/TaskPanel";
import { sessionStartFor } from "../day/logSession";
import type { DayItem } from "../day/types";

// A Today widget's body: the day planner for one day, fully editable on the
// dashboard. It reads the day the way the Day screen does and writes through
// the same day-item, timer and session calls, so the card and the Day screen
// always agree. Ticking a line ticks it for that day only; a task's own
// status changes through "back to status", as on the Day screen.

type Dialog = { type: "add" } | { type: "log"; item: DayItem } | { type: "reschedule"; item: DayItem } | { type: "settings" } | { type: "line"; target: LineTarget } | { type: "task"; id: number } | null;

export function DayPlanBody({
  date,
  editing,
  onLoad,
}: {
  /** "today" (or absent): the widget always shows today. */
  date?: string;
  /** While the dashboard's layout is edited the widget is for dragging: no panels or buttons. */
  editing: boolean;
  /** Hands the reload to the widget's frame, for its Refresh button. */
  onLoad: (load: () => void) => void;
}) {
  const day = !date || date === "today" ? today() : date;
  const { boot, behaviourOf } = useApp();
  const { data, error, fetchedAt, load, run } = usePlanner(day);
  const timers = useTimers(day, run, data?.items ?? [], boot.areas);
  const [dialog, setDialog] = useState<Dialog>(null);
  useEffect(() => {
    onLoad(load);
  }, [onLoad, load]);

  // Another day starts blank; a reload of the same day keeps it on screen.
  const toggleDone = (item: DayItem) => run(() => api.patch(`/day-items/${item.id}`, { done: !item.done }));
  const moveBack = (itemId: number, taskId: number, statusId: number) =>
    run(async () => {
      await api.post(`/tasks/${taskId}/move`, { status_id: statusId, today: today() });
      try {
        await api.del(`/day-items/${itemId}`);
      } catch {
        const name = boot.statuses.find((s) => s.id === statusId)?.name ?? "the status";
        message.error(`Moved to ${name}, but it is still on the plan. Use "Remove from plan" on its line to take it off this day.`);
      }
    });
  const statusChoices = boot.statuses
    .filter((s) => behaviourOf(s.id) === "todo" || behaviourOf(s.id) === "in_progress")
    .sort((a, b) => a.position - b.position)
    .map((s) => ({ id: s.id, name: s.name }));

  const addTask = (taskId: number) => setDialog({ type: "line", target: { type: "add", taskId } });
  const log = dialog?.type === "log" ? sessionStartFor(dialog.item, day, boot.areas) : null;

  if (editing) {
    // A still picture of the plan while the widget is dragged around.
    return (
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", paddingRight: 4 }}>
        {!data ? (
          <div role="status" aria-label="Loading widget" style={{ display: "grid", placeItems: "center", height: "100%" }}>
            <Spin size="small" />
          </div>
        ) : (
          <>
            <Totals totals={data.plan_totals} day={day} />
            <ul style={{ margin: "8px 0 0", padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 4 }}>
              {data.items.map((i) => (
                <li key={i.id} style={{ color: i.done ? palette.subtle : undefined, textDecoration: i.done ? "line-through" : undefined }}>
                  {i.done ? "✓ " : "· "}{i.title}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="no-drag" style={{ flex: 1, minHeight: 0, overflowY: "auto", paddingRight: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <span style={{ color: palette.muted, fontSize: 12 }}>
          {data ? (data.items.length === 0 ? "Nothing planned" : `${data.items.length} on the plan`) : ""}
        </span>
        <span style={{ flex: 1 }} />
        <Button size="small" type="text" icon={<SettingOutlined />} onClick={() => setDialog({ type: "settings" })} disabled={!data} aria-label="Planner settings">
          Day setup
        </Button>
      </div>
      {!data && error ? (
        <Alert
          type="error"
          showIcon
          message="Today's plan could not be loaded"
          description={error}
          action={
            <Button size="small" onClick={() => load()}>
              Retry
            </Button>
          }
        />
      ) : !data ? (
        <div role="status" aria-label="Loading widget" style={{ display: "grid", placeItems: "center", padding: 32 }}>
          <Spin size="small" />
        </div>
      ) : (
        <>
          <InForce data={data} />
          <TimerStrip
            list={data.timers}
            fetchedAt={fetchedAt}
            handlers={{ onPause: timers.pause, onResume: timers.resume, onStop: timers.stop, onReview: timers.reviewStopped, onDiscard: timers.discard, busy: timers.busy }}
          />
          <PlanList
            data={data}
            run={run}
            onAdd={() => setDialog({ type: "add" })}
            onDropTask={addTask}
            rowActions={(i) => ({
              onLog: (it) => setDialog({ type: "log", item: it }),
              onReschedule: (it) => setDialog({ type: "reschedule", item: it }),
              onEdit: (it) => setDialog({ type: "line", target: { type: "edit", item: it } }),
              onToggleDone: toggleDone,
              onOpenTask: (id) => setDialog({ type: "task", id }),
              onMoveToStatus: (it, statusId) => it.task_id && moveBack(it.id, it.task_id, statusId),
              statusChoices,
              onStartTimer: timers.start,
              timing: timingOn(data.timers.timers, i, day),
            })}
          />
        </>
      )}
      {dialog?.type === "add" && (
        <AddToPlanModal
          day={day}
          plannedTaskIds={new Set(data?.items.flatMap((i) => (i.task_id ? [i.task_id] : [])))}
          onPickTask={addTask}
          onDone={() => {
            void load();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "line" && <LinePlanModal target={dialog.target} day={day} onDone={load} onClose={() => setDialog(null)} />}
      {dialog?.type === "task" && (
        <TaskPanel
          taskId={dialog.id}
          onChanged={() => undefined}
          onDeleted={() => {
            setDialog(null);
            void load();
          }}
          onClose={() => {
            setDialog(null);
            void load();
          }}
        />
      )}
      {dialog?.type === "settings" && data && <PlannerSettings day={day} totals={data.plan_totals} dayOverride={data.plan.available_min ?? null} onDone={load} onClose={() => setDialog(null)} />}
      {dialog?.type === "reschedule" && <RescheduleModal item={dialog.item} onDone={load} onClose={() => setDialog(null)} />}
      {dialog?.type === "log" && log && <SessionModal initial={log.initial} extra={log.extra} onSaved={() => load()} onClose={() => setDialog(null)} />}
      <TimerDialogs
        draft={timers.draft}
        onSaved={() => load()}
        onFinish={timers.finish}
        blocked={timers.blocked}
        onStopBlocking={timers.stopBlocking}
        onCloseBlocked={timers.closeBlocked}
        offer={timers.offer}
        onStartOffer={timers.start}
        onCloseOffer={timers.closeOffer}
      />
    </div>
  );
}
