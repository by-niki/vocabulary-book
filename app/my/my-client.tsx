"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CrayonButton, EggLoader, GNB, Grain, Toast, useDelayedFlag } from "../../components/ui";
import { parseWordFile, downloadTemplate } from "../../lib/parse";

type Upload = { file: string; added: number; skipped: number; at: number };
type ToastState = { kind: "ok" | "error" | "info"; title: string; sub?: string } | null;

const shortDate = (t: number) => new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "short" }).format(t);
const divider = <div aria-hidden="true" style={{ height: 2, margin: "-4px 0", borderRadius: 2, background: "#E2D6C7" }} />;

export default function MyClient({ initial }: { initial: { uploads: Upload[]; perSet: number; profile: string } }) {
  const [uploads, setUploads] = useState<Upload[]>(initial.uploads);
  const [perSet, setPerSet] = useState<number | null>(initial.perSet);
  const [toast, setToast] = useState<ToastState>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Uploading: the egg loader replaces the drop box only if it takes a moment (design ⑨-a).
  const [pending, setPending] = useState<{ file: string; rows: number } | null>(null);
  const showUploading = useDelayedFlag(busy);

  function show(t: ToastState) {
    setToast(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4000);
  }

  async function handle(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    try {
      const rows = await parseWordFile(file);
      if (!rows.length) throw new Error("format");
      setPending({ file: file.name, rows: rows.length });
      const res = await fetch("/api/upload", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ file: file.name, rows }) });
      if (!res.ok) throw new Error("server");
      const { added, skipped } = await res.json();
      if (added === 0) {
        show({ kind: "info", title: "No new words added", sub: `All ${skipped} words are already in your list.` });
      } else {
        show({ kind: "ok", title: `${added} words added${skipped ? ` · ${skipped} skipped` : ""}` });
        setUploads((u) => [{ file: file.name, added, skipped, at: Date.now() }, ...u]);
      }
    } catch {
      show({ kind: "error", title: "Couldn’t read this file", sub: "Use an .xlsx or .csv with the template columns." });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function changePerSet(d: number) {
    if (perSet === null) return;
    const n = Math.max(5, Math.min(50, perSet + d));
    setPerSet(n);
    await fetch("/api/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ perSet: n }) });
  }

  const stepBtn: React.CSSProperties = { width: 36, height: 36, border: "2px solid #2B2523", borderRadius: 10, background: "none", fontSize: 18, fontWeight: 700, cursor: "pointer" };

  return (
    <main className="screen">
      <Grain />
      <div className="gnb-pad" style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 20, padding: "30px 24px 20px", minHeight: 0, overflowY: "auto" }}>
        <h1 className="big" style={{ fontSize: 26 }}>My</h1>

        <section
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            handle(e.dataTransfer.files[0]);
          }}
          style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "22px 20px", textAlign: "center" }}
        >
          <svg aria-hidden="true" style={{ position: "absolute", left: 1, top: 1, width: "calc(100% - 2px)", height: "calc(100% - 2px)", overflow: "visible" }}>
            <rect width="100%" height="100%" rx="18" fill={drag ? "#EDE2D5" : "#F4EDE4"} stroke={drag ? "#2B2523" : "#BFAA92"} strokeWidth="2" strokeDasharray="9 7" filter="url(#crayonBtn)" />
          </svg>
          {showUploading ? (
            <>
              <h2 style={{ position: "relative", order: 1, margin: 0, fontFamily: "var(--serif)", fontSize: 20, fontWeight: 800 }}>Adding your words…</h2>
              <p style={{ position: "relative", order: 2, margin: 0, fontSize: 14, lineHeight: 1.45, color: "#5a4e48", overflowWrap: "anywhere" }}>
                {pending ? `${pending.file} · ${pending.rows} ${pending.rows === 1 ? "row" : "rows"}` : "Reading your file"}
              </p>
              <div style={{ position: "relative", order: 0 }}>
                <EggLoader size={46} label="Adding your words" />
              </div>
            </>
          ) : (
            <>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" style={{ position: "relative" }} fill="none" stroke="#2B2523" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 15V4" />
                <path d="m7 9 5-5 5 5" />
                <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
              </svg>
              <h2 style={{ position: "relative", margin: 0, fontFamily: "var(--serif)", fontSize: 20, fontWeight: 800 }}>Upload new words</h2>
              <p style={{ position: "relative", margin: 0, fontSize: 14, lineHeight: 1.45, color: "#5a4e48" }}>
                Drop an .xlsx or .csv file here.
                <br />
                Easiest on a laptop.
              </p>
            </>
          )}
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="sr-only" id="file" onChange={(e) => handle(e.target.files?.[0])} />
          <div style={{ marginTop: 4, display: showUploading ? "none" : undefined }}>
            <CrayonButton fill="#DDA5AC" shadow={false} onClick={() => fileRef.current?.click()} disabled={busy} style={{ height: 48, fontSize: 18, padding: "0 22px", width: "auto" }}>
              {busy ? "Uploading…" : "Choose file"}
            </CrayonButton>
          </div>
        </section>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 48 }}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>File format</h2>
          <button type="button" onClick={downloadTemplate} style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 44, fontSize: 14, fontWeight: 700, background: "none", border: "none", textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", padding: 0 }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4v11" />
              <path d="m7 10 5 5 5-5" />
              <path d="M5 20h14" />
            </svg>
            Download template
          </button>
        </div>
        {divider}
        <Link href="/my/history" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 48, textDecoration: "none" }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Upload history</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#5a4e48" }}>
            {uploads[0] ? `Last · ${shortDate(uploads[0].at)}` : "None yet"}
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#5a4e48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
          </span>
        </Link>
        {divider}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 48 }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Words per set</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button type="button" aria-label="Fewer words per set" style={stepBtn} onClick={() => changePerSet(-5)}>−</button>
            <span style={{ minWidth: 32, textAlign: "center", fontFamily: "var(--serif)", fontSize: 18, fontWeight: 800 }}>{perSet ?? "–"}</span>
            <button type="button" aria-label="More words per set" style={stepBtn} onClick={() => changePerSet(5)}>+</button>
          </div>
        </div>
        {divider}
        <Link href="/profiles" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 48, textDecoration: "none" }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Profile</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#5a4e48" }}>
            {initial.profile} · Switch
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#5a4e48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
          </span>
        </Link>
      </div>
      {toast && <Toast kind={toast.kind} title={toast.title} sub={toast.sub} />}
      <GNB />
    </main>
  );
}
