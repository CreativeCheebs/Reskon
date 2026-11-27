import { useId, useRef, useState } from "react";
import { Button, Empty } from "antd";
import dayjs from "dayjs";
import { api } from "../api";
import { message } from "../theme/feedback";
import { palette } from "../theme/palette";
import { formatHM } from "../format";
import { SessionModal } from "../sessions/SessionModal";
import { CopyMarkdownButton } from "../journal/CopyMarkdown";
import type { Session } from "../types";
import type { Journal, JournalDay, JournalSession } from "../journal/types";

// A journal widget's body: each day with sessions, newest first, with what
// was done and its note (a day's notes read as a journal). Read-only. Hours
// and points are the server's; here they are only written out. Notes are
// shown as plain text, line breaks kept, never as Markdown or HTML. A
// session opens in the session pop-up, with the day kept around it. The task
// key is never shown.

export function JournalBody({ journal, title, editing, refetch }: { journal: Journal; title: string; editing: boolean; refetch: () => void }) {
  const [open, setOpen] = useState<Session | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  // The year is written on each day when any day is not in this year, so a
  // list that runs over New Year (or is old) never leaves its year to guess.
  const thisYear = dayjs().year();
  const withYear = journal.days.some((d) => dayjs(d.day).year() !== thisYear);
  const changed = useRef(false);
  // The list can be taller than the widget, so it takes the keyboard's focus
  // and the arrow keys can scroll it (as an app's list does).
  const focusable = { tabIndex: 0, role: "region", "aria-label": title };
  const openSession = async (id: number) => {
    setBusyId(id);
    try {
      setOpen(await api.get<Session>(`/sessions/${id}`));
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };
  return (
    <>
      {journal.days.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No sessions in these days." style={{ margin: "auto", padding: "24px 12px" }} />
      ) : (
        // no-drag: in edit mode the list's own scrollbar must work, not start a drag of the widget.
        <div className="no-drag" {...focusable} style={{ flex: 1, minHeight: 0, overflowY: "auto", paddingRight: 4 }}>
          {journal.days.map((d) => (
            <Day key={d.day} day={d} withYear={withYear} editing={editing} busyId={busyId} onOpen={openSession} />
          ))}
          {journal.more && (
            <div style={{ color: palette.muted, fontSize: 12, padding: "4px 0 8px" }}>
              Older days are not shown here (the newest {journal.days.length} days with sessions are). Move the dashboard's dates to earlier ones to see them.
            </div>
          )}
        </div>
      )}
      {open !== null && (
        <SessionModal
          editing={open}
          onClose={() => {
            setOpen(null);
            if (changed.current) {
              changed.current = false;
              refetch();
            }
          }}
          onSaved={() => (changed.current = true)}
        />
      )}
    </>
  );
}

function Day({ day, withYear, editing, busyId, onOpen }: { day: JournalDay; withYear: boolean; editing: boolean; busyId: number | null; onOpen: (id: number) => void }) {
  const points = Number(day.points.toFixed(2));
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h3 id={headingId} style={{ margin: 0, fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {dayjs(day.day).format(withYear ? "dddd D MMMM YYYY" : "dddd D MMMM")}{" "}
          <span style={{ color: palette.muted, fontWeight: 400, fontVariantNumeric: "tabular-nums" }}>
            · {formatHM(day.hours)}, {points} {points === 1 ? "point" : "points"}
          </span>
        </h3>
        <span className="no-drag" style={{ marginLeft: "auto", flex: "none" }}>
          <CopyMarkdownButton day={day.day} markdown={day.markdown} iconOnly />
        </span>
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {day.sessions.map((s) => (
          <SessionRow key={s.id} s={s} editing={editing} busy={busyId === s.id} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}

function SessionRow({ s, editing, busy, onOpen }: { s: JournalSession; editing: boolean; busy: boolean; onOpen: (id: number) => void }) {
  return (
    <li style={{ borderTop: `1px solid ${palette.border}`, minHeight: 28, padding: "3px 0", boxSizing: "border-box" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        {s.start && s.end ? (
          <span style={{ color: palette.subtle, fontSize: 11, fontVariantNumeric: "tabular-nums", flex: "none", width: 92 }}>
            {s.start}–{s.end}
          </span>
        ) : (
          <span style={{ flex: "none", width: 92 }} />
        )}
        <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontSize: 12.5 }}>
          {!editing ? (
            <Button type="link" size="small" loading={busy} style={{ padding: 0, height: "auto", fontSize: "inherit", whiteSpace: "normal", textAlign: "left" }} onClick={() => onOpen(s.id)}>
              {s.what}
            </Button>
          ) : (
            s.what
          )}
          {s.area && <span style={{ color: palette.muted }}> ({s.area})</span>}
        </span>
        <span style={{ color: palette.muted, fontSize: 11.5, fontVariantNumeric: "tabular-nums", flex: "none" }}>{formatHM(s.hours)}</span>
      </div>
      {s.note && (
        <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: palette.muted, fontSize: 11.5, margin: "2px 0 0 102px", paddingLeft: 10, borderLeft: `2px solid ${palette.border}` }}>
          {s.note}
        </div>
      )}
    </li>
  );
}
