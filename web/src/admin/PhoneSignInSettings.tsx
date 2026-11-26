import { useEffect, useRef, useState } from "react";
import { Alert, Button, QRCode, Space, Typography } from "antd";
import { api } from "../api";
import { WriteButton } from "../offline";

interface PhoneTicket {
  code: string;
  expires_at: string;
  username: string;
}

// The secret belongs only to this screen's memory. A code-specific cancel
// cannot revoke a newer code created by another settings instance.
async function cancelTicket(code: string) {
  const response = await fetch("/api/auth/qr", {
    method: "DELETE", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }), keepalive: true,
  });
  if (!response.ok) throw new Error("The code is hidden, but cancellation could not be confirmed. It will expire after two minutes.");
}

export function PhoneSignInSettings() {
  const [ticket, setTicket] = useState<PhoneTicket | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(Date.now());
  const mounted = useRef(false);
  const generation = useRef(0);
  const active = useRef<PhoneTicket | null>(null);

  const hide = (reason = "Code cancelled.") => {
    generation.current++;
    const previous = active.current;
    active.current = null;
    setTicket(null);
    setNotice(reason);
    if (previous) void cancelTicket(previous.code).catch((e) => {
      if (mounted.current) setError((e as Error).message);
    });
  };

  useEffect(() => {
    mounted.current = true;
    const clear = () => {
      generation.current++;
      const previous = active.current;
      active.current = null;
      if (previous) void cancelTicket(previous.code).catch(() => undefined);
    };
    const onVisibility = () => {
      if (document.visibilityState !== "hidden") return;
      clear();
      setTicket(null);
      setNotice("Code hidden. Show a new code when you are ready.");
    };
    const onPageHide = () => {
      clear();
      setTicket(null);
      setNotice("Code hidden. Show a new code when you are ready.");
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      mounted.current = false;
      clear();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  useEffect(() => {
    if (!ticket) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time < Date.parse(ticket.expires_at)) return;
      active.current = null;
      setTicket(null);
      setNotice("Code expired. Show a new code to try again.");
      void cancelTicket(ticket.code).catch(() => undefined);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [ticket]);

  const create = async () => {
    const request = ++generation.current;
    setBusy(true);
    setError(null);
    setNotice("");
    setTicket(null);
    const previous = active.current;
    active.current = null;
    if (previous) void cancelTicket(previous.code).catch(() => undefined);
    try {
      const next = await api.post<PhoneTicket>("/auth/qr");
      if (!mounted.current || request !== generation.current || document.visibilityState === "hidden") {
        await cancelTicket(next.code);
        return;
      }
      if (!/^[0-9a-f]{64}$/.test(next.code) || !Number.isFinite(Date.parse(next.expires_at)) || Date.parse(next.expires_at) <= Date.now()) {
        void cancelTicket(next.code).catch(() => undefined);
        throw new Error("The server returned an expired or invalid code. Show a new code to try again.");
      }
      active.current = next;
      setNow(Date.now());
      setTicket(next);
    } catch (e) {
      if (mounted.current && request === generation.current) setError((e as Error).message);
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  const seconds = ticket ? Math.max(0, Math.ceil((Date.parse(ticket.expires_at) - now) / 1000)) : 0;
  const value = ticket ? JSON.stringify({ reskon: 1, kind: "phone-login", server: window.location.origin, code: ticket.code, username: ticket.username }) : "";
  return (
    <div style={{ maxWidth: 620, display: "flex", flexDirection: "column", gap: 16 }}>
      <Typography.Paragraph style={{ margin: 0 }}>
        Sign in to the Android app without typing your password. On your phone, open the server sign-in screen and choose <b>Scan desktop QR code</b>.
        Scan this screen, check the server and account shown on your phone, then confirm.
      </Typography.Paragraph>
      <Alert type="warning" showIcon message="Only scan this on your own phone. Anyone who scans it can sign in as you." />
      <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
        Each code works once and expires after two minutes. Your phone must be able to reach this server.
        Closing this settings page or hiding the tab cancels the code.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon message={error} />}
      {ticket && (
        <div>
          <Typography.Paragraph>Sign in as <b>{ticket.username}</b> on <b>{window.location.origin}</b>.</Typography.Paragraph>
          <div role="img" aria-label={`Sign-in QR code for ${ticket.username}. Scan it with the Reskon Android app.`}>
            <QRCode value={value} size={256} color="#111111" bgColor="#ffffff" bordered={false} type="svg" />
          </div>
          <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
            Expires in {seconds} seconds. Keep this page open until your phone confirms it is connected.
          </Typography.Paragraph>
        </div>
      )}
      <Space wrap>
        <WriteButton type="primary" aria-label={ticket ? "Show a new code" : "Show QR code"} loading={busy} onClick={() => void create()}>{ticket ? "Show a new code" : "Show QR code"}</WriteButton>
        {(ticket || busy) && <Button onClick={() => hide()}>Cancel code</Button>}
      </Space>
      <div role="status" aria-live="polite">{notice}</div>
    </div>
  );
}
