"use client";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { ItineraryResponse, ItineraryDay, TravelPackage } from "@/types";

const ALL_PREFS = [
  { key: "adventure", icon: "🧗" },
  { key: "culture", icon: "🏛️" },
  { key: "relaxation", icon: "🧘" },
  { key: "gastronomy", icon: "🍜" },
  { key: "photography", icon: "📸" },
  { key: "wellness", icon: "💆" },
  { key: "nature", icon: "🌿" },
  { key: "nightlife", icon: "🎶" },
];

export default function ItineraryPage() {
  const [userId] = useState(() => "user-" + Math.random().toString(36).slice(2, 10));
  const [packageId, setPackageId] = useState("");
  const [manualPackageId, setManualPackageId] = useState("");
  const [preferences, setPreferences] = useState<string[]>(["adventure", "culture"]);
  const [forceRefresh, setForceRefresh] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ItineraryResponse | null>(null);
  const [error, setError] = useState("");
  const [savedPackages, setSavedPackages] = useState<TravelPackage[]>([]);
  const [invalidating, setInvalidating] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("roamsync_packages");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as TravelPackage[];
        setSavedPackages(parsed);
        if (parsed.length > 0 && !packageId) {
          setPackageId(parsed[0]._id);
          setManualPackageId(parsed[0]._id);
        }
      } catch {}
    }
  }, []);

  const togglePref = (p: string) =>
    setPreferences((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);

  const handleGenerate = async () => {
    const pid = packageId || manualPackageId;
    if (!pid || pid.length !== 24) { setError("Enter or select a valid Package ID."); return; }
    if (preferences.length === 0) { setError("Select at least one preference."); return; }
    setError("");
    setLoading(true);
    setResult(null);
    try {
      const res = await api.getItinerary({ userId, packageId: pid, preferences, forceRefresh });
      setResult(res);
      setForceRefresh(false);
    } catch (e: any) {
      setError(e.message || "Itinerary generation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleInvalidate = async () => {
    const pid = packageId || manualPackageId;
    if (!pid) return;
    setInvalidating(true);
    try {
      await api.invalidateItineraryCache(userId, pid);
      setResult(null);
      setError("");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setInvalidating(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <span className="badge badge-emerald" style={{ marginBottom: 16 }}>Module 3 — AI Itinerary</span>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
          fontWeight: 900,
          letterSpacing: "-0.04em",
          marginBottom: 12,
          background: "linear-gradient(135deg, #fff 40%, var(--emerald))",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          AI Itinerary Generator
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: 14, maxWidth: 560, lineHeight: 1.7 }}>
          Personalized travel plans from semantic profile matching. Aggressively cached in Upstash Redis — cache hits return in ~10ms.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 24, alignItems: "start" }}>
        {/* Config panel */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 22 }}>

          {/* User ID */}
          <div>
            <label>User ID</label>
            <input className="input" value={userId} readOnly style={{ opacity: 0.45, fontFamily: "var(--font-mono)", fontSize: 12 }} />
          </div>

          {/* Package selector */}
          {savedPackages.length > 0 && (
            <div>
              <label>Destination Package</label>
              <select
                className="input"
                value={packageId}
                onChange={(e) => { setPackageId(e.target.value); setManualPackageId(e.target.value); }}
              >
                {savedPackages.map((p) => (
                  <option key={p._id} value={p._id}>{p.name} — {p.destination}</option>
                ))}
              </select>
            </div>
          )}

          {/* Manual ID */}
          <div>
            <label>Package ID (manual)</label>
            <input
              className="input"
              placeholder="507f1f77bcf86cd799439011"
              value={manualPackageId}
              onChange={(e) => { setManualPackageId(e.target.value); if (e.target.value.length === 24) setPackageId(e.target.value); }}
              style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}
            />
          </div>

          {/* Preferences */}
          <div>
            <label>Travel Preferences</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
              {ALL_PREFS.map(({ key, icon }) => {
                const active = preferences.includes(key);
                return (
                  <button
                    key={key}
                    onClick={() => togglePref(key)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "7px 14px",
                      borderRadius: "var(--radius-sm)",
                      border: active ? "1px solid rgba(16,185,129,0.4)" : "1px solid rgba(255,255,255,0.07)",
                      background: active ? "rgba(16,185,129,0.12)" : "rgba(255,255,255,0.03)",
                      color: active ? "var(--emerald)" : "var(--text-secondary)",
                      fontSize: 12,
                      fontWeight: active ? 700 : 500,
                      fontFamily: "var(--font-display)",
                      textTransform: "capitalize",
                      cursor: "pointer",
                      transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)",
                      letterSpacing: "0.01em",
                    }}
                  >
                    <span>{icon}</span>
                    {key}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Force refresh toggle */}
          <div
            onClick={() => setForceRefresh((p) => !p)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "12px 16px",
              background: forceRefresh ? "rgba(139,92,246,0.07)" : "rgba(255,255,255,0.03)",
              borderRadius: "var(--radius-sm)",
              border: forceRefresh ? "1px solid rgba(139,92,246,0.25)" : "1px solid rgba(255,255,255,0.06)",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            {/* Custom checkbox */}
            <div style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              border: forceRefresh ? "1.5px solid var(--violet)" : "1.5px solid rgba(255,255,255,0.15)",
              background: forceRefresh ? "var(--violet)" : "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              color: "#fff",
              flexShrink: 0,
              transition: "all 0.2s",
            }}>
              {forceRefresh ? "✓" : ""}
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: forceRefresh ? "var(--violet)" : "var(--text-primary)", fontFamily: "var(--font-display)" }}>Force Refresh</p>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 1 }}>Bypass Redis cache and regenerate from AI</p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              padding: "12px 14px",
              background: "rgba(244,63,94,0.07)",
              border: "1px solid rgba(244,63,94,0.2)",
              borderRadius: "var(--radius-sm)",
              color: "var(--rose)",
              fontSize: 13,
              display: "flex",
              gap: 8,
            }}>
              <span>⚠</span> {error}
            </div>
          )}

          {/* Generate button */}
          <button
            className="btn btn-primary"
            style={{ width: "100%", padding: "13px" }}
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? (
              <><span className="spinner" /> Generating Itinerary…</>
            ) : (
              "✨ Generate AI Itinerary"
            )}
          </button>

          {/* Cache status */}
          {result && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{
                padding: "12px 14px",
                borderRadius: "var(--radius-sm)",
                fontSize: 13,
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: result.source === "cache"
                  ? "rgba(245,158,11,0.08)"
                  : "rgba(16,185,129,0.08)",
                border: `1px solid ${result.source === "cache" ? "rgba(245,158,11,0.25)" : "rgba(16,185,129,0.25)"}`,
                color: result.source === "cache" ? "var(--amber)" : "var(--emerald)",
              }}>
                <span style={{ fontSize: 16 }}>{result.source === "cache" ? "⚡" : "🤖"}</span>
                <div>
                  <p>{result.source === "cache" ? "Served from Redis cache" : "Fresh AI-generated"}</p>
                  {result.cachedUntil && (
                    <p style={{ fontSize: 10, fontWeight: 400, marginTop: 2, opacity: 0.8 }}>
                      Cached until {new Date(result.cachedUntil).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={handleInvalidate}
                disabled={invalidating}
                style={{ width: "100%" }}
              >
                {invalidating ? <><span className="spinner" /> Invalidating…</> : "🗑 Invalidate Cache"}
              </button>
            </div>
          )}
        </div>

        {/* Result panel */}
        <div>
          {!result && !loading && (
            <div style={{
              textAlign: "center",
              padding: "80px 32px",
              borderRadius: "var(--radius-lg)",
              border: "1px dashed rgba(255,255,255,0.07)",
              background: "rgba(255,255,255,0.015)",
            }}>
              <div style={{ fontSize: 56, marginBottom: 16, opacity: 0.6 }}>🗺️</div>
              <p style={{ color: "var(--text-secondary)", fontSize: 15, marginBottom: 8 }}>
                Your itinerary will appear here
              </p>
              <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
                Second request for same userId+packageId hits Redis and returns in ~10ms
              </p>
            </div>
          )}

          {loading && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[180, 140, 160].map((h, i) => (
                <div
                  key={i}
                  className="skeleton"
                  style={{ height: h, borderRadius: "var(--radius)", animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          )}

          {result && !loading && <ItineraryResult result={result} />}
        </div>
      </div>
    </div>
  );
}

function ItineraryResult({ result }: { result: ItineraryResponse }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, animation: "slideUp 0.4s cubic-bezier(0.16,1,0.3,1)" }}>
      {/* Header card */}
      <div style={{
        padding: "22px 24px",
        borderRadius: "var(--radius)",
        background: "linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(0,229,255,0.07) 100%)",
        border: "1px solid rgba(16,185,129,0.2)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <div>
          <p style={{ fontSize: 10, color: "var(--emerald)", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700, fontFamily: "var(--font-display)", marginBottom: 6 }}>
            AI-Generated Itinerary
          </p>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: 900, letterSpacing: "-0.03em", marginBottom: 4 }}>
            {result.itinerary.length}-Day Travel Plan
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: 12 }}>
            Generated {new Date(result.generatedAt).toLocaleString()} · Source:{" "}
            <strong style={{ color: result.source === "cache" ? "var(--amber)" : "var(--emerald)" }}>
              {result.source}
            </strong>
          </p>
        </div>
        <div style={{ fontSize: 40, opacity: 0.8 }}>✈️</div>
      </div>

      {result.itinerary.map((day, i) => (
        <div key={day.day} style={{ animationDelay: `${i * 0.05}s` }}>
          <DayCard day={day} />
        </div>
      ))}
    </div>
  );
}

