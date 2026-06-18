"use client";
import { useState, useEffect, useCallback } from "react";
import PackageCard from "@/components/PackageCard";
import { TravelPackage } from "@/types";
import { api } from "@/lib/api";

const DEMO_PACKAGES = [
  {
    name: "Santorini Cliffside Retreat",
    destination: "Santorini, Greece",
    description: "Luxurious cliffside villa with caldera views and private infinity pool.",
    totalSlots: 25, availableSlots: 3, priceUsd: 1899,
    flashSaleStartAt: new Date(Date.now() - 3600000).toISOString(),
    flashSaleEndAt: new Date(Date.now() + 8 * 3600000).toISOString(),
    isActive: true,
  },
  {
    name: "Maldives Overwater Villa",
    destination: "Maldives",
    description: "Premium overwater bungalow with direct ocean access and butler service.",
    totalSlots: 25, availableSlots: 11, priceUsd: 3499,
    flashSaleStartAt: new Date(Date.now() - 3600000).toISOString(),
    flashSaleEndAt: new Date(Date.now() + 12 * 3600000).toISOString(),
    isActive: true,
  },
  {
    name: "Kyoto Cherry Blossom Tour",
    destination: "Kyoto, Japan",
    description: "Exclusive seasonal tour through Kyoto's most iconic sakura spots.",
    totalSlots: 25, availableSlots: 18, priceUsd: 2299,
    flashSaleStartAt: new Date(Date.now() - 3600000).toISOString(),
    flashSaleEndAt: new Date(Date.now() + 6 * 3600000).toISOString(),
    isActive: true,
  },
  {
    name: "Amalfi Coast Yacht Escape",
    destination: "Amalfi, Italy",
    description: "Private yacht charter along the Amalfi coast with gourmet dining.",
    totalSlots: 25, availableSlots: 18, priceUsd: 2799,
    flashSaleStartAt: new Date(Date.now() - 3600000).toISOString(),
    flashSaleEndAt: new Date(Date.now() + 10 * 3600000).toISOString(),
    isActive: true,
  },
];

