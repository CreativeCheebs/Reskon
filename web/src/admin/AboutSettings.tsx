import { useEffect, useState } from "react";
import { Segmented, Typography } from "antd";
import { APP_NAME_VERSION } from "../version";
import { palette } from "../theme/palette";
import { RELEASES } from "./changelogData";

// Which Reskon this is. The web app is served by the server it was built
// with, so the number is the server's too.

/** "13 Nov 2026" from the server's year-month-day; nothing if it is not one. */
export function updatedLabel(day: string | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? "");
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

interface Decision {
  q: string;
}

// Open choices waiting on the owner (from the debate notes, the open
// questions list, and docs/owner-decisions.md). Edit this list as they are answered.
const DECISIONS: Decision[] = [
  { q: "Widget colours: a preset set with custom colour, or a free picker?" },
  { q: "Deleting sessions on the phone asks nothing first — add a confirm step to match the web, or keep it?" },
  { q: "Bring-forward move keeps later-day lines and starts unticked — keep it as it is?" },
  { q: "Bring-forward offers Move only — stay Move-only, or bring back a Copy button?" },
];

const STATS: { value: string; label: string }[] = [
  { value: "77,025", label: "Lines of code people wrote" },
  { value: "19,678", label: "Tests" },
  { value: "328", label: "Chats with helpers" },
  { value: "61,819", label: "Words of your guidance" },
];

export function AboutSettings() {
  // The server says when it was last updated; an older server does not, and then nothing is shown.
  const [updated, setUpdated] = useState<string | null>(null);
  const [tab, setTab] = useState<"about" | "releases">("about");
  useEffect(() => {
    let live = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((h: { updated?: string }) => live && setUpdated(updatedLabel(h.updated)))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  const releases = RELEASES;
  return (
    <div style={{ maxWidth: 640 }}>
      <Typography.Text strong style={{ fontSize: 16 }}>
        {APP_NAME_VERSION}
      </Typography.Text>
      {updated && <Typography.Paragraph style={{ margin: "4px 0 0" }}>Updated {updated}</Typography.Paragraph>}
      <div style={{ margin: "12px 0" }}>
        <Segmented
          size="small"
          value={tab}
          onChange={(v) => setTab(v as "about" | "releases")}
          options={[
            { value: "about", label: "About" },
            { value: "releases", label: "Releases" },
          ]}
        />
      </div>
      {tab === "about" ? (
        <>
          <Typography.Paragraph style={{ color: palette.muted, fontSize: 13, margin: "8px 0 0" }}>
            This web app and the server it comes from always have the same version. The phone app shows its own version in its Settings, and which server it is connected to.
          </Typography.Paragraph>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 8,
              marginTop: 12,
            }}
          >
            {STATS.map((s) => (
              <div
                key={s.label}
                style={{
                  background: palette.hover,
                  borderRadius: "var(--jb-radius)",
                  padding: "10px 14px",
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{s.value}</div>
                <div style={{ fontSize: 12, color: palette.muted }}>{s.label}</div>
              </div>
            ))}
          </div>
          <Typography.Paragraph style={{ color: palette.muted, fontSize: 13, margin: "8px 0 0" }}>
            Built with help, counted 27 Nov 2026: shaped over 303 chats with AI helpers — 13 with Claude, 207 with Codex, 83 with Muse Code — from 58,529 words of the owner&apos;s instructions. Recount any time with <code>python web/scripts/app-stats.py</code>.
          </Typography.Paragraph>
          <div
            style={{
              border: `1px solid ${palette.border}`,
              borderRadius: "var(--jb-radius)",
              padding: "10px 14px",
              marginTop: 12,
            }}
          >
            <Typography.Text strong style={{ fontSize: 13 }}>
              Decisions needed
            </Typography.Text>
            {DECISIONS.length === 0 ? (
              <Typography.Paragraph style={{ color: palette.muted, fontSize: 13, margin: "4px 0 0" }}>
                Nothing waiting for you.
              </Typography.Paragraph>
            ) : (
              <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 13 }}>
                {DECISIONS.map((d) => (
                  <li key={d.q} style={{ marginTop: 2 }}>
                    {d.q}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : (
        <div style={{ marginTop: 4 }}>
          {releases.map((r) => (
            <details key={r.version} style={{ borderBottom: `1px solid ${palette.border}`, padding: "8px 0" }}>
              <summary style={{ cursor: "pointer", fontSize: 13 }}>
                <strong>{r.version}</strong> <span style={{ color: palette.muted }}>· {r.date}</span>
                <br />
                <span style={{ color: palette.muted }}>{r.lines[0]}</span>
              </summary>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13 }}>
                {r.lines.map((l) => (
                  <li key={l} style={{ marginTop: 2 }}>
                    {l}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
