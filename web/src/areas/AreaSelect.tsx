import { useState } from "react";
import { Form, Input, Modal, Select } from "antd";
import { message } from "../theme/feedback";
import { api } from "../api";
import { useApp } from "../store";
import type { Area } from "../types";

// Picking an area, anywhere a task names one: typing a name no area has
// offers to create it, then picks it. The confirm step shows the short code
// every area needs (its task keys start with it), already made from the
// name, changeable. A duplicate name or code stays in the box as an error;
// nothing closes over a failure.

/** The value of the picker's extra "Create" option. */
const CREATE_AREA = -1;

/** The name to offer "Create area" for: the typed text, trimmed, when it is
 *  not empty and no area already has exactly that name (ignoring case). */
function areaToCreate(typed: string, areas: { name: string }[]): string | null {
  const t = typed.trim();
  if (!t) return null;
  const lower = t.toLowerCase();
  return areas.some((a) => a.name.trim().toLowerCase() === lower) ? null : t;
}

/** A short code from a name: first letters of up to three words, else the
 *  first two letters ("Home Office" to "HO", "Work" to "WO"). */
export function suggestPrefix(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = (words.length > 1 ? words.slice(0, 3).map((w) => w[0]) : words[0]?.slice(0, 2).split("") ?? []).join("");
  const code = letters.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return code || "A";
}

export function AreaSelect({
  value,
  onChange,
  disabled,
  id,
  size,
}: {
  value: number | undefined;
  onChange: (id: number) => void;
  disabled?: boolean;
  id?: string;
  size?: "small" | "middle" | "large";
}) {
  const { boot, online } = useApp();
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const areaNew = online && !disabled ? areaToCreate(search, boot.areas) : null;

  return (
    <>
      <Select
        id={id}
        size={size}
        value={value}
        showSearch
        disabled={disabled}
        placeholder="Pick an area"
        popupMatchSelectWidth={260}
        searchValue={search}
        onSearch={setSearch}
        onOpenChange={(open) => !open && setSearch("")}
        // The Create option always stays in the list; areas match the typed text.
        filterOption={(input, o) => o?.value === CREATE_AREA || String(o?.search ?? "").includes(input.trim().toLowerCase())}
        onChange={(v) => (v === CREATE_AREA ? setConfirm(areaToCreate(search, boot.areas)) : onChange(v))}
        options={[
          ...boot.areas.map((a) => ({ value: a.id, search: a.name.toLowerCase(), label: a.name })),
          ...(areaNew ? [{ value: CREATE_AREA, search: "", label: <span>Create area “{areaNew}”</span> }] : []),
        ]}
      />
      {confirm !== null && (
        <AreaCreateModal
          name={confirm}
          onClose={() => setConfirm(null)}
          onCreated={(a) => {
            setConfirm(null);
            onChange(a.id);
          }}
        />
      )}
    </>
  );
}

export function AreaCreateModal({ name, onClose, onCreated }: { name: string; onClose: () => void; onCreated: (a: Area) => void }) {
  const { reloadBootstrap } = useApp();
  const [title, setTitle] = useState(name);
  const [prefix, setPrefix] = useState(suggestPrefix(name));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const a = await api.post<Area>("/areas", { name: title.trim(), key_prefix: prefix.trim().toUpperCase() });
      await reloadBootstrap();
      message.success(`Area "${a.name}" created`);
      onCreated(a);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title="New area" okText="Create area" onOk={save} onCancel={onClose} okButtonProps={{ loading: busy, disabled: !title.trim() }} destroyOnClose>
      <Form layout="vertical" size="small">
        <Form.Item label="Name" style={{ marginBottom: 10 }}>
          <Input autoFocus value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} onPressEnter={save} />
        </Form.Item>
        <Form.Item
          label="Short code"
          help="Starts every task key in this area, e.g. HO-12. Letters and numbers, up to 10."
          validateStatus={error ? "error" : undefined}
          style={{ marginBottom: 0 }}
        >
          <Input
            value={prefix}
            maxLength={10}
            onChange={(e) => setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            onPressEnter={save}
            style={{ width: 160, fontFamily: "monospace" }}
          />
        </Form.Item>
        {error && <div role="alert" style={{ color: "var(--ant-color-error, #ff4d4f)", marginTop: 8 }}>{error}</div>}
      </Form>
    </Modal>
  );
}
