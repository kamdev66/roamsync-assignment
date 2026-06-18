"use client";
import Link from "next/link";
import { TravelPackage } from "@/types";
import { useState, useEffect } from "react";

// Destination color themes
const DESTINATION_THEMES: Record<string, { from: string; to: string; accent: string }> = {
  default:   { from: "#0c1f3e", to: "#061529",  accent: "#00e5ff" },
  greece:    { from: "#1a2a4a", to: "#0d1f3c",  accent: "#60a5fa" },
  maldives:  { from: "#063341", to: "#041e27",  accent: "#06b6d4" },
  japan:     { from: "#3a1a2e", to: "#250f1e",  accent: "#f472b6" },
  italy:     { from: "#3a1a0d", to: "#250e06",  accent: "#fb923c" },
};

function getTheme(destination: string) {
  const d = destination.toLowerCase();
  if (d.includes("greece") || d.includes("santorini")) return DESTINATION_THEMES.greece;
  if (d.includes("maldives"))  return DESTINATION_THEMES.maldives;
  if (d.includes("japan") || d.includes("kyoto")) return DESTINATION_THEMES.japan;
  if (d.includes("italy") || d.includes("amalfi")) return DESTINATION_THEMES.italy;
  return DESTINATION_THEMES.default;
}

// Destination emoji
function getEmoji(destination: string) {
  const d = destination.toLowerCase();
  if (d.includes("greece") || d.includes("santorini")) return "🏛️";
  if (d.includes("maldives")) return "🌊";
  if (d.includes("japan") || d.includes("kyoto")) return "🌸";
  if (d.includes("italy") || d.includes("amalfi")) return "⛵";
  return "🌍";
}