function StatCard({ value, label, accent = "var(--cyan)" }: { value: string; label: string; accent?: string }) {
  return (
    <div style={{
      textAlign: "center",
      padding: "20px 16px",
      borderRadius: "var(--radius)",
      background: "rgba(255,255,255,0.025)",
      border: "1px solid rgba(255,255,255,0.05)",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Glow orb behind value */}
      <div style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -60%)",
        width: 80,
        height: 80,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${accent}18 0%, transparent 70%)`,
        pointerEvents: "none",
      }} />
      <div style={{
        fontFamily: "var(--font-display)",
        fontSize: 34,
        fontWeight: 900,
        color: accent,
        letterSpacing: "-0.03em",
        lineHeight: 1,
        marginBottom: 6,
        position: "relative",
      }}>
        {value}
      </div>
      <div style={{
        fontSize: 11,
        color: "var(--text-muted)",
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        fontFamily: "var(--font-display)",
        position: "relative",
      }}>
        {label}
      </div>
    </div>
  );
}

export default function HomePage() {
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");

  const totalSlots = packages.reduce((s, p) => s + p.availableSlots, 0);

  const seedPackages = async () => {
    setSeeding(true);
    try {
      const seeded: TravelPackage[] = [];
      for (const pkg of DEMO_PACKAGES) {
        const result = await api.seedPackage(pkg);
        seeded.push(result);
      }
      setPackages(seeded);
      setError("");
    } catch (e: any) {
      setError("Could not seed packages: " + e.message);
    } finally {
      setSeeding(false);
    }
  };

  const loadPackages = useCallback(async () => {
    setLoading(true);
    try {
      await seedPackages();
    } catch {
      setError("Backend not reachable. Make sure the API is running on port 3000.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("roamsync_packages");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as TravelPackage[];
        if (parsed.length > 0) {
          setPackages(parsed);
          setLoading(false);
          return;
        }
      } catch {}
    }
    loadPackages();
  }, [loadPackages]);

  useEffect(() => {
    if (packages.length > 0) {
      localStorage.setItem("roamsync_packages", JSON.stringify(packages));
    }
  }, [packages]);

  return (
    <div>
      {/* Hero Section */}
      <div style={{ marginBottom: 64, paddingTop: 24, position: "relative" }}>
        {/* Flash sale badge */}
        <div style={{ marginBottom: 20 }}>
          <span
            className="badge badge-rose"
            style={{
              animation: "pulse 2s ease-in-out infinite",
              fontSize: 11,
              padding: "5px 14px",
            }}
          >
            ⚡ Flash Sale Live Now
          </span>
        </div>

        {/* Headline */}
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(2.4rem, 6vw, 4.2rem)",
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: "-0.04em",
            marginBottom: 20,
          }}
        >
          <span style={{
            background: "linear-gradient(135deg, #fff 30%, rgba(255,255,255,0.7))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}>
            Lightning-Fast
          </span>
          <br />
          <span style={{
            background: "linear-gradient(135deg, var(--cyan) 0%, #6366f1 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}>
            Travel Deals
          </span>
        </h1>

        <p style={{
          color: "var(--text-secondary)",
          fontSize: 16,
          maxWidth: 500,
          lineHeight: 1.7,
        }}>
          Hyper-discounted vacation slots with fixed inventory. Powered by Redis distributed locking — once they&apos;re gone, they&apos;re gone.
        </p>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: 12, marginTop: 28, flexWrap: "wrap" }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={loadPackages}
            disabled={loading || seeding}
            style={{ gap: 6 }}
          >
            {loading || seeding ? (
              <><span className="spinner" /> Refreshing…</>
            ) : (
              <>↻ Refresh Packages</>
            )}
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => { localStorage.removeItem("roamsync_packages"); loadPackages(); }}
          >
            ⟳ Re-seed Demo Data
          </button>
        </div>
      </div>

      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 16,
          marginBottom: 48,
        }}
      >
        <StatCard value={packages.length.toString()} label="Active Packages" accent="var(--cyan)" />
        <StatCard value={totalSlots.toString()} label="Slots Remaining" accent="var(--violet)" />
        <StatCard value="2,841" label="Bookings Today" accent="var(--emerald)" />
      </div>

      {/* Error banner */}
      {error && (
        <div
          style={{
            marginBottom: 28,
            padding: "14px 18px",
            background: "rgba(244,63,94,0.07)",
            border: "1px solid rgba(244,63,94,0.2)",
            borderRadius: "var(--radius-sm)",
            color: "var(--rose)",
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>⚠</span>
            <span>{error}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={loadPackages}>
            Retry
          </button>
        </div>
      )}

      {/* Section label */}
      {!loading && packages.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
          <p style={{
            fontSize: 12,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: "var(--text-muted)",
            fontFamily: "var(--font-display)",
          }}>
            {packages.length} Deals Available
          </p>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.05)" }} />
        </div>
      )}

      {/* Package grid */}
      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="skeleton"
              style={{
                height: 420,
                borderRadius: "var(--radius-lg)",
                animationDelay: `${i * 0.1}s`,
              }}
            />
          ))}
        </div>
      ) : packages.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "80px 24px",
            borderRadius: "var(--radius-lg)",
            border: "1px dashed rgba(255,255,255,0.08)",
            background: "rgba(255,255,255,0.02)",
          }}
        >
          <div style={{ fontSize: 52, marginBottom: 16 }}>🌍</div>
          <p style={{ color: "var(--text-secondary)", fontSize: 15 }}>No packages found.</p>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 6 }}>
            Click <strong style={{ color: "var(--cyan)" }}>Re-seed Demo Data</strong> to load packages.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
          {packages.map((pkg, i) => (
            <div
              key={pkg._id}
              style={{
                animation: `slideUp 0.4s cubic-bezier(0.16,1,0.3,1)`,
                animationDelay: `${i * 0.07}s`,
                animationFillMode: "both",
              }}
            >
              <PackageCard pkg={pkg} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
