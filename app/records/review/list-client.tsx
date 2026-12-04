"use client";

import { useState } from "react";
import { Grain } from "../../../components/ui";
import { BackHeader, DirFilterChips, EmptyState, PassChip, SearchBox, WordRow, matches, rowKey, useRecords, type DirFilter , type Records } from "../../../components/records";

export default function ReviewListPage({ initial }: { initial: Records }) {
  const [data] = useRecords(initial);
  const [q, setQ] = useState("");
  const [f, setF] = useState<DirFilter>("all");
  const list = data?.review.filter((r) => (f === "all" || r.dir === f) && matches(q, r)) ?? [];
  return (
    <main className="screen">
      <Grain />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 14, padding: "30px 24px 0", minHeight: 0 }}>
        <BackHeader href="/records?tab=review" title="In review" count={data?.review.length ?? 0} />
        <SearchBox id="searchReview" label="Search words in review" value={q} onChange={setQ} />
        <DirFilterChips value={f} onChange={setF} />
        <section className="no-shrink" aria-label="Words in review" style={{ flexGrow: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", margin: "0 -24px", padding: "4px 24px calc(24px + env(safe-area-inset-bottom))", borderTop: "1.5px solid #E2D6C7" }}>
          {data && list.length === 0 &&
            (q || f !== "all" ? <EmptyState title="No matches" text={q ? `Nothing in review for “${q.trim()}”.` : "Nothing to review in this direction."} /> : <EmptyState title="Nothing to review" text="Words you miss show up here, each with its bird." />)}
          {list.map((r, i) => (
            <WordRow key={rowKey(r)} word={r.word} meaning={r.meaning} dir={r.dir} first={i === 0} right={<PassChip pass={r.pass} />} />
          ))}
        </section>
      </div>
    </main>
  );
}
