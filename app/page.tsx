"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bird, CrayonButton, GNB, Grain } from "../components/ui";
import { STAGES } from "../lib/stages";
import type { BirdKey } from "../lib/birds";

type Home = { state: "empty" | "caughtup" | "next" | "resume" | "finished"; date: string; total?: number; left?: number };

function pickTwo(): [BirdKey, BirdKey] {
  const pool = [...STAGES];
  const a = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const b = pool[Math.floor(Math.random() * pool.length)];
  return [a, b];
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
        if (d.state === "finished") router.replace("/study");
        else setData(d);
      });
  }, [router]);

  const sleeping = data?.state === "caughtup";
  const [left, right] = data?.state === "empty" ? (["egg", null] as const) : birds;

  return (
    <main className="screen">
      <Grain />
      <div className="gnb-pad-24" style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "30px 24px 24px", minHeight: 0 }}>
        <span className="big" style={{ fontSize: 26 }}>{data?.date ?? " "}</span>

        <div className={`lane${sleeping ? " still" : ""}`} style={{ height: 150, margin: "28px -24px 0" }}>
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

        {data && (
          <>
            <div style={{ marginTop: 38, display: "flex", flexDirection: "column", gap: 6 }}>
              {data.state === "empty" && (
                <>
                  <span className="label">GET STARTED</span>
                  <h1 className="big" style={{ fontSize: 44 }}>No words yet</h1>
                </>
              )}
              {data.state === "caughtup" && (
                <>
                  <span className="label">TODAY</span>
                  <h1 className="big" style={{ fontSize: 40 }}>All caught up</h1>
                  <p style={{ margin: "4px 0 0", fontSize: 15, lineHeight: 1.5, color: "#5a4e48" }}>Come back tomorrow</p>
                </>
              )}
              {data.state === "next" && (
                <>
                  <span className="label">NEXT SET</span>
                  <h1 className="big" style={{ fontSize: 44 }}>{data.total} words</h1>
                </>
              )}
              {data.state === "resume" && (
                <>
                  <span className="label">CURRENT SET</span>
                  <h1 className="big" style={{ fontSize: 44 }}>{data.left} words left</h1>
                </>
              )}
            </div>
            <div style={{ marginTop: 24 }}>
              {data.state === "empty" && (
                <CrayonButton href="/my" fill="#DDA5AC" large>Add words</CrayonButton>
              )}
              {data.state === "caughtup" && (
                <CrayonButton href="/my" shadow={false}>Add new words</CrayonButton>
              )}
              {data.state === "next" && (
                <CrayonButton href="/study" fill="#DDA5AC" large>Start studying</CrayonButton>
              )}
              {data.state === "resume" && (
                <CrayonButton href="/study" fill="#DDA5AC" large>Resume studying</CrayonButton>
              )}
            </div>
          </>
        )}
      </div>
      <GNB />
    </main>
  );
}
