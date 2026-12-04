"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { BIRDS, type BirdKey } from "../lib/birds";

export type Dir = "enko" | "koen";
export type DoneItem = { id: string; dir: Dir; word: string; meaning: string; level: string | null; at: number; added: boolean };
export type ReviewItem = { id: string; dir: Dir; word: string; meaning: string; pass: number; at: number };
export type Records = { done: DoneItem[]; review: ReviewItem[]; byLevel: Record<Dir, Record<string, number>>; byBird: Record<string, number> };
/** The same word can be done in both directions, so rows are keyed by direction + id. */
export const rowKey = (x: { id: string; dir: Dir }) => `${x.dir}:${x.id}`;

/** Records come pre-filled from the server page; fetch only if none were passed. */
export function useRecords(initial?: Records) {
  const [data, setData] = useState<Records | null>(initial ?? null);
  useEffect(() => {
    if (initial) return;
    fetch("/api/records", { cache: "no-store" }).then((r) => r.json()).then(setData);
  }, [initial]);
  return [data, setData] as const;
}

/** Study again → "Added" + toast with Undo. Returns the row action and the toast element. */
export function useRequeue(setData: (f: (d: Records | null) => Records | null) => void) {
  const [last, setLast] = useState<{ id: string; dir: Dir } | null>(null);
  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), 4000);
    return () => clearTimeout(t);
  }, [last]);
  // Study again / Undo only touch the direction of the row's tag.
  const mark = (t: { id: string; dir: Dir }, added: boolean) =>
    setData((d) => (d ? { ...d, done: d.done.map((x) => (rowKey(x) === rowKey(t) ? { ...x, added } : x)) } : d));
  async function add(t: { id: string; dir: Dir }) {
    mark(t, true);
    setLast({ id: t.id, dir: t.dir });
    await fetch("/api/records/requeue", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: t.id, dir: t.dir }) });
  }
  async function undo() {
    if (!last) return;
    const t = last;
    mark(t, false);
    setLast(null);
    await fetch("/api/records/requeue", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: t.id, dir: t.dir, undo: true }) });
  }
  return { add, undo, toastOpen: !!last };
}

/** Direction tag: EN = English→Korean, KO = Korean→English. */
export function DirTag({ dir }: { dir: Dir }) {
  const en = dir === "enko";
  return (
    <span
      aria-label={en ? "English to Korean" : "Korean to English"}
      style={{ flexShrink: 0, fontSize: 11, fontWeight: 700, letterSpacing: 0.3, lineHeight: 1, padding: "4px 7px", borderRadius: 6, minWidth: 18, textAlign: "center", background: en ? "#D9C8B4" : "#E2D6C7", color: en ? "#2B2523" : "#5a4e48" }}
    >
      {en ? "EN" : "KO"}
    </span>
  );
}

export function WordRow({ word, meaning, dir, first, right }: { word: string; meaning: string; dir?: Dir; first?: boolean; right: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", minHeight: 44, borderTop: first ? undefined : "1.5px solid #E2D6C7" }}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <span lang="en" style={{ fontFamily: "var(--serif)", fontSize: 19, fontWeight: 800, overflowWrap: "anywhere" }}>{word}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, color: "#5a4e48", minWidth: 0 }}>
          {dir && <DirTag dir={dir} />}
          <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{meaning}</span>
        </span>
      </div>
      {right}
    </div>
  );
}

export function StudyAgain({ added, onClick }: { added: boolean; onClick: () => void }) {
  if (added)
    return (
      <span style={{ minHeight: 44, display: "inline-flex", alignItems: "center", gap: 4, padding: "0 12px", color: "#6E9A5F", fontSize: 13, fontWeight: 700 }}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        Added
      </span>
    );
  return (
    <button type="button" onClick={onClick} style={{ minHeight: 44, padding: "0 12px", border: "none", background: "none", fontSize: 13, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", flexShrink: 0 }}>
      Study again
    </button>
  );
}

export function PassChip({ pass }: { pass: number }) {
  return <span style={{ fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 999, background: "#D9C8B4", flexShrink: 0 }}>Pass {pass}</span>;
}

export function SectionHead({ title, count }: { title: string; count?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 }}>
      <h2 className="label" style={{ margin: 0 }}>{title}</h2>
      {count !== undefined && <span style={{ fontSize: 13, fontWeight: 700, color: "#5a4e48" }}>{count}</span>}
    </div>
  );
}

