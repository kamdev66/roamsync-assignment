import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import ToastProvider from "@/components/ToastProvider";

export const metadata: Metadata = {
  title: "RoamSync — Lightning-Deal Travel Engine",
  description: "Flash-allocated, hyper-discounted vacation packages with AI itinerary generation.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        {/* Ambient background blobs */}
        <div style={{
          position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: "-15%", left: "-10%",
            width: 700, height: 700,
            background: "radial-gradient(circle, rgba(108,99,255,0.07) 0%, transparent 65%)",
            borderRadius: "50%",
          }} />
          <div style={{
            position: "absolute", bottom: "-20%", right: "-10%",
            width: 600, height: 600,
            background: "radial-gradient(circle, rgba(0,245,212,0.05) 0%, transparent 65%)",
            borderRadius: "50%",
          }} />
        </div>

        <div style={{ position: "relative", zIndex: 1 }}>
          <Navbar />
          <main style={{ maxWidth: 1240, margin: "0 auto", padding: "40px 28px" }}>
            {children}
          </main>
        </div>
        <ToastProvider />
      </body>
    </html>
  );
}