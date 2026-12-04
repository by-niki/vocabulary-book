"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CrayonButton, GNB, Grain, Toast } from "../../components/ui";
import { BirdFace, EmptyState, PassChip, SectionHead, StudyAgain, WordRow, useRecords, useRequeue, type Records } from "../../components/records";
import type { BirdKey } from "../../lib/birds";

const BIRD_NAMES: Record<string, string> = { ibis: "Bin chicken", cockatoo: "Cockatoo", gull: "Gull", magpie: "Magpie", kookaburra: "Kookaburra" };

function LevelChart({ byLevel }: { byLevel: Record<string, number> }) {
  const levels = ["A2", "B1", "B2", "C1", "C2"];
  if (byLevel.A1) levels.unshift("A1");
  const max = Math.max(1, ...levels.map((l) => byLevel[l] ?? 0));
  const label = `Words done by level: ${levels.map((l) => `${l} ${byLevel[l] ?? 0}`).join(", ")}`;
  return (
    <div role="img" aria-label={label} style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${levels.length}, minmax(0, 1fr))`, alignItems: "end", padding: "0 4px" }}>
        {levels.map((l) => {
          const n = byLevel[l] ?? 0;
          const h = n ? Math.max(6, Math.round((n / max) * 94)) : 0;
          return (
            <div key={l} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: 6, height: 116 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{n}</span>
              {h > 0 && (
                <svg aria-hidden="true" width="36" height={h} style={{ overflow: "visible" }}>
                  {/* Open at the bottom like the design: no stroke along the base */}
                  <path d={`M1 ${h} V${Math.min(8, h)} Q1 1 8 1 H28 Q35 1 35 ${Math.min(8, h)} V${h}`} fill="#6E9A5F" stroke="#2B2523" strokeWidth="2" strokeLinejoin="round" filter="url(#crayonBtn)" />
                </svg>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${levels.length}, minmax(0, 1fr))`, padding: "6px 4px 0" }}>
        {levels.map((l) => (
          <span key={l} style={{ fontSize: 13, fontWeight: 700, textAlign: "center" }}>{l}</span>
        ))}
      </div>
    </div>
  );
}

