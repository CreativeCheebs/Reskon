import { useCallback, useEffect, useState } from "react";
import { Alert, Form, Input, Popconfirm, Space, Spin, Typography } from "antd";
import { CopyOutlined } from "@ant-design/icons";
import { api } from "../api";
import { WriteButton } from "../offline";
import { message } from "../theme/feedback";
import { formatDateTime } from "../format";
import { palette } from "../theme/palette";

interface McpToken {
  id: number;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at: string | null;
}

interface CreatedMcpToken extends McpToken {
  token: string;
}

const MCP_PATH = "/mcp";

async function copyText(value: string, label: string) {
  if (!navigator.clipboard?.writeText) {
    message.error("Clipboard access is unavailable. Select and copy the text instead.");
    return;
  }
  try {
    await navigator.clipboard.writeText(value);
    message.success(`${label} copied`);
  } catch {
    message.error("Could not copy. Select and copy the text instead.");
  }
}

/** Personal MCP access: the full token exists in this screen only after it is made. */
export function McpSettings() {
  const [tokens, setTokens] = useState<McpToken[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState<CreatedMcpToken | null>(null);
  const endpoint = `${window.location.origin}${MCP_PATH}`;

  const load = useCallback(() => {
    api.get<McpToken[]>("/mcp/tokens").then((data) => {
      setTokens(data);
      setError(null);
    }).catch((e) => setError((e as Error).message));
  }, []);
  useEffect(load, [load]);

  const create = async (values: { name: string }) => {
    setBusy(true);
    setError(null);
    setSecret(null);
    try {
      const result = await api.post<CreatedMcpToken>("/mcp/tokens", { name: values.name.trim() });
      setSecret(result);
      const metadata: McpToken = { id: result.id, name: result.name, prefix: result.prefix, created_at: result.created_at, last_used_at: result.last_used_at };
      setTokens((current) => current ? [metadata, ...current] : [metadata]);
      message.success("Access token created");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (token: McpToken) => {
    setBusy(true);
    setError(null);
    try {
      await api.del(`/mcp/tokens/${token.id}`);
      setTokens((current) => current?.filter((t) => t.id !== token.id) ?? []);
      if (secret?.id === token.id) setSecret(null);
      message.success(`${token.name} revoked`);
    } catch (e) {
      setError((e as Error).message);
      load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 720 }}>
      <div>
        <Typography.Title level={5} style={{ marginTop: 0 }}>Connect an external app</Typography.Title>
        <Typography.Paragraph>
          MCP uses Streamable HTTP so an external app can work with your Reskon data. The server offers tools to read, change and delete your app data; account administration and passwords are excluded.
          Add a named access token to the app as a Bearer token (custom authorization header). OAuth sign-in is not provided. Keep the token private and revoke it here when you no longer need it.
        </Typography.Paragraph>
        <Space.Compact style={{ width: "100%", maxWidth: 520 }}>
          <Input aria-label="MCP server address" readOnly value={endpoint} />
          <WriteButton aria-label="Copy MCP server address" icon={<CopyOutlined />} onClick={() => void copyText(endpoint, "MCP address")}>Copy</WriteButton>
        </Space.Compact>
        <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
          In the external app, choose an MCP server connection that supports Streamable HTTP, paste this address, and set its authorization header to <code>Bearer</code> followed by the token shown below when you create one.
        </Typography.Paragraph>
      </div>

      <div>
        <Typography.Title level={5} style={{ marginTop: 0 }}>Access tokens</Typography.Title>
        <Typography.Paragraph type="secondary">
          The full token is shown only once. Reskon keeps a fingerprint so it can check later requests, but cannot show the token again.
        </Typography.Paragraph>
        {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
        {secret && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 12 }}
            message="Copy this token now. It will not be shown again."
            description={<div>
              <Space.Compact style={{ width: "100%", maxWidth: 560 }}>
                <Input aria-label="New access token" readOnly value={secret.token} />
                <WriteButton aria-label="Copy new access token" icon={<CopyOutlined />} onClick={() => void copyText(secret.token, "Access token")}>Copy</WriteButton>
              </Space.Compact>
              <WriteButton size="small" style={{ marginTop: 8 }} onClick={() => setSecret(null)}>I copied it</WriteButton>
            </div>}
          />
        )}
        <Form layout="vertical" size="small" onFinish={create} style={{ maxWidth: 520 }}>
          <Form.Item label="Token name" name="name" rules={[{ required: true, whitespace: true, message: "Enter a name so you can recognise this token." }, { max: 100, message: "Use 100 characters or fewer." }]}>
            <Input placeholder="For example, Desktop assistant" autoComplete="off" />
          </Form.Item>
          <WriteButton type="primary" htmlType="submit" loading={busy}>Create token</WriteButton>
        </Form>
        <div style={{ marginTop: 16 }}>
          {tokens === null && !error ? <Spin /> : tokens === null ? <WriteButton onClick={load}>Try again</WriteButton> : tokens && (tokens.length === 0 ? (
            <Typography.Text type="secondary">No access tokens yet.</Typography.Text>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {tokens.map((token) => (
                  <div key={token.id} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", border: `1px solid ${palette.border}`, borderRadius: "var(--jb-radius)", padding: 12 }}>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <Typography.Text strong>{token.name}</Typography.Text>
                    <div><Typography.Text code>{token.prefix}…</Typography.Text></div>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      Created {formatDateTime(token.created_at)} · {token.last_used_at ? `Last used ${formatDateTime(token.last_used_at)}` : "Not used yet"}
                    </Typography.Text>
                  </div>
                  <Popconfirm title={`Revoke ${token.name}?`} description="Apps using this token will no longer connect." okText="Revoke" onConfirm={() => revoke(token)}>
                    <WriteButton danger size="small" disabled={busy} aria-label={`Revoke ${token.name}`}>Revoke</WriteButton>
                  </Popconfirm>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
