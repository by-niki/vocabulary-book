"use client";

import { useState } from "react";
import { Grain, Toast } from "../../../components/ui";
import { BackHeader, DirFilterChips, EmptyState, SearchBox, StudyAgain, WordRow, matches, rowKey, useRecords, useRequeue, type DirFilter , type Records } from "../../../components/records";

export default function DoneListPage({ initial }: { initial: Records }) {
  const [data, setData] = useRecords(initial);
  const [q, setQ] = useState("");
  const [f, setF] = useState<DirFilter>("all");
  const { add, undo, toastOpen } = useRequeue(setData);
  const list = data?.done.filter((d) => (f === "all" || d.dir === f) && matches(q, d)) ?? [];
  return (
    <main className="screen">
      <Grain />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 14, padding: "30px 24px 0", minHeight: 0 }}>
        <BackHeader href="/records" title="Done" count={data?.done.filter((d) => !d.added).length ?? 0} />
        <SearchBox id="searchDone" label="Search done words" value={q} onChange={setQ} />
        <DirFilterChips value={f} onChange={setF} />
        <section className="no-shrink" aria-label="Done words" style={{ flexGrow: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", margin: "0 -24px", padding: "4px 24px calc(24px + env(safe-area-inset-bottom))", borderTop: "1.5px solid #E2D6C7" }}>
          {data && list.length === 0 &&
            (q || f !== "all" ? <EmptyState title="No matches" text={q ? `Nothing in Done for “${q.trim()}”.` : "Nothing done in this direction yet."} /> : <EmptyState title="Nothing done yet" text="Get a word right and it lands here." />)}
          {list.map((d, i) => (
            <WordRow key={rowKey(d)} word={d.word} meaning={d.meaning} dir={d.dir} first={i === 0} right={<StudyAgain added={d.added} onClick={() => add(d)} />} />
          ))}
        </section>
      </div>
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
    </main>
  );
}
