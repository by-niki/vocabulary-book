"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bird, CrayonButton, GNB, Grain } from "../components/ui";
import { STAGES } from "../lib/stages";
import type { BirdKey } from "../lib/birds";

type DirHome = { state: "caughtup" | "next" | "resume" | "finished"; total?: number; left?: number };
type Home =
  | { state: "empty"; date: string }
  | { state: "ready"; date: string; enko: DirHome; koen: DirHome };

function pickTwo(): [BirdKey, BirdKey] {
  const pool = [...STAGES];
  const a = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const b = pool[Math.floor(Math.random() * pool.length)];
  return [a, b];
}

/** English → Korean: the main block (design ⑧ C-3c). */
function WordPractice({ h }: { h: DirHome }) {
  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span className="label">ENGLISH TO KOREAN</span>
        <h1 className="big" style={{ fontSize: 32, lineHeight: 1.1 }}>Word practice</h1>
        {h.state === "resume" && (
          <span style={{ fontSize: 14, fontWeight: 600, color: "#5a4e48" }}>
            {(h.total ?? 0) - (h.left ?? 0)} of {h.total} done
          </span>
        )}
      </div>
      <div style={{ marginTop: 24 }}>
        {h.state === "caughtup" ? (
          <div style={{ height: 64, boxSizing: "border-box", borderRadius: 16, border: "2px dashed #BFAA92", display: "flex", alignItems: "center", justifyContent: "center", color: "#5a4e48", fontSize: 15, fontWeight: 700 }}>
            All caught up · back tomorrow
          </div>
        ) : (
          <CrayonButton href="/study?dir=enko" fill="#DDA5AC" large>
            {h.state === "resume" ? `Resume · ${h.left} left` : `Start · ${h.total} words`}
          </CrayonButton>
        )}
      </div>
    </>
  );
}

/** Korean → English: the secondary row. */
function MeaningPractice({ h }: { h: DirHome }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        <span className="label">KOREAN TO ENGLISH</span>
        <h2 className="big" style={{ fontSize: 22, lineHeight: 1.1 }}>Meaning practice</h2>
      </div>
      <div style={{ flexShrink: 0 }}>
        {h.state === "caughtup" ? (
          <span style={{ display: "inline-flex", alignItems: "center", height: 44, padding: "0 4px", fontSize: 14, fontWeight: 700, color: "#5a4e48" }}>Done today</span>
        ) : (
          <CrayonButton href="/study?dir=koen" shadow={false} style={{ width: "auto", height: 44, padding: "0 16px", fontSize: 16 }}>
            {h.state === "resume" ? `Resume · ${h.left}` : `Start · ${h.total}`}
          </CrayonButton>
        )}
      </div>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [data, setData] = useState<Home | null>(null);
  const [birds, setBirds] = useState<[BirdKey, BirdKey]>(["egg", "ibis"]);

  useEffect(() => {
    setBirds(pickTwo());
    fetch("/api/home", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: Home) => {
        // A finished set that was never closed goes straight to its summary.
        if (d.state === "ready") {
          if (d.enko.state === "finished") return router.replace("/study?dir=enko");
          if (d.koen.state === "finished") return router.replace("/study?dir=koen");
        }
        setData(d);
      });
  }, [router]);

  const empty = data?.state === "empty";
  const sleeping = data?.state === "ready" && data.enko.state === "caughtup" && data.koen.state === "caughtup";
  const [left, right] = empty ? (["egg", null] as const) : birds;

  const lane = (
    <div className={`lane${sleeping ? " still" : ""}`} style={{ height: 150, margin: empty ? "28px -24px 0" : "auto -24px 0", flexShrink: 0 }}>
      {right ? (
        <>
          <div className="walker" style={{ left: left === "egg" ? 92 : 56 }}>
            <Bird kind={left} flip width={left === "egg" ? 80 : 120} />
          </div>
          <div className={`walker${sleeping ? "" : " pace"}`} style={{ right: 70 }}>
            <Bird kind={right} width={right === "egg" ? 80 : 120} />
          </div>
        </>
      ) : (
        <div className="walker" style={{ left: "50%", marginLeft: -40 }}>
          <Bird kind="egg" width={80} />
        </div>
      )}
      {sleeping && (
        <>
          <span aria-hidden="true" style={{ position: "absolute", left: 150, top: 34, fontFamily: "var(--serif)", fontSize: 22, fontWeight: 800, color: "#5a4e48", animation: "zz 2.4s ease-out infinite" }}>z</span>
          <span aria-hidden="true" style={{ position: "absolute", right: 110, top: 24, fontFamily: "var(--serif)", fontSize: 18, fontWeight: 800, color: "#5a4e48", animation: "zz 2.4s ease-out 1.2s infinite" }}>z</span>
        </>
      )}
    </div>
  );

  return (
    <main className="screen">
      <Grain />
      <div className="gnb-pad-24" style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "30px 24px 24px", minHeight: 0, overflowY: "auto" }}>
        <span className="big" style={{ fontSize: 26, flexShrink: 0 }}>{data?.date ?? " "}</span>

        {(!data || data.state === "empty") && lane}

        {data?.state === "empty" && (
          <>
            <div style={{ marginTop: 38, display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="label">GET STARTED</span>
              <h1 className="big" style={{ fontSize: 44 }}>No words yet</h1>
            </div>
            <div style={{ marginTop: 24 }}>
              <CrayonButton href="/my" fill="#DDA5AC" large>Add words</CrayonButton>
            </div>
          </>
        )}

        {data?.state === "ready" && (
          <>
            {/* Birds, the main block and the secondary row sit together, a little above centre */}
            {lane}
            <div style={{ marginTop: 28, flexShrink: 0 }}>
              <WordPractice h={data.enko} />
            </div>
            <div aria-hidden="true" style={{ height: 2, margin: "32px 0 0", borderRadius: 2, background: "#E2D6C7", flexShrink: 0 }} />
            <div style={{ marginTop: 20, marginBottom: "auto", flexShrink: 0 }}>
              <MeaningPractice h={data.koen} />
            </div>
            <div aria-hidden="true" style={{ height: 40, flexShrink: 0 }} />
          </>
        )}
      </div>
      <GNB />
    </main>
  );
}