function DayCard({ day }: { day: ItineraryDay }) {
  const [open, setOpen] = useState(day.day === 1);

  return (
    <div
      style={{
        borderRadius: "var(--radius)",
        border: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(12,20,36,0.6)",
        overflow: "hidden",
        transition: "border-color 0.2s",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(0,229,255,0.15)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(255,255,255,0.06)";
      }}
    >
      {/* Day header */}
      <div
        onClick={() => setOpen((p) => !p)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "16px 20px",
          cursor: "pointer",
          background: open ? "rgba(0,229,255,0.04)" : "transparent",
          transition: "background 0.2s",
          userSelect: "none",
        }}
      >
        {/* Day number badge */}
        <div style={{
          width: 38,
          height: 38,
          borderRadius: "var(--radius-sm)",
          background: open ? "rgba(0,229,255,0.12)" : "rgba(255,255,255,0.05)",
          border: open ? "1px solid rgba(0,229,255,0.3)" : "1px solid rgba(255,255,255,0.07)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "var(--font-display)",
          fontWeight: 900,
          color: open ? "var(--cyan)" : "var(--text-muted)",
          fontSize: 14,
          flexShrink: 0,
          transition: "all 0.2s",
        }}>
          {day.day}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <h4 style={{
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: 15,
            color: open ? "#fff" : "var(--text-primary)",
            marginBottom: 3,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}>
            {day.title}
          </h4>
          <p style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {day.activities.length} activities · {day.meals.length} meals
            {day.accommodation ? " · 1 hotel" : ""}
          </p>
        </div>

        <span style={{
          color: "var(--text-subtle)",
          fontSize: 12,
          flexShrink: 0,
          transform: open ? "rotate(180deg)" : "rotate(0deg)",
          transition: "transform 0.25s",
          display: "inline-block",
        }}>
          ▼
        </span>
      </div>

      {/* Expanded content */}
      {open && (
        <div style={{
          padding: "4px 20px 20px",
          borderTop: "1px solid rgba(255,255,255,0.05)",
          animation: "slideUp 0.25s cubic-bezier(0.16,1,0.3,1)",
        }}>
          {/* Activities */}
          <div style={{ marginTop: 18 }}>
            <p style={{ fontSize: 10, color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700, fontFamily: "var(--font-display)", marginBottom: 12 }}>
              Activities
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {day.activities.map((act, i) => (
                <div key={i} style={{
                  display: "flex",
                  gap: 14,
                  padding: "12px 14px",
                  background: "rgba(0,0,0,0.2)",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid rgba(255,255,255,0.04)",
                }}>
                  <div style={{
                    fontSize: 11,
                    color: "var(--cyan)",
                    fontFamily: "var(--font-mono)",
                    flexShrink: 0,
                    marginTop: 2,
                    background: "rgba(0,229,255,0.08)",
                    padding: "2px 8px",
                    borderRadius: 4,
                    height: "fit-content",
                  }}>
                    {act.time}
                  </div>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: "#fff", marginBottom: 3 }}>{act.name}</p>
                    <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5 }}>{act.description}</p>
                    <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 5 }}>⏱ {act.duration}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Meals */}
          <div style={{ marginTop: 18 }}>
            <p style={{ fontSize: 10, color: "var(--amber)", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700, fontFamily: "var(--font-display)", marginBottom: 12 }}>
              Meals
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {day.meals.map((meal, i) => (
                <div key={i} style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  padding: "9px 12px",
                  background: "rgba(245,158,11,0.04)",
                  borderRadius: "var(--radius-xs)",
                  border: "1px solid rgba(245,158,11,0.1)",
                }}>
                  <span style={{ flexShrink: 0 }}>🍽</span>
                  <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{meal}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Accommodation */}
          {day.accommodation && (
            <div style={{
              marginTop: 18,
              padding: "12px 14px",
              background: "rgba(139,92,246,0.06)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid rgba(139,92,246,0.15)",
              display: "flex",
              gap: 10,
              alignItems: "center",
            }}>
              <span style={{ fontSize: 18 }}>🏨</span>
              <div>
                <p style={{ fontSize: 10, color: "var(--violet)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700, fontFamily: "var(--font-display)", marginBottom: 2 }}>
                  Accommodation
                </p>
                <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>{day.accommodation}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