function BirdGuide({ onClose }: { onClose: () => void }) {
  const rows: [BirdKey, string, string, string][] = [
    ["egg", "Egg", "New word", "Hasn’t hatched yet. Fresh and harmless."],
    ["ibis", "Bin chicken", "Missed 1–2 times", "Digging through your answers. Not worried at all."],
    ["cockatoo", "Cockatoo", "Missed 3–4 times", "Getting loud about it. Very loud."],
    ["gull", "Gull", "Missed 5–6 times", "Circling this word like a hot chip."],
    ["magpie", "Magpie", "Missed 7–8 times", "Swooping season. Helmet on."],
    ["kookaburra", "Kookaburra", "Missed 9+ times", "Laughing at you. Honestly, fair."],
  ];
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="guideTitle" style={{ background: "#F4EDE4", border: "3px solid #2B2523", borderBottom: "none", gap: 8, maxHeight: "92%", overflowY: "auto" }}>
        <span className="grip" aria-hidden="true" />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
          <h2 id="guideTitle" className="big" style={{ fontSize: 24 }}>What the birds mean</h2>
          <button type="button" aria-label="Close" onClick={onClose} style={{ width: 44, height: 44, marginRight: -10, display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "none", padding: 0, cursor: "pointer" }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M6 6 L18 18" /><path d="M18 6 L6 18" /></svg>
          </button>
        </div>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "#5a4e48" }}>Each time you miss a word, a wilder bird takes it over.</p>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 4 }}>
          {rows.map(([k, name, when, text], i) => (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 0", borderTop: i ? "1.5px solid #E2D6C7" : undefined }}>
              <BirdFace kind={k} size={44} />
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>
                  {name} <span style={{ fontWeight: 500, color: "#5a4e48" }}>· {when}</span>
                </span>
                <span style={{ fontSize: 13, lineHeight: 1.4, color: "#5a4e48" }}>{text}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function DoneTab({ data, setData }: { data: Records; setData: (f: (d: Records | null) => Records | null) => void }) {
  const { add, undo, toastOpen } = useRequeue(setData);
  if (data.done.length === 0) return <EmptyState title="Nothing done yet" text="Get a word right and it lands here." />;
  const total = data.done.filter((d) => !d.added).length;
  return (
    <>
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <h2 className="label" style={{ margin: 0 }}>BY LEVEL</h2>
        <LevelChart byLevel={data.byLevel} />
      </section>
      <div aria-hidden="true" style={{ height: 2, margin: "8px 0 24px", borderRadius: 2, background: "#E2D6C7", flexShrink: 0 }} />
      <section style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <SectionHead title="RECENTLY DONE" count={total} />
        {data.done.slice(0, 4).map((d, i) => (
          <WordRow key={d.id} word={d.word} meaning={d.meaning} first={i === 0} right={<StudyAgain added={d.added} onClick={() => add(d.id)} />} />
        ))}
        <div style={{ marginTop: 8 }}>
          <CrayonButton href="/records/done" shadow={false} style={{ height: 52, fontSize: 18 }}>See all</CrayonButton>
        </div>
      </section>
      {toastOpen && (
        <Toast
          title="Added to your next set"
          action={
            <button type="button" onClick={undo} style={{ minHeight: 44, margin: "-12px -6px -12px 0", padding: "0 10px", border: "none", background: "none", color: "#E0B5BA", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
              Undo
            </button>
          }
        />
      )}
    </>
  );
}

function ReviewTab({ data }: { data: Records }) {
  const [guide, setGuide] = useState(false);
  if (data.review.length === 0) return <EmptyState title="Nothing to review" text="Words you miss show up here, each with its bird." />;
  const bird = (k: string) => (
    <div key={k} style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: 76 }}>
      <BirdFace kind={k as BirdKey} />
      <span style={{ position: "absolute", top: -4, right: 2, minWidth: 24, height: 24, padding: "0 6px", borderRadius: 999, background: "#2B2523", color: "#EDE2D5", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {data.byBird[k] ?? 0}
      </span>
      <span style={{ fontSize: 12, fontWeight: 400, color: "#5a4e48" }}>{BIRD_NAMES[k]}</span>
    </div>
  );
  return (
    <>
      <section aria-label="In review by bird" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 className="label" style={{ margin: 0 }}>BY BIRD</h2>
          <button type="button" aria-label="What do the birds mean?" onClick={() => setGuide(true)} style={{ width: 44, height: 44, margin: "-12px -12px -12px 0", display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "none", color: "#5a4e48", cursor: "pointer", padding: 0 }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.6-2.7 2.6" /><circle cx="12" cy="17" r="0.6" fill="currentColor" /></svg>
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 24 }}>{["ibis", "cockatoo"].map(bird)}</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 24 }}>{["gull", "magpie", "kookaburra"].map(bird)}</div>
        </div>
      </section>
      <div aria-hidden="true" style={{ height: 2, margin: "8px 0 24px", borderRadius: 2, background: "#E2D6C7", flexShrink: 0 }} />
      <section style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <SectionHead title="RECENTLY MISSED" count={data.review.length} />
        {data.review.slice(0, 3).map((r, i) => (
          <WordRow key={r.id} word={r.word} meaning={r.meaning} first={i === 0} right={<PassChip pass={r.pass} />} />
        ))}
        <div style={{ marginTop: 8 }}>
          <CrayonButton href="/records/review" shadow={false} style={{ height: 52, fontSize: 18 }}>See all</CrayonButton>
        </div>
      </section>
      {guide && <BirdGuide onClose={() => setGuide(false)} />}
    </>
  );
}

function RecordsInner() {
  const router = useRouter();
  const tab = useSearchParams().get("tab") === "review" ? "review" : "done";
  const [data, setData] = useRecords();
  const seg = (key: "done" | "review", text: string) => (
    <button
      type="button"
      aria-pressed={tab === key}
      onClick={() => router.replace(key === "done" ? "/records" : "/records?tab=review")}
      style={{ height: 40, border: "none", borderRadius: 11, background: tab === key ? "#f7f0e7" : "none", color: tab === key ? "#2B2523" : "#5a4e48", fontSize: 14, fontWeight: tab === key ? 700 : 600, cursor: "pointer" }}
    >
      {text}
    </button>
  );
  return (
    <main className="screen">
      <Grain />
      <div className="gnb-pad" style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 16, padding: "30px 24px 20px", minHeight: 0, overflowY: "auto" }}>
        <h1 className="big" style={{ fontSize: 26 }}>Records</h1>
        <div role="group" aria-label="Record type" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 4, padding: 4, borderRadius: 14, background: "#D9C8B4", flexShrink: 0 }}>
          {seg("done", "Done")}
          {seg("review", "In review")}
        </div>
        {data && (tab === "done" ? <DoneTab data={data} setData={setData} /> : <ReviewTab data={data} />)}
      </div>
      <GNB />
    </main>
  );
}

export default function RecordsPage() {
  return (
    <Suspense>
      <RecordsInner />
    </Suspense>
  );
}
