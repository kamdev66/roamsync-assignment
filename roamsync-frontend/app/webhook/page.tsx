"use client";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { generateIdempotencyKey } from "@/lib/idempotency";
import { PaymentWebhookResponse } from "@/types";

interface WebhookLog {
  id: string;
  payload: object;
  response: PaymentWebhookResponse | { error: string } | null;
  status: "pending" | "success" | "error" | "duplicate";
  sentAt: string;
  duration?: number;
}

const PAYMENT_STATUSES = ["SUCCESS", "FAILED", "REFUNDED"] as const;
type PayStatus = typeof PAYMENT_STATUSES[number];

const STATUS_CONFIG = {
  SUCCESS:  { icon: "✓", color: "var(--emerald)", bg: "rgba(16,185,129,0.1)", border: "rgba(16,185,129,0.25)" },
  FAILED:   { icon: "✗", color: "var(--rose)",    bg: "rgba(244,63,94,0.1)",  border: "rgba(244,63,94,0.25)" },
  REFUNDED: { icon: "↩", color: "var(--violet)",  bg: "rgba(139,92,246,0.1)", border: "rgba(139,92,246,0.25)" },
};

export default function WebhookPage() {
  const [bookingId, setBookingId] = useState("");
  const [externalPaymentRef, setExternalPaymentRef] = useState(
    () => "PAY-" + Math.random().toString(36).slice(2, 10).toUpperCase()
  );
  const [amount, setAmount] = useState("1899");
  const [currency, setCurrency] = useState("USD");
  const [payStatus, setPayStatus] = useState<PayStatus>("SUCCESS");
  const [webhookId, setWebhookId] = useState(() => generateIdempotencyKey());
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [firing, setFiring] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("roamsync_last_booking");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.bookingId) setBookingId(parsed.bookingId);
        if (parsed.priceAtBooking) setAmount(String(parsed.priceAtBooking));
      } catch {}
    }
  }, []);

  const fire = async (overrideWebhookId?: string) => {
    const wid = overrideWebhookId ?? webhookId;

    if (!bookingId || bookingId.length !== 24) {
      alert("Enter a valid 24-character MongoDB booking ID");
      return;
    }

    const payload = {
      webhookId: wid,
      bookingId,
      externalPaymentRef,
      status: payStatus,
      amount: Number(amount),
      currency,
      rawPayload: { source: "roamsync-frontend-test", ts: Date.now() },
    };

    const logId = Math.random().toString(36).slice(2);
    const start = Date.now();
    setLogs((prev) => [{ id: logId, payload, response: null, status: "pending", sentAt: new Date().toISOString() }, ...prev]);
    setFiring(true);

    try {
      const res = await api.processWebhook(payload);
      const duration = Date.now() - start;
      setLogs((prev) =>
        prev.map((l) =>
          l.id === logId
            ? { ...l, response: res, status: res.isDuplicate ? "duplicate" : "success", duration }
            : l
        )
      );
      if (!res.isDuplicate) {
        localStorage.setItem("roamsync_last_webhook", JSON.stringify({ webhookId: wid, bookingId }));
      }
    } catch (e: any) {
      const duration = Date.now() - start;
      setLogs((prev) =>
        prev.map((l) =>
          l.id === logId
            ? { ...l, response: { error: e.message }, status: "error", duration }
            : l
        )
      );
    } finally {
      setFiring(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <span className="badge badge-rose" style={{ marginBottom: 16 }}>Module 2 — Payment Webhook</span>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
          fontWeight: 900,
          letterSpacing: "-0.04em",
          marginBottom: 12,
          background: "linear-gradient(135deg, #fff 40%, var(--rose))",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          Payment Webhook Tester
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: 14, maxWidth: 560, lineHeight: 1.7 }}>
          Test three-layer idempotency: Redis fast-path → MongoDB unique index → atomic transaction.
          Duplicate <code style={{ color: "var(--cyan)", fontFamily: "var(--font-mono)", fontSize: 12 }}>webhookId</code> must never double-process.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "start" }}>
        {/* Form card */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <div style={{ width: 3, height: 20, borderRadius: 2, background: "var(--rose)" }} />
            <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>Webhook Payload</h3>
          </div>

          {/* Booking ID */}
          <div>
            <label>Booking ID (MongoDB ObjectId)</label>
            <input
              className="input"
              placeholder="507f1f77bcf86cd799439022"
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
              style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}
            />
            <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
              Copy from the Booking page after confirming a reservation
            </p>
          </div>

          {/* External Payment Reference */}
          <div>
            <label>External Payment Reference</label>
            <input
              className="input"
              value={externalPaymentRef}
              onChange={(e) => setExternalPaymentRef(e.target.value)}
              style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}
            />
          </div>

          {/* Amount + Currency */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label>Amount</label>
              <input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <label>Currency</label>
              <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {["USD", "EUR", "GBP", "INR"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Payment Status */}
          <div>
            <label>Payment Status</label>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              {PAYMENT_STATUSES.map((s) => {
                const cfg = STATUS_CONFIG[s];
                const active = payStatus === s;
                return (
                  <button
                    key={s}
                    onClick={() => setPayStatus(s)}
                    style={{
                      flex: 1,
                      padding: "9px 12px",
                      border: active ? `1px solid ${cfg.border}` : "1px solid rgba(255,255,255,0.07)",
                      borderRadius: "var(--radius-sm)",
                      background: active ? cfg.bg : "rgba(255,255,255,0.03)",
                      color: active ? cfg.color : "var(--text-muted)",
                      fontSize: 12,
                      fontWeight: active ? 700 : 500,
                      fontFamily: "var(--font-display)",
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                  >
                    {cfg.icon} {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Webhook ID */}
          <div>
            <label>Webhook ID (Idempotency Key)</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="input"
                value={webhookId}
                onChange={(e) => setWebhookId(e.target.value)}
                style={{ fontFamily: "var(--font-mono)", fontSize: 11 }}
              />
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setWebhookId(generateIdempotencyKey())}
                title="Generate new UUID"
                style={{ flexShrink: 0 }}
              >
                ↻
              </button>
            </div>
          </div>

          {/* Send buttons */}
          <div style={{ display: "flex", gap: 10 }}>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={() => { const newId = generateIdempotencyKey(); setWebhookId(newId); fire(newId); }}
              disabled={firing}
            >
              {firing ? <><span className="spinner" /> Sending…</> : "Send New Webhook"}
            </button>
            <button
              className="btn btn-ghost"
              style={{ flex: 1 }}
              onClick={() => fire(webhookId)}
              disabled={firing}
            >
              Resend (Dupe Test)
            </button>
          </div>

          {/* Info box */}
          <div style={{
            padding: "14px 16px",
            background: "rgba(0,229,255,0.04)",
            border: "1px solid rgba(0,229,255,0.1)",
            borderRadius: "var(--radius-sm)",
          }}>
            <p style={{ fontSize: 11, color: "var(--cyan)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "var(--font-display)", marginBottom: 8 }}>
              Idempotency Layers
            </p>
            {[
              "Redis GET check (O(1) fast path)",
              "MongoDB unique index on webhookId",
              "Atomic write + booking status update",
            ].map((item, i) => (
              <div key={i} style={{ display: "flex", gap: 8, fontSize: 12, color: "var(--text-secondary)", marginBottom: 4, alignItems: "flex-start" }}>
                <span style={{ color: "var(--cyan)", fontFamily: "var(--font-mono)", flexShrink: 0 }}>{i + 1}.</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Logs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 3, height: 20, borderRadius: 2, background: "var(--violet)" }} />
              <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>Invocation Log</h3>
            </div>
            {logs.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => setLogs([])}>
                Clear All
              </button>
            )}
          </div>

          {logs.length === 0 ? (
            <div style={{
              textAlign: "center",
              padding: "60px 24px",
              borderRadius: "var(--radius-lg)",
              border: "1px dashed rgba(255,255,255,0.07)",
              background: "rgba(255,255,255,0.015)",
              color: "var(--text-muted)",
              fontSize: 14,
            }}>
              <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.5 }}>📡</div>
              <p>No webhooks fired yet.</p>
              <p style={{ fontSize: 12, marginTop: 6, color: "var(--text-subtle)" }}>
                Enter a booking ID and click "Send New Webhook"
              </p>
            </div>
          ) : (
            logs.map((log) => <WebhookLogEntry key={log.id} log={log} />)
          )}
        </div>
      </div>
    </div>
  );
}

function WebhookLogEntry({ log }: { log: WebhookLog }) {
  const [expanded, setExpanded] = useState(log.status === "pending");

  const CONFIG = {
    pending:   { color: "var(--text-muted)", label: "⏳ Pending",           border: "rgba(255,255,255,0.08)", bg: "rgba(255,255,255,0.02)" },
    success:   { color: "var(--emerald)",    label: "✓ Accepted",            border: "rgba(16,185,129,0.2)",  bg: "rgba(16,185,129,0.04)" },
    error:     { color: "var(--rose)",       label: "✗ Error",               border: "rgba(244,63,94,0.2)",   bg: "rgba(244,63,94,0.04)" },
    duplicate: { color: "var(--amber)",      label: "⚡ Duplicate Blocked",  border: "rgba(245,158,11,0.25)", bg: "rgba(245,158,11,0.05)" },
  }[log.status];

  return (
    <div
      onClick={() => setExpanded((p) => !p)}
      style={{
        borderRadius: "var(--radius)",
        border: `1px solid ${CONFIG.border}`,
        background: CONFIG.bg,
        overflow: "hidden",
        cursor: "pointer",
        transition: "border-color 0.2s",
        animation: "slideUp 0.3s cubic-bezier(0.16,1,0.3,1)",
      }}
    >
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: CONFIG.color, fontFamily: "var(--font-display)" }}>
            {CONFIG.label}
          </span>
          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {new Date(log.sentAt).toLocaleTimeString()}
          </span>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {log.duration && (
            <span style={{
              fontSize: 11,
              fontFamily: "var(--font-mono)",
              color: "var(--text-muted)",
              background: "rgba(255,255,255,0.05)",
              padding: "2px 8px",
              borderRadius: 4,
            }}>
              {log.duration}ms
            </span>
          )}
          <span style={{
            color: "var(--text-subtle)",
            fontSize: 11,
            transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s",
            display: "inline-block",
          }}>
            ▼
          </span>
        </div>
      </div>

      {/* Expanded payload/response */}
      {expanded && (
        <div style={{
          padding: "0 18px 18px",
          borderTop: `1px solid ${CONFIG.border}`,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          animation: "slideUp 0.2s cubic-bezier(0.16,1,0.3,1)",
        }}>
          <div style={{ marginTop: 14 }}>
            <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "var(--font-display)", fontWeight: 600, marginBottom: 8 }}>
              Payload Sent
            </p>
            <pre style={{
              fontSize: 11,
              color: "var(--text-secondary)",
              background: "rgba(0,0,0,0.3)",
              padding: "12px 14px",
              borderRadius: "var(--radius-sm)",
              overflow: "auto",
              maxHeight: 200,
              fontFamily: "var(--font-mono)",
              lineHeight: 1.6,
              border: "1px solid rgba(255,255,255,0.05)",
            }}>
              {JSON.stringify(log.payload, null, 2)}
            </pre>
          </div>
          {log.response && (
            <div>
              <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "var(--font-display)", fontWeight: 600, marginBottom: 8 }}>
                Response
              </p>
              <pre style={{
                fontSize: 11,
                color: CONFIG.color,
                background: "rgba(0,0,0,0.3)",
                padding: "12px 14px",
                borderRadius: "var(--radius-sm)",
                overflow: "auto",
                fontFamily: "var(--font-mono)",
                lineHeight: 1.6,
                border: `1px solid ${CONFIG.border}`,
              }}>
                {JSON.stringify(log.response, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
