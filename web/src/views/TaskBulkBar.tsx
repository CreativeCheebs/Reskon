import { useState } from "react";
import { Button, Divider, Select } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { api } from "../api";
import { useApp } from "../store";
import { message } from "../theme/feedback";
import { palette } from "../theme/palette";
import { today } from "../format";
import type { Task } from "../types";
import { deleteTaskAsking } from "../task/deleteTask";
import { BulkDeleteModal } from "./BulkDelete";
import { useTerms } from "../terms";

// Actions on the tasks ticked in a table. Moving goes through one
// all-or-nothing request (POST /api/tasks/move), which writes a transition
// for every task that changes status. Floats at the bottom of the screen so
// it stays in reach however far the table is scrolled.

export function TaskBulkBar({
  ids,
  total,
  onSelectAll,
  onMoved,
  onClear,
  tasks,
  onDeleted,
  zIndex = 20,
}: {
  ids: number[];
  /** How many rows the table shows, for "Select all". */
  total: number;
  onSelectAll: () => void;
  onMoved: (tasks: Task[]) => void;
  onClear: () => void;
  /** The ticked tasks, for the delete confirmation. */
  tasks: Task[];
  /** Called with the ids once they are deleted. */
  onDeleted: (ids: number[]) => void;
  /** Above a pop-up that this bar sits in. */
  zIndex?: number;
}) {
  const { boot, online } = useApp();
  const T = useTerms();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const n = ids.length;
  const plural = T.countTasks(n);
  const statuses = [...boot.statuses].sort((a, b) => a.position - b.position);

  const move = async (statusId: number) => {
    setBusy(true);
    try {
      const moved = await api.post<Task[]>("/tasks/move", { task_ids: ids, status_id: statusId, today: today() });
      message.success(`${plural} moved to ${statuses.find((s) => s.id === statusId)?.name}`);
      onMoved(moved);
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="toolbar"
      aria-label={`Selected ${T.tasks}`}
      style={{
        position: "fixed",
        bottom: 20,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        maxWidth: "calc(100vw - 32px)",
        boxSizing: "border-box",
        padding: "8px 12px",
        background: palette.panel,
        border: `1px solid ${palette.accent}`,
        borderRadius: "var(--jb-radius)",
        boxShadow: `0 8px 24px ${palette.shadow}`,
      }}
    >
      <span style={{ fontWeight: 600 }}>{plural} selected</span>
      {n < total && (
        <Button size="small" type="link" style={{ padding: 0 }} onClick={onSelectAll}>
          Select all {total}
        </Button>
      )}
      <Divider type="vertical" />
      <Select
        size="small"
        placeholder="Move to status…"
        style={{ width: 170 }}
        value={null}
        disabled={busy || !online}
        loading={busy}
        onChange={(v: number) => move(v)}
        options={statuses.map((s) => ({
          value: s.id,
          label: (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: s.color ?? palette.muted }} />
              {s.name}
            </span>
          ),
        }))}
      />
      <Button
        size="small"
        danger
        icon={<DeleteOutlined />}
        disabled={busy || !online}
        onClick={() => {
          // One task: the usual yes or no. Several: type the word.
          if (tasks.length === 1) deleteTaskAsking(tasks[0], (id) => onDeleted([id]), (e) => message.error(e.message), T);
          else setDeleting(true);
        }}
      >
        Delete
      </Button>
      <Button size="small" type="text" onClick={onClear}>
        Clear
      </Button>
      {deleting && <BulkDeleteModal tasks={tasks} onClose={() => setDeleting(false)} onDeleted={onDeleted} />}
    </div>
  );
}
