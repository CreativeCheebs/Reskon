import { useState, type ReactNode } from "react";
import { Form, Input, Modal } from "antd";
import { message } from "../theme/feedback";
import { api } from "../api";
import { useApp } from "../store";
import { palette } from "../theme/palette";
import type { Widget } from "./types";

// Adds or edits a "Today" widget: the day planner for today, fully editable
// on the dashboard. It saves only the date "today", so the card always shows
// the current day, and reads and writes through the same calls as the Day
// screen.

export function DayPlanEditor({
  dashboardId,
  editing,
  onClose,
  onSaved,
  switcher,
  animate = true,
}: {
  dashboardId: number;
  editing?: Widget;
  onClose: () => void;
  onSaved: (w: Widget) => void;
  /** Chooses between a chart, a board, a journal, buffs and a day plan, for a new widget. */
  switcher?: ReactNode;
  /** False after switching kinds, so the window does not zoom in again. */
  animate?: boolean;
}) {
  const { online } = useApp();
  const [title, setTitle] = useState(editing?.title ?? "Today");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const body = { title: title.trim() || "Today", query: { date: "today" } };
      const w = editing
        ? await api.patch<Widget>(`/widgets/${editing.id}`, body)
        : await api.post<Widget>("/widgets", { ...body, source: "day", viz: "day_plan", dashboard_id: dashboardId, x: 0, w: 8, h: 9 });
      onSaved(w);
      onClose();
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const noAnimation = animate ? {} : { transitionName: "", maskTransitionName: "" };
  return (
    <Modal
      open
      width={520}
      title={editing ? "Edit widget" : "Add widget"}
      okText="Save"
      onOk={save}
      onCancel={onClose}
      okButtonProps={{ loading: busy, disabled: !online }}
      {...noAnimation}
    >
      {switcher}
      <Form layout="vertical" size="small" style={{ maxWidth: 480 }}>
        {/* htmlFor and id: Form.Item without a name does not join a label to its control. */}
        <Form.Item label="Title" htmlFor="day-title" style={{ marginBottom: 10 }}>
          <Input id="day-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Today" />
        </Form.Item>
        <div style={{ color: palette.subtle, fontSize: 12 }}>
          Always shows today's plan: its lines, timers, totals and note. Everything edits here, exactly as on the Day screen; the card and the Day screen
          show the same day.
        </div>
      </Form>
    </Modal>
  );
}
