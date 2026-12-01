import { useState } from "react";
import { Button } from "antd";
import dayjs from "dayjs";
import { api } from "../api";
import { message } from "../theme/feedback";
import { useApp } from "../store";
import { palette } from "../theme/palette";
import { formatHM } from "../format";
import type { Run } from "./usePlanner";
import type { BringCandidate } from "./types";

/**
 * Bring forward: on request only, the unfinished tasks from earlier days.
 * One action moves them all (the earlier days lose those lines) or copies
 * them all (the earlier days keep their lines). Sessions stay wherever they
 * are either way. Nothing here ever happens by itself.
 */
export function BringForward({ day, run }: { day: string; run: Run }) {
  const { online, boot } = useApp();
  const [list, setList] = useState<BringCandidate[] | null>(null);
  const [busy, setBusy] = useState(false);

  const open = async () => {
    setBusy(true);
    try {
      setList(await api.get<BringCandidate[]>(`/day/${day}/bring-forward`));
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const bring = async (move: boolean) => {
    if (!list || list.length === 0) return;
    const ids = list.map((c) => c.task_id);
    const ok = await run(() => api.post(`/day/${day}/bring-forward`, { task_ids: ids, move }));
    if (ok) setList(null);
  };

  return (
    <section aria-label="Bring forward" style={{ marginTop: 18, paddingTop: 12, borderTop: `1px solid ${palette.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h3 style={{ fontSize: 12, margin: 0, flex: 1, color: palette.subtle, textTransform: "uppercase", letterSpacing: 0.6 }}>Bring forward</h3>
        {list === null ? (
          <Button size="small" onClick={open} loading={busy} disabled={!online}>
            Unfinished from earlier days…
          </Button>
        ) : (
          <Button size="small" type="text" onClick={() => setList(null)}>
            Close
          </Button>
        )}
      </div>
      {list !== null &&
        (list.length === 0 ? (
          <div style={{ color: palette.muted, fontSize: 12, marginTop: 8 }}>Nothing unfinished from earlier days.</div>
        ) : (
          <>
            <div style={{ color: palette.muted, fontSize: 12, marginTop: 8 }}>
              {list.length} unfinished from earlier days
            </div>
            <ul aria-label="Unfinished tasks from earlier days" style={{ margin: "8px 0", padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
              {list.map((c) => (
                <li key={c.task_id} style={{ listStyle: "none" }}>
                  <span>{c.title}</span>
                  <span style={{ display: "block", color: palette.muted, fontSize: 11 }}>
                    {boot.areas.find((a) => a.id === c.area_id)?.name ?? ""} · last planned {dayjs(c.from_day).format("D MMM")}
                    {c.days > 1 ? ` (${c.days} days)` : ""} · {formatHM(c.logged_h)} / {c.estimate_h === null ? "no estimate" : formatHM(c.estimate_h)}
                  </span>
                </li>
              ))}
            </ul>
            <Button size="small" type="primary" disabled={!online} onClick={() => bring(true)}>
              Move {list.length} here
            </Button>
            <div style={{ color: palette.muted, fontSize: 11, marginTop: 6 }}>
              Move clears the earlier days. Logged hours stay in Sessions.
            </div>
          </>
        ))}
    </section>
  );
}