const CROP: Record<string, string> = {
  egg: "0 0 100 110",
  ibis: "0 2 80 80",
  cockatoo: "14 -2 94 94",
  gull: "14 14 78 78",
  magpie: "10 14 80 80",
  kookaburra: "4 10 90 90",
};
export function BirdFace({ kind, size = 64 }: { kind: BirdKey; size?: number }) {
  const inner = size - 4;
  return (
    <span aria-hidden="true" className="still" style={{ width: size, height: size, flexShrink: 0, borderRadius: 999, border: "2px dashed #BFAA92", background: "#F4EDE4", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <svg
        viewBox={CROP[kind]}
        style={kind === "egg" ? { width: inner * 0.6, height: inner * 0.66 } : { width: inner, height: inner }}
        dangerouslySetInnerHTML={{ __html: `<g filter="url(#crayon)">${BIRDS[kind].inner}</g>` }}
      />
    </span>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: "24px 0 40px", textAlign: "center" }}>
      <svg aria-hidden="true" viewBox="0 0 100 110" width="64" height="70">
        <g filter="url(#crayon)">
          <ellipse cx="50" cy="60" rx="34" ry="44" fill="#f7f0e7" stroke="#2B2523" strokeWidth="3" />
          <circle cx="38" cy="44" r="5" fill="#E0B5BA" />
          <circle cx="62" cy="74" r="6" fill="#E0B5BA" />
          <circle cx="56" cy="34" r="3" fill="#6E9A5F" />
          <path d="M38 60 q4 -3 8 0" stroke="#2B2523" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M54 60 q4 -3 8 0" stroke="#2B2523" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <line x1="42" y1="102" x2="38" y2="109" stroke="#2B2523" strokeWidth="3" strokeLinecap="round" />
          <line x1="58" y1="102" x2="62" y2="109" stroke="#2B2523" strokeWidth="3" strokeLinecap="round" />
        </g>
      </svg>
      <span style={{ marginTop: 6, fontFamily: "var(--serif)", fontSize: 22, fontWeight: 900 }}>{title}</span>
      <p style={{ margin: 0, maxWidth: 260, fontSize: 14, lineHeight: 1.5, color: "#5a4e48" }}>{text}</p>
    </div>
  );
}

export function BackHeader({ href, title, count }: { href: string; title: string; count: number }) {
  return (
    <>
      <div style={{ marginLeft: -10 }}>
        <Link href={href} aria-label="Back to Records" style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m15 6-6 6 6 6" /></svg>
        </Link>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: -4 }}>
        <h1 className="big" style={{ fontSize: 26 }}>{title}</h1>
        <span aria-label={`${count} words`} style={{ fontSize: 15, fontWeight: 700, color: "#5a4e48" }}>{count}</span>
      </div>
    </>
  );
}

export function SearchBox({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ position: "relative" }}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{ position: "absolute", left: 16, top: 15 }} fill="none" stroke="#5a4e48" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </svg>
      <input
        id={id}
        type="search"
        placeholder="Search words or meanings"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="search-input"
        style={{ width: "100%", height: 50, border: "2px solid #2B2523", borderRadius: 999, background: "#f7f0e7", padding: "0 18px 0 46px", fontSize: 16 }}
      />
    </div>
  );
}

export type DirFilter = "all" | Dir;
/** All / EN→KO / KO→EN chips on the See all lists. */
export function DirFilterChips({ value, onChange }: { value: DirFilter; onChange: (v: DirFilter) => void }) {
  const chip = (v: DirFilter, text: string) => {
    const on = value === v;
    return (
      <button
        key={v}
        type="button"
        aria-pressed={on}
        onClick={() => onChange(v)}
        style={{ height: 36, padding: "0 14px", border: `2px solid ${on ? "#2B2523" : "#BFAA92"}`, borderRadius: 999, background: on ? "#2B2523" : "none", color: on ? "#f7f0e7" : "#2B2523", fontSize: 13, fontWeight: on ? 700 : 600, cursor: "pointer" }}
      >
        {text}
      </button>
    );
  };
  return (
    <div role="group" aria-label="Filter by direction" style={{ display: "flex", gap: 8, flexShrink: 0 }}>
      {chip("all", "All")}
      {chip("enko", "EN→KO")}
      {chip("koen", "KO→EN")}
    </div>
  );
}

export function matches(q: string, w: { word: string; meaning: string }) {
  const s = q.trim().toLowerCase();
  return !s || w.word.toLowerCase().includes(s) || w.meaning.toLowerCase().includes(s);
}
