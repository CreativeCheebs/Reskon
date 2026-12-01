import { useState } from "react";
import { Button, DatePicker, Modal } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { api } from "../api";
import { message } from "../theme/feedback";
import type { DayItem } from "./types";

/**
 * Move a line to another day. No day is chosen to begin with. Enter in the
 * picker (once its calendar is closed) moves it. The line keeps its sessions;
 * a task already on that day is refused by the server. A task line gets a new
 * line id, so the caller reads the day again.
 */
export function RescheduleModal({ item, onDone, onClose }: { item: DayItem; onDone: () => void; onClose: () => void }) {
  const [to, setTo] = useState<Dayjs | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ready = !!to && to.format("YYYY-MM-DD") !== item.day;
  const moveTo = async (date: string) => {
    if (busy || date === item.day) return;
    setBusy(true);
    try {
      await api.patch(`/day-items/${item.id}`, { day: date });
      onDone();
      onClose();
    } catch (e) {
      message.error((e as Error).message);
      setBusy(false);
    }
  };
  const save = async () => {
    if (!to || !ready || busy) return;
    await moveTo(to.format("YYYY-MM-DD"));
  };
  const today = dayjs(item.day);
  const quick: Array<[string, string]> = [
    ["Tomorrow", today.add(1, "day").format("YYYY-MM-DD")],
    ["Day after", today.add(2, "day").format("YYYY-MM-DD")],
    ["Next week", today.add(7, "day").format("YYYY-MM-DD")],
  ];
  return (
    <Modal open centered width={360} title={`Reschedule “${item.title}”`} okText="Move" onOk={save} onCancel={onClose} okButtonProps={{ disabled: !ready, loading: busy }}>
      <label htmlFor="resched-date" style={{ display: "block", marginBottom: 6 }}>
        New day
      </label>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!calendarOpen) void save();
        }}
      >
        <DatePicker id="resched-date" autoFocus allowClear={false} value={to} placeholder="Pick a day" format="ddd D MMM YYYY" onChange={setTo} onOpenChange={setCalendarOpen} style={{ width: "100%" }} />
      </form>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        {quick.map(([label, date]) => (
          <Button key={label} size="small" disabled={busy || date === item.day} onClick={() => void moveTo(date)}>
            {label}
          </Button>
        ))}
      </div>
    </Modal>
  );
}
