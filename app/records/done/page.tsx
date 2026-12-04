"use client";

import { useState } from "react";
import { Grain, Toast } from "../../../components/ui";
import { BackHeader, EmptyState, SearchBox, StudyAgain, WordRow, matches, useRecords, useRequeue } from "../../../components/records";

export default function DoneListPage() {
  const [data, setData] = useRecords();
  const [q, setQ] = useState("");
  const { add, undo, toastOpen } = useRequeue(setData);
  const list = data?.done.filter((d) => matches(q, d)) ?? [];
  return (
    <main className="screen">
      <Grain />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 14, padding: "30px 24px 0", minHeight: 0 }}>
        <BackHeader href="/records" title="Done" count={data?.done.filter((d) => !d.added).length ?? 0} />
        <SearchBox id="searchDone" label="Search done words" value={q} onChange={setQ} />
        <section className="no-shrink" aria-label="Done words" style={{ flexGrow: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", margin: "0 -24px", padding: "4px 24px calc(24px + env(safe-area-inset-bottom))", borderTop: "1.5px solid #E2D6C7" }}>
          {data && list.length === 0 &&
            (q ? <EmptyState title="No matches" text={`Nothing in Done for “${q.trim()}”.`} /> : <EmptyState title="Nothing done yet" text="Get a word right and it lands here." />)}
          {list.map((d, i) => (
            <WordRow key={d.id} word={d.word} meaning={d.meaning} first={i === 0} right={<StudyAgain added={d.added} onClick={() => add(d.id)} />} />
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
