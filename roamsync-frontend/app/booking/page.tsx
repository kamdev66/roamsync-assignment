"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { generateIdempotencyKey } from "@/lib/idempotency";
import { BookingResponse, TravelPackage } from "@/types";

function KeyField({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div style={{ padding: "12px 16px", background: "rgba(0,0,0,0.25)", borderRadius: "var(--radius-sm)", border: "1px solid rgba(255,255,255,0.05)" }}>
      <p style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "var(--font-display)", fontWeight: 600 }}>{label}</p>
      <p style={{ fontSize: 12, color: "var(--cyan)", fontFamily: mono ? "var(--font-mono)" : undefined, wordBreak: "break-all", lineHeight: 1.5 }}>{value}</p>
    </div>
  );
}

function BookingForm() {
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get("packageId") || "";
  const preselectedPrice = searchParams.get("price") || "";

  const [packageId, setPackageId] = useState(preselectedId);
  const [userId] = useState(() => "user-" + Math.random().toString(36).slice(2, 10));
  const [idempotencyKey] = useState(() => generateIdempotencyKey());
  const [pkg, setPkg] = useState<TravelPackage | null>(null);
  const [pkgLoading, setPkgLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BookingResponse | null>(null);
  const [error, setError] = useState("");
  const [manualId, setManualId] = useState(preselectedId);
  const [savedPackages, setSavedPackages] = useState<TravelPackage[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("roamsync_packages");
    if (saved) {
      try { setSavedPackages(JSON.parse(saved)); } catch {}
    }
  }, []);

  useEffect(() => {
    if (!packageId || packageId.length !== 24) { setPkg(null); return; }
    setPkgLoading(true);
    api.getPackage(packageId)
      .then(setPkg)
      .catch(() => setPkg(null))
      .finally(() => setPkgLoading(false));
  }, [packageId]);

  const handleSelectPackage = (id: string) => {
    setPackageId(id);
    setManualId(id);
  };

  const handleSubmit = async () => {
    if (!packageId || packageId.length !== 24) { setError("Please select a valid package."); return; }
    if (!pkg) { setError("Package details not loaded yet."); return; }
    if (pkg.availableSlots === 0) { setError("This package is sold out."); return; }
    setError("");
    setLoading(true);
    setResult(null);
    try {
      const res = await api.createBooking({ packageId, userId, idempotencyKey });
      setResult(res);
    } catch (e: any) {
      setError(e.message || "Booking failed. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  const handleDuplicateTest = async () => {
    if (!result) return;
    setLoading(true);
    try {
      const res = await api.createBooking({ packageId, userId, idempotencyKey });
      setResult(res);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return <ConfirmationCard result={result} pkg={pkg} onReset={() => setResult(null)} onDuplicateTest={handleDuplicateTest} loading={loading} />;
  }

  return (
    <div style={{ maxWidth: 600 }}>
      {/* Page header */}
      <div style={{ marginBottom: 40 }}>
        <span className="badge badge-cyan" style={{ marginBottom: 16 }}>Module 1 — Flash Booking</span>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
          fontWeight: 900,
          letterSpacing: "-0.04em",
          marginBottom: 12,
          background: "linear-gradient(135deg, #fff 40%, var(--cyan))",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          Reserve Your Slot
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: 14, lineHeight: 1.7 }}>
          Race-condition proof booking via Redis distributed lock + atomic Lua inventory decrement.
        </p>
      </div>

      {/* Form card */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 22 }}>

        {/* Idempotency key display */}
        <div style={{
          padding: "14px 18px",
          background: "rgba(0,229,255,0.04)",
          border: "1px dashed rgba(0,229,255,0.2)",
          borderRadius: "var(--radius-sm)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 10, color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700, fontFamily: "var(--font-display)" }}>
              Idempotency Key
            </span>
            <span style={{ fontSize: 10, color: "var(--text-muted)", padding: "1px 6px", background: "rgba(255,255,255,0.05)", borderRadius: 4 }}>UUID v4</span>
          </div>
          <code style={{ fontSize: 11, color: "var(--cyan)", fontFamily: "var(--font-mono)", wordBreak: "break-all", opacity: 0.85 }}>
            {idempotencyKey}
          </code>
        </div>

        {/* Package selector */}
        {savedPackages.length > 0 && (
          <div>
            <label>Select Package</label>
            <select
              className="input"
              value={packageId}
              onChange={(e) => handleSelectPackage(e.target.value)}
            >
              <option value="">— Choose a destination —</option>
              {savedPackages.map((p) => (
                <option key={p._id} value={p._id} disabled={p.availableSlots === 0}>
                  {p.name} · ${p.priceUsd.toLocaleString()} {p.availableSlots === 0 ? "(Sold Out)" : `(${p.availableSlots} left)`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Manual package ID */}
        <div>
          <label>Package MongoDB ID</label>
          <input
            className="input"
            placeholder="507f1f77bcf86cd799439011"
            value={manualId}
            style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}
            onChange={(e) => {
              setManualId(e.target.value);
              if (e.target.value.length === 24) setPackageId(e.target.value);
            }}
          />
        </div>

        {/* Package preview */}
        {pkgLoading && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-muted)", fontSize: 13 }}>
            <span className="spinner" /> Loading package details…
          </div>
        )}
        {pkg && !pkgLoading && (
          <div style={{
            padding: "16px 18px",
            background: "rgba(0,229,255,0.05)",
            borderRadius: "var(--radius-sm)",
            border: "1px solid rgba(0,229,255,0.15)",
            animation: "slideUp 0.3s cubic-bezier(0.16,1,0.3,1)",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <p style={{ fontWeight: 700, fontSize: 15, color: "#fff", marginBottom: 3 }}>{pkg.name}</p>
                <p style={{ fontSize: 12, color: "var(--text-muted)" }}>📍 {pkg.destination}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, color: "var(--cyan)", fontSize: 22, letterSpacing: "-0.02em" }}>
                  ${pkg.priceUsd.toLocaleString()}
                </p>
                <p style={{ fontSize: 11, color: pkg.availableSlots <= 5 ? "var(--rose)" : "var(--text-muted)", marginTop: 2 }}>
                  {pkg.availableSlots}/{pkg.totalSlots} slots left
                </p>
              </div>
            </div>
          </div>
        )}

        {/* User ID */}
        <div>
          <label>User ID (auto-generated)</label>
          <input
            className="input"
            value={userId}
            readOnly
            style={{ opacity: 0.5, fontFamily: "var(--font-mono)", fontSize: 12 }}
          />
        </div>

        {/* Error */}
        {error && (
          <div style={{
            padding: "12px 16px",
            background: "rgba(244,63,94,0.07)",
            border: "1px solid rgba(244,63,94,0.2)",
            borderRadius: "var(--radius-sm)",
            color: "var(--rose)",
            fontSize: 13,
            display: "flex",
            gap: 8,
            alignItems: "flex-start",
          }}>
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* Submit */}
        <button
          className="btn btn-primary"
          style={{ width: "100%", padding: "14px" }}
          onClick={handleSubmit}
          disabled={loading || !pkg}
        >
          {loading ? (
            <><span className="spinner" /> Securing Your Slot…</>
          ) : (
            "Confirm Booking →"
          )}
        </button>
      </div>
    </div>
  );
}

function ConfirmationCard({
  result, pkg, onReset, onDuplicateTest, loading,
}: {
  result: BookingResponse;
  pkg: TravelPackage | null;
  onReset: () => void;
  onDuplicateTest: () => void;
  loading: boolean;
}) {
  const isOk = result.status === "PENDING" || result.status === "CONFIRMED";
  const isReplay = result.isIdempotentReplay;

  return (
    <div style={{ maxWidth: 600, animation: "slideUp 0.4s cubic-bezier(0.16,1,0.3,1)" }}>
      {/* Page header */}
      <div style={{ marginBottom: 40 }}>
        <span className="badge badge-cyan" style={{ marginBottom: 16 }}>Module 1 — Flash Booking</span>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
          fontWeight: 900,
          letterSpacing: "-0.04em",
          background: "linear-gradient(135deg, #fff 40%, var(--cyan))",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          {isReplay ? "Idempotent Replay" : isOk ? "Booking Confirmed" : "Booking Failed"}
        </h1>
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Status icon */}
        <div style={{ textAlign: "center", padding: "8px 0" }}>
          <div style={{ fontSize: 56, marginBottom: 4 }}>
            {isReplay ? "⚡" : isOk ? "✅" : "❌"}
          </div>
        </div>

        {/* Idempotent replay notice */}
        {isReplay && (
          <div style={{
            padding: "12px 16px",
            background: "rgba(245,158,11,0.07)",
            border: "1px solid rgba(245,158,11,0.2)",
            borderRadius: "var(--radius-sm)",
            fontSize: 13,
            color: "var(--amber)",
            display: "flex",
            gap: 8,
          }}>
            <span>💡</span>
            <span>Same idempotency key detected — returned cached result without double-booking ✓</span>
          </div>
        )}

        {/* Details grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[
            { label: "Booking ID", value: result.bookingId, mono: true },
            { label: "Status", value: result.status },
            { label: "Price Paid", value: `$${result.priceAtBooking?.toLocaleString()}` },
            { label: "User ID", value: result.userId, mono: true },
          ].map(({ label, value, mono }) => (
            <KeyField key={label} label={label} value={value || "—"} mono={mono} />
          ))}
        </div>

        {/* Next step hint */}
        {pkg && (
          <div style={{
            padding: "12px 16px",
            background: "rgba(0,229,255,0.05)",
            border: "1px solid rgba(0,229,255,0.12)",
            borderRadius: "var(--radius-sm)",
            fontSize: 13,
            color: "var(--text-secondary)",
          }}>
            Next: Go to <strong style={{ color: "var(--cyan)" }}>Webhooks</strong> tab and use booking ID{" "}
            <code style={{ color: "var(--cyan)", fontFamily: "var(--font-mono)", fontSize: 11 }}>{result.bookingId}</code> to confirm payment.
          </div>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onReset}>
            ← Book Another
          </button>
          <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onDuplicateTest} disabled={loading}>
            {loading ? <><span className="spinner" /> Testing…</> : "Test Idempotency"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={
      <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-muted)", padding: "40px 0" }}>
        <span className="spinner" /> Loading…
      </div>
    }>
      <BookingForm />
    </Suspense>
  );
}