export default function PackageCard({ pkg }: { pkg: TravelPackage }) {
  const pct = Math.round(((pkg.totalSlots - pkg.availableSlots) / pkg.totalSlots) * 100);
  const isCritical = pkg.availableSlots > 0 && pkg.availableSlots <= 5;
  const isSoldOut = pkg.availableSlots === 0;
  const theme = getTheme(pkg.destination);
  const emoji = getEmoji(pkg.destination);

  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const compute = () => {
      const diff = new Date(pkg.flashSaleEndAt).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Expired"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`);
    };
    compute();
    const t = setInterval(compute, 1000);
    return () => clearInterval(t);
  }, [pkg.flashSaleEndAt]);

  const slotColor = isSoldOut
    ? "var(--rose)"
    : isCritical
    ? "var(--rose)"
    : "var(--cyan)";

  return (
    <div
      style={{
        background: `linear-gradient(160deg, ${theme.from} 0%, ${theme.to} 100%)`,
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: "var(--radius-lg)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        transition: "transform 0.3s cubic-bezier(0.16,1,0.3,1), box-shadow 0.3s cubic-bezier(0.16,1,0.3,1), border-color 0.3s",
        position: "relative",
        cursor: "default",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.transform = "translateY(-6px) scale(1.01)";
        el.style.boxShadow = `0 24px 60px rgba(0,0,0,0.5), 0 0 0 1px ${theme.accent}40`;
        el.style.borderColor = `${theme.accent}30`;
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.transform = "translateY(0) scale(1)";
        el.style.boxShadow = "none";
        el.style.borderColor = "rgba(255,255,255,0.06)";
      }}
    >
      {/* Top visual band */}
      <div style={{
        padding: "22px 22px 18px",
        position: "relative",
        borderBottom: "1px solid rgba(255,255,255,0.04)",
      }}>
        {/* Ambient orb */}
        <div style={{
          position: "absolute",
          top: -30,
          right: -30,
          width: 120,
          height: 120,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${theme.accent}20 0%, transparent 70%)`,
          pointerEvents: "none",
        }} />

        {/* Header row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
          {/* Emoji icon */}
          <div style={{
            width: 48,
            height: 48,
            borderRadius: "var(--radius-sm)",
            background: `${theme.accent}15`,
            border: `1px solid ${theme.accent}25`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
          }}>
            {emoji}
          </div>

          {/* Status badge */}
          {isSoldOut ? (
            <span className="badge badge-danger">Sold Out</span>
          ) : isCritical ? (
            <span className="badge badge-rose" style={{ animation: "pulse 1.5s ease-in-out infinite" }}>
              🔥 {pkg.availableSlots} left
            </span>
          ) : (
            <span className="badge" style={{
              background: `${theme.accent}12`,
              color: theme.accent,
              border: `1px solid ${theme.accent}25`,
            }}>
              {pkg.availableSlots} slots
            </span>
          )}
        </div>

        {/* Destination */}
        <p style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: theme.accent,
          marginBottom: 5,
          fontFamily: "var(--font-display)",
          opacity: 0.8,
        }}>
          📍 {pkg.destination}
        </p>

        {/* Name */}
        <h3 style={{
          fontFamily: "var(--font-display)",
          fontSize: 20,
          fontWeight: 800,
          color: "#fff",
          lineHeight: 1.2,
          letterSpacing: "-0.02em",
        }}>
          {pkg.name}
        </h3>
      </div>

      {/* Body */}
      <div style={{ padding: "18px 22px", flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Description */}
        <p style={{
          fontSize: 13,
          color: "rgba(168,184,216,0.85)",
          lineHeight: 1.6,
        }}>
          {pkg.description}
        </p>

        {/* Price + timer row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <p style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>from</p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 30,
                fontWeight: 900,
                color: theme.accent,
                letterSpacing: "-0.03em",
                lineHeight: 1,
              }}>
                ${pkg.priceUsd.toLocaleString()}
              </span>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>/person</span>
            </div>
          </div>

          {/* Countdown */}
          {!isSoldOut && (
            <div style={{
              textAlign: "right",
              padding: "6px 12px",
              borderRadius: "var(--radius-xs)",
              background: isCritical ? "rgba(244,63,94,0.1)" : "rgba(255,255,255,0.05)",
              border: isCritical ? "1px solid rgba(244,63,94,0.2)" : "1px solid rgba(255,255,255,0.06)",
            }}>
              <p style={{ fontSize: 9, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 1 }}>Ends in</p>
              <p style={{
                fontFamily: "var(--font-mono)",
                fontSize: 13,
                fontWeight: 600,
                color: isCritical ? "var(--rose)" : "var(--text-secondary)",
              }}>
                {timeLeft}
              </p>
            </div>
          )}
        </div>

        {/* Slot bar */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7 }}>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
              {pkg.totalSlots - pkg.availableSlots}/{pkg.totalSlots} booked
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: slotColor }}>
              {pct}% full
            </span>
          </div>
          <div className="slot-bar">
            <div
              className="slot-bar-fill"
              style={{
                width: `${pct}%`,
                background: isCritical
                  ? "linear-gradient(90deg, var(--rose), #ff6b6b)"
                  : `linear-gradient(90deg, ${theme.accent}, ${theme.accent}aa)`,
              }}
            />
          </div>
        </div>

        {/* CTA */}
        <Link href={`/booking?packageId=${pkg._id}&price=${pkg.priceUsd}`}>
          <button
            style={{
              width: "100%",
              padding: "13px",
              borderRadius: "var(--radius-sm)",
              border: "none",
              cursor: isSoldOut ? "not-allowed" : "pointer",
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: 14,
              letterSpacing: "0.01em",
              transition: "all 0.25s cubic-bezier(0.16,1,0.3,1)",
              background: isSoldOut
                ? "rgba(255,255,255,0.04)"
                : `linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)`,
              color: isSoldOut ? "var(--text-muted)" : "#030812",
              boxShadow: isSoldOut ? "none" : `0 4px 20px ${theme.accent}30`,
              opacity: isSoldOut ? 0.5 : 1,
            }}
            disabled={isSoldOut}
            onMouseEnter={(e) => {
              if (!isSoldOut) {
                (e.currentTarget as HTMLButtonElement).style.boxShadow = `0 8px 32px ${theme.accent}50`;
                (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)";
              }
            }}
            onMouseLeave={(e) => {
              if (!isSoldOut) {
                (e.currentTarget as HTMLButtonElement).style.boxShadow = `0 4px 20px ${theme.accent}30`;
                (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
              }
            }}
          >
            {isSoldOut ? "Unavailable" : "Reserve Slot →"}
          </button>
        </Link>
      </div>
    </div>
  );
}
