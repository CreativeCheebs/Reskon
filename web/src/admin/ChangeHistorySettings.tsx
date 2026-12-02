import { useEffect, useState } from "react";
import { Select, Table, Typography } from "antd";
import { api } from "../api";
import { LoadError } from "../views/LoadError";
import { formatDateTime } from "../format";
import { palette } from "../theme/palette";

/** One recorded change request (GET /api/change-history). */
export interface ChangeEntry {
  id: number;
  at: string;
  source: string;
  method: string;
  path: string;
  status: number;
  summary: string;
}

interface ChangePage {
  items: ChangeEntry[];
  total: number;
  sources: string[];
}

const PAGE = 50;

const VERBS: Record<string, string> = { POST: "Add or do", PUT: "Set", PATCH: "Change", DELETE: "Delete" };

/** "Done", or what the server answered instead, in plain words. */
export function resultText(status: number): string {
  if (status < 300) return "Done";
  if (status === 400) return "Refused (400)";
  if (status === 401 || status === 403) return `Not allowed (${status})`;
  if (status === 404) return "Not found (404)";
  if (status === 409) return "Conflict (409)";
  return `Failed (${status})`;
}

/** Who asked: "web", "mcp:<token>", "phone sync <device>", in words. */
export function sourceText(source: string): string {
  if (source === "web") return "Web (signed in)";
  if (source.startsWith("mcp:")) return `MCP: ${source.slice(4)}`;
  return source.charAt(0).toUpperCase() + source.slice(1);
}

/** Settings › Change history: every change request, newest first. Read only. */
export function ChangeHistorySettings() {
  const [source, setSource] = useState<string>("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ChangePage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0); // Retry bumps it

  useEffect(() => {
    let live = true;
    const q = new URLSearchParams({ offset: String((page - 1) * PAGE), limit: String(PAGE) });
    if (source) q.set("source", source);
    setLoading(true);
    api
      .get<ChangePage>(`/change-history?${q}`)
      .then((d) => {
        if (!live) return;
        setData(d);
        setError(null);
      })
      .catch((e) => live && setError((e as Error).message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [source, page, reload]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <Typography.Paragraph style={{ margin: 0, color: palette.muted }}>
        Every request to change something, with who sent it: a browser signed in to Reskon (<b>Web</b>), an assistant through MCP (by its
        token's name), or the phone app when it syncs (by its device). Refused requests are listed too. Reading is not recorded, nor what was typed. The newest
        20,000 are kept, for up to 180 days.
      </Typography.Paragraph>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <label htmlFor="change-history-source">Source</label>
        <Select
          id="change-history-source"
          style={{ minWidth: 240 }}
          value={source}
          onChange={(v) => {
            setSource(v);
            setPage(1);
          }}
          options={[{ value: "", label: "All sources" }, ...(data?.sources ?? []).map((s) => ({ value: s, label: sourceText(s) }))]}
        />
      </div>
      {error && <LoadError message={error} onRetry={() => setReload((n) => n + 1)} stale={!!data} />}
      {(data || !error) && (
        <Table<ChangeEntry>
          size="small"
          rowKey="id"
          loading={loading}
          dataSource={data?.items ?? []}
          locale={{ emptyText: loading ? " " : "No changes recorded yet." }}
          pagination={{
            current: page,
            pageSize: PAGE,
            total: data?.total ?? 0,
            showSizeChanger: false,
            onChange: setPage,
            showTotal: (n) => (n === 1 ? "1 change" : `${n} changes`),
          }}
          columns={[
            { title: "Time", dataIndex: "at", width: 180, render: (at: string) => formatDateTime(at) },
            { title: "Source", dataIndex: "source", width: 200, render: (s: string) => sourceText(s) },
            {
              title: "What",
              key: "what",
              render: (_, e) => (
                <>
                  <div>
                    {VERBS[e.method] ?? e.method}: {e.summary}
                  </div>
                  <div style={{ color: palette.muted, fontSize: 12 }}>
                    {e.method} {e.path}
                  </div>
                </>
              ),
            },
            {
              title: "Result",
              dataIndex: "status",
              width: 140,
              render: (s: number) => <span style={{ color: s < 300 ? undefined : palette.danger }}>{resultText(s)}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}
