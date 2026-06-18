"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/",           label: "Packages",      icon: "🌍" },
  { href: "/booking",    label: "Book",          icon: "⚡" },
  { href: "/webhook",    label: "Payment Hook",  icon: "🔗" },
  { href: "/itinerary",  label: "AI Itinerary",  icon: "🗺️" },
];

export default function Navbar() {
  const path = usePathname();
  return (
    <nav style={{
      background: "rgba(4,5,13,0.7)",
      backdropFilter: "blur(24px)",
      WebkitBackdropFilter: "blur(24px)",
      borderBottom: "1px solid rgba(255,255,255,0.05)",
      position: "sticky", top: 0, zIndex: 100,
    }}>
      <div style={{
        maxWidth: 1240, margin: "0 auto", padding: "0 28px",
        height: 64, display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        {/* Logo */}
        <Link href="/">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 10,
              background: "linear-gradient(135deg, #6c63ff, #00f5d4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 16, boxShadow: "0 4px 12px rgba(108,99,255,0.4)",
            }}>✈️</div>
            <span style={{
              fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 800,
              letterSpacing: "-0.04em",
              background: "linear-gradient(135deg, #f0f4ff 30%, #8b85ff 70%, #00f5d4)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>
              RoamSync
            </span>
            <span style={{
              fontSize: 9, fontWeight: 700, letterSpacing: "0.12em",
              textTransform: "uppercase", color: "var(--accent)",
              background: "var(--accent-dim)", border: "1px solid rgba(0,245,212,0.25)",
              padding: "2px 6px", borderRadius: 4, fontFamily: "var(--font-display)",
            }}>Beta</span>
          </div>
        </Link>

        {/* Live indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-muted)" }}>
            <span className="live-dot" />
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}>Live</span>
          </div>

          {/* Nav links */}
          <div style={{
            display: "flex", gap: 2,
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "var(--radius-sm)",
            padding: 4,
          }}>
            {links.map((l) => {
              const active = path === l.href;
              return (
                <Link key={l.href} href={l.href}>
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "6px 14px",
                    borderRadius: 7,
                    fontSize: 13,
                    fontWeight: active ? 700 : 500,
                    fontFamily: "var(--font-display)",
                    letterSpacing: "-0.01em",
                    color: active ? "#fff" : "var(--text-secondary)",
                    background: active
                      ? "linear-gradient(135deg, rgba(108,99,255,0.6), rgba(108,99,255,0.3))"
                      : "transparent",
                    borderBottom: active ? "none" : "none",
                    boxShadow: active ? "0 2px 12px rgba(108,99,255,0.3)" : "none",
                    transition: "all 0.2s ease",
                    cursor: "pointer",
                  }}>
                    <span style={{ fontSize: 14 }}>{l.icon}</span>
                    {l.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}