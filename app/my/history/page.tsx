"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Grain } from "../../../components/ui";

type Upload = { file: string; added: number; skipped: number; at: number };
// "2 Dec 2026 · 9:14 pm" (Sydney time), like the design board
const when = (t: number) => {
  const tz = { timeZone: "Australia/Sydney" } as const;
  const date = new Intl.DateTimeFormat("en-GB", { ...tz, day: "numeric", month: "short", year: "numeric" }).format(t);
  const time = new Intl.DateTimeFormat("en-US", { ...tz, hour: "numeric", minute: "2-digit", hour12: true }).format(t).toLowerCase();
  return `${date} · ${time}`;
};

export default function HistoryPage() {
  const [uploads, setUploads] = useState<Upload[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  useEffect(() => {
    fetch("/api/upload", { cache: "no-store" }).then((r) => r.json()).then((d) => {
      setUploads(d.uploads);
      setTotal(d.total ?? 0);
    });
  }, []);
  return (
    <main className="screen">
      <Grain />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 14, padding: "30px 24px 0", minHeight: 0 }}>
        <div style={{ marginLeft: -10 }}>
          <Link href="/my" aria-label="Back to My" style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m15 6-6 6 6 6" /></svg>
          </Link>
        </div>
        <h1 className="big" style={{ fontSize: 26, marginTop: -4 }}>Upload history</h1>
        {/* Total words in the word bank */}
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: 0.6, color: "#5a4e48" }}>TOTAL WORDS</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#5a4e48" }}>{total ?? ""}</span>
        </div>
        <section className="no-shrink" style={{ flexGrow: 1, minHeight: 0, overflowY: "auto", scrollbarWidth: "none", display: "flex", flexDirection: "column", borderTop: "1.5px solid #E2D6C7", margin: "0 -24px", padding: "4px 24px calc(24px + env(safe-area-inset-bottom))" }}>
          {uploads?.length === 0 && <p style={{ color: "#5a4e48", fontSize: 14 }}>No uploads yet.</p>}
          {uploads?.map((u, i) => (
            <div key={u.at} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 0", borderTop: i ? "1.5px solid #E2D6C7" : undefined }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" style={{ flexShrink: 0, marginTop: 1 }} fill="none" stroke="#2B2523" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" />
                <path d="M14 3v5h5" />
              </svg>
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 15, fontWeight: 700, overflowWrap: "anywhere" }}>{u.file}</span>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{u.added} added{u.skipped ? ` · ${u.skipped} skipped` : ""}</span>
                <span style={{ fontSize: 13, color: "#5a4e48" }}>{when(u.at)}</span>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
