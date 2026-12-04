"use client";

import { useState } from "react";
import { Grain } from "../../../components/ui";
import { BackHeader, EmptyState, PassChip, SearchBox, WordRow, matches, useRecords } from "../../../components/records";

export default function ReviewListPage() {
  const [data] = useRecords();
  const [q, setQ] = useState("");
  const list = data?.review.filter((r) => matches(q, r)) ?? [];
  return (
    <main className="screen">
      <Grain />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 14, padding: "30px 24px 0", minHeight: 0 }}>
        <BackHeader href="/records?tab=review" title="In review" count={data?.review.length ?? 0} />
        <SearchBox id="searchReview" label="Search words in review" value={q} onChange={setQ} />
        <section className="no-shrink" aria-label="Words in review" style={{ flexGrow: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", margin: "0 -24px", padding: "4px 24px calc(24px + env(safe-area-inset-bottom))", borderTop: "1.5px solid #E2D6C7" }}>
          {data && list.length === 0 &&
            (q ? <EmptyState title="No matches" text={`Nothing in review for “${q.trim()}”.`} /> : <EmptyState title="Nothing to review" text="Words you miss show up here, each with its bird." />)}
          {list.map((r, i) => (
            <WordRow key={r.id} word={r.word} meaning={r.meaning} first={i === 0} right={<PassChip pass={r.pass} />} />
          ))}
        </section>
      </div>
    </main>
  );
}
