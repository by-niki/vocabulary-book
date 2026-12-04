"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bird, CrayonButton, EggLoader, Frame, Grain, useDelayedFlag } from "../../components/ui";
import type { StudyView } from "../../lib/views";
import type { BirdKey } from "../../lib/birds";

type Dir = "enko" | "koen";
type StudyState = StudyView;
type Result = {
  correct: boolean;
  answer: string;
  word: string;
  meanings: string[];
  example: string | null;
  exampleKo: string | null;
  level: string | null;
  pos: string | null;
};

/** Shrinks a single long word step by step; phrases wrap onto two lines instead. */
function FitWord({ text, sizes, as: Tag = "h1", style }: { text: string; sizes: number[]; as?: "h1" | "h2"; style?: React.CSSProperties }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const isPhrase = /\s/.test(text.trim());
  const [size, setSize] = useState(sizes[0]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || isPhrase) return setSize(sizes[0]);
    for (const s of sizes) {
      el.style.fontSize = `${s}px`;
      if (el.scrollWidth <= el.clientWidth + 1) return setSize(s);
    }
    setSize(sizes[sizes.length - 1]);
  }, [text, sizes, isPhrase]);
  return (
    <Tag
      ref={ref}
      lang="en"
      style={{
        margin: 0,
        fontFamily: "var(--serif)",
        fontWeight: 900,
        fontSize: size,
        lineHeight: isPhrase ? 1.02 : 1.05,
        letterSpacing: -0.5,
        width: "100%",
        whiteSpace: isPhrase ? "normal" : "nowrap",
        overflowWrap: "normal",
        textWrap: "balance",
        hyphens: "manual",
        ...style,
      }}
    >
      {text}
    </Tag>
  );
}

function Header({ position, total, onClose, hint }: { position: number; total: number; onClose?: () => void; hint?: { on: boolean; toggle: () => void } }) {
  const count = (
    <span style={{ fontSize: 14, fontWeight: 800, ...(hint ? { position: "absolute", left: "50%", transform: "translateX(-50%)" } : {}) }}>
      {position}
      <span style={{ color: "#a3968c", fontWeight: 600 }}> / {total}</span>
    </span>
  );
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", height: 24 }}>
      {hint && (
        <button
          type="button"
          aria-label="Show hint: number of letters"
          aria-pressed={hint.on}
          // Keep the keyboard open: don't take focus away from the answer field.
          onMouseDown={(e) => e.preventDefault()}
          onClick={hint.toggle}
          style={{ height: 32, margin: "-4px 0 -4px -6px", padding: "0 10px 0 8px", display: "flex", alignItems: "center", gap: 5, border: "none", borderRadius: 999, background: hint.on ? "#D9C8B4" : "none", color: "#2B2523", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18h6" />
            <path d="M10 21h4" />
            <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z" />
          </svg>
          Hint
        </button>
      )}
      {count}
      {onClose && (
        <button type="button" aria-label="Close" onClick={onClose} style={{ width: 44, height: 44, margin: "-10px -10px -10px 0", display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "none", padding: 0, cursor: "pointer" }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M6 6 L18 18" />
            <path d="M18 6 L6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}

function Confetti() {
  const colors = ["#DDA5AC", "#6E9A5F", "#E8C25A", "#EA6331", "#7FA6C2"];
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 5 }}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className="confetti" style={{ left: `${8 + i * 9}%`, background: colors[i % colors.length], animationDelay: `${(i * 0.37) % 0.75}s`, rotate: `${i * 37}deg` }} />
      ))}
    </div>
  );
}

function Highlight({ text, word }: { text: string; word: string }) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span style={{ background: "#E0B5BA", padding: "0 3px" }}>{text.slice(i, i + word.length)}</span>
      {text.slice(i + word.length)}
    </>
  );
}

/** One dot per letter, a gap between words: "pay back" → ●●● ●●●● */
function HintDots({ groups }: { groups: number[] }) {
  const label = groups.length > 1 ? `Hint: ${groups.length} words, ${groups.join(" and ")} letters` : `Hint: ${groups[0]} letters`;
  return (
    <span role="img" aria-label={label} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 16, rowGap: 8, marginTop: 6 }}>
      {groups.map((n, i) => (
        <span key={i} style={{ display: "flex", gap: 6 }}>
          {Array.from({ length: n }, (_, j) => (
            <span key={j} style={{ width: 11, height: 11, borderRadius: 999, background: "#BFAA92" }} />
          ))}
        </span>
      ))}
    </span>
  );
}

/** KO→EN front: the Korean meanings, smaller when long. */
function MeaningPrompt({ text }: { text: string }) {
  const n = [...text].length;
  const size = n <= 9 ? 40 : n <= 14 ? 34 : n <= 24 ? 28 : 24;
  return (
    <h1 lang="ko" style={{ margin: 0, fontWeight: 800, fontSize: size, lineHeight: 1.25, letterSpacing: -0.5, wordBreak: "keep-all", textWrap: "balance", width: "100%" }}>
      {text}
    </h1>
  );
}

/** The first card arrives already rendered (see page.tsx); later cards load here. */
export default function StudyClient({ dir, initial }: { dir: Dir; initial: StudyView }) {
  const router = useRouter();
  const koen = dir === "koen";
  const [hintOn, setHintOn] = useState(false);
  const [other, setOther] = useState<string | null>(null);
  const [s, setS] = useState<StudyState | null>(initial);
  // Next card: the egg loader shows only if the wait is noticeable (design ⑨).
  const [waiting, setWaiting] = useState(false);
  const showLoader = useDelayedFlag(waiting);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [exit, setExit] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const d: StudyState = await fetch(`/api/study?dir=${dir}`, { cache: "no-store" }).then((r) => r.json());
    if (d.state === "none") return router.replace("/");
    setS(d);
    setResult(null);
    setAnswer("");
    setHintOn(false);
    setOther(null);
  }, [router, dir]);

  async function submit() {
    if (!s || s.state !== "card" || !answer.trim() || busy) return;
    setBusy(true);
    const r = await fetch("/api/study/answer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: s.card.id, answer, dir }) }).then((r) => r.json());
    setBusy(false);
    // Same meaning, different word: not wrong — say so and let them try again (Pass stays).
    if (r.other) {
      setOther(r.other);
      inputRef.current?.focus();
      return;
    }
    inputRef.current?.blur();
    setResult({ ...r, answer: answer.trim() });
  }
  async function commit(outcome: "done" | "review") {
    if (!s || s.state !== "card" || busy) return;
    setBusy(true);
    setWaiting(true);
    await fetch("/api/study/commit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: s.card.id, outcome, dir }) });
    await load();
    setWaiting(false);
    setBusy(false);
  }
  async function finish(to: string) {
    await fetch("/api/study/finish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ dir }) });
    router.replace(to);
  }

  if (!s) return <main className="screen"><Grain /></main>;

  if (showLoader) {
    const pos = s.state === "card" ? s.position + (result ? 1 : 0) : 0;
    const tot = s.state === "card" || s.state === "finished" ? s.total : 0;
    return (
      <main className="screen">
        <Grain />
        <Frame />
        <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "30px 32px 40px", minHeight: 0 }}>
          <Header position={Math.min(pos, tot)} total={tot} onClose={() => router.replace("/")} />
          <div style={{ margin: "auto 0", display: "flex", justifyContent: "center" }}>
            <EggLoader label="Loading the next card" />
          </div>
        </div>
      </main>
    );
  }

  if (s.state === "finished")
    return (
      <main className="screen">
        <Grain />
        <Frame />
        <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "30px 32px 40px", minHeight: 0 }}>
          <Header position={s.total} total={s.total} />
          <div className="lane" style={{ marginTop: "auto", height: 130, marginLeft: -17, marginRight: -17 }}>
            <div className="walker hop-a" style={{ left: 80 }}>
              <Bird kind="egg" flip width={80} />
            </div>
            <div className="walker hop-b" style={{ right: 60 }}>
              <Bird kind="ibis" width={120} />
            </div>
          </div>
          <div style={{ marginTop: 32, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center" }}>
            <span className="label">SET COMPLETE</span>
            <h1 className="big" style={{ fontSize: 32, lineHeight: 1.1, whiteSpace: "nowrap" }}>All done for today</h1>
            <p style={{ margin: "4px 0 0", fontSize: 15, lineHeight: 1.5, color: "#5a4e48" }}>
              {s.total} words · {s.done} done · {s.review} to review
            </p>
          </div>
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
            <CrayonButton fill="#DDA5AC" large onClick={() => finish("/")}>Finish</CrayonButton>
            <CrayonButton shadow={false} onClick={() => finish("/records")}>See records</CrayonButton>
          </div>
        </div>
      </main>
    );

  if (s.state !== "card") return <main className="screen"><Grain /></main>;
  const { card, position, total } = s;

  if (result) {
    const ok = result.correct;
    const accent = ok ? "#6E9A5F" : "#EA6331";
    const solo = !ok && !card.next;
    return (
      <main className="screen">
        <Grain />
        <Frame color={accent} />
        {ok && <Confetti />}
        <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "30px 32px 40px", minHeight: 0 }}>
          <Header position={position} total={total} onClose={() => setExit(true)} />
          {/* Birds sit on a layer under the text; long content scrolls over them */}
          <div style={{ position: "relative", flexGrow: 1, minHeight: 0, display: "flex", flexDirection: "column", marginTop: 20 }}>
            <div className="lane" style={{ position: "absolute", left: -17, right: -17, bottom: 0, height: 120, zIndex: 0, pointerEvents: "none" }}>
              {ok && (
                <div className="walker walk-lr" style={{ animationIterationCount: "infinite" }}>
                  <Bird kind={card.stage} flip width={card.stage === "egg" ? 80 : 112} />
                </div>
              )}
              {!ok && !solo && (
                <>
                  <div className="walker" style={{ left: 40 }}>
                    <div className="nod-r"><Bird kind={card.stage} flip width={card.stage === "egg" ? 76 : 120} /></div>
                  </div>
                  <div className="walker" style={{ right: 40 }}>
                    <div className="nod-l"><Bird kind={card.next!} width={120} /></div>
                  </div>
                </>
              )}
              {solo && (
                <>
                  <div aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
                    <span className="ha" style={{ left: 96, top: 30, fontSize: 22, ["--r" as string]: "-8deg", animationDelay: ".2s" }}>HA</span>
                    <span className="ha" style={{ left: 58, top: 10, fontSize: 26, ["--r" as string]: "6deg", animationDelay: ".68s" }}>HA</span>
                    <span className="ha" style={{ left: 22, top: 38, fontSize: 30, ["--r" as string]: "-12deg", animationDelay: "1.16s" }}>HA!</span>
                  </div>
                  <div className="walker" style={{ left: "50%", marginLeft: -66 }}>
                    <Bird kind="kookaburra" width={132} />
                  </div>
                </>
              )}
            </div>

            <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 20, minHeight: 0, overflowY: "auto" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 14px", borderRadius: 12, background: "#E4D9CB" }}>
                <span style={{ flex: 1, minWidth: 0, fontSize: 15 }}>
                  <span style={{ color: "#5a4e48" }}>Your answer :</span> <b style={{ fontWeight: 700 }}>{result.answer}</b>
                </span>
                <svg role="img" aria-label={ok ? "Correct" : "Wrong"} viewBox="0 0 24 24" width="22" height="22" style={{ flexShrink: 0 }} fill="none" stroke={ok ? "#6E9A5F" : "#a8401c"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  {ok ? <path d="M7.5 12.5l3 3 6-6.5" /> : (<><path d="M12 7v6" /><circle cx="12" cy="16.6" r="0.6" fill="#a8401c" /></>)}
                </svg>
              </div>
              <FitWord text={result.word} sizes={[50, 42, 36, 30]} />
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(result.pos || result.level) && (
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    {result.pos && <span style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontWeight: 600, fontSize: 15, color: "#5a4e48" }}>{result.pos}</span>}
                    {result.level && <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: 0.4, color: "#5a4e48" }}>{result.pos ? "· " : ""}{result.level}</span>}
                  </div>
                )}
                <ol style={{ margin: 0, paddingLeft: 26, display: "flex", flexDirection: "column", gap: 4, fontSize: 20, fontWeight: 600, lineHeight: 1.35 }}>
                  {result.meanings.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ol>
              </div>
              {result.example && (
                <>
                  <div aria-hidden="true" style={{ height: 2, borderRadius: 2, background: "#E2D6C7", flexShrink: 0 }} />
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: 0.6, color: "#5a4e48" }}>EXAMPLE</span>
                    <p lang="en" style={{ margin: 0, fontFamily: "var(--serif)", fontWeight: 600, fontSize: 17, lineHeight: 1.45 }}>
                      <Highlight text={result.example} word={result.word} />
                    </p>
                    {result.exampleKo && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "#5a4e48" }}>{result.exampleKo}</p>}
                  </div>
                </>
              )}
            </div>

          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            {ok ? (
              <>
                <div style={{ flex: 1 }}>
                  <CrayonButton onClick={() => commit("review")} disabled={busy}>Repeat</CrayonButton>
                </div>
                <div style={{ flex: 1.4 }}>
                  <CrayonButton fill="#6E9A5F" onClick={() => commit("done")} disabled={busy} style={{ fontSize: 22 }}>Next</CrayonButton>
                </div>
              </>
            ) : (
              <CrayonButton fill="#EA6331" onClick={() => commit("review")} disabled={busy} style={{ fontSize: 22 }}>Next</CrayonButton>
            )}
          </div>
        </div>
        {exit && <ExitSheet position={position} total={total} onKeep={() => setExit(false)} />}
      </main>
    );
  }

  return (
    <main className="screen">
      <Grain />
      <Frame />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "30px 32px 40px", minHeight: 0 }}>
        <Header position={position} total={total} onClose={() => setExit(true)} hint={koen && card.hint ? { on: hintOn, toggle: () => setHintOn((v) => !v) } : undefined} />
        <div style={{ position: "relative", zIndex: 1, marginTop: "auto", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center", flexShrink: 0 }}>
          {koen ? <MeaningPrompt text={card.prompt} /> : <FitWord text={card.prompt} sizes={[58, 48, 40, 34]} />}
          {koen && hintOn && card.hint && <HintDots groups={card.hint} />}
        </div>
        <div className="lane front-lane" style={{ height: 130, margin: "40px -17px 0", top: 32, flexShrink: 1, minHeight: 0, zIndex: 0, pointerEvents: "none" }}>
          <div className="walker walk-rl">
            <Bird kind={card.stage} width={card.stage === "egg" ? 92 : 124} />
          </div>
        </div>
        <form
          className="kb-lift"
          style={{ position: "relative", zIndex: 1, display: "flex", flexWrap: "wrap", gap: 10, marginTop: "auto", paddingTop: 16, ["--kb-gap" as string]: "24px" }}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {other && (
            <div role="status" style={{ flexBasis: "100%", marginBottom: 4, display: "flex", gap: 10, alignItems: "flex-start", padding: "12px 14px", borderRadius: 14, background: "#f7f0e7", border: "2px solid #BFAA92" }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{ flexShrink: 0, marginTop: 1 }} fill="none" stroke="#5a4e48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 11v6" />
                <circle cx="12" cy="7.5" r="0.6" fill="#5a4e48" />
              </svg>
              <span style={{ fontSize: 14, lineHeight: 1.45, textAlign: "left" }}>
                <b lang="en" style={{ fontFamily: "var(--serif)", fontWeight: 800 }}>{other}</b> means this too, but this card is a different word. Try again.
              </span>
            </div>
          )}
          <label htmlFor="answer" className="sr-only">Your answer</label>
          <input
            ref={inputRef}
            id="answer"
            type="text"
            lang={koen ? "en" : "ko"}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={koen ? "Type the word" : "Type the meaning"}
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setOther(null);
            }}
            className="answer-input"
            style={{ flex: 1, minWidth: 0, height: 64, border: "2.5px solid #2B2523", borderRadius: 16, background: "#f7f0e7", padding: "0 18px", fontSize: 18 }}
          />
          <div style={{ width: 64, flexShrink: 0 }}>
            <CrayonButton type="submit" fill="#DDA5AC" ariaLabel="Submit" disabled={busy || !answer.trim()} style={{ height: 64, padding: 0 }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12 H19" />
                <path d="M13 6 L19 12 L13 18" />
              </svg>
            </CrayonButton>
          </div>
        </form>
      </div>
      {exit && <ExitSheet position={position} total={total} onKeep={() => setExit(false)} />}
    </main>
  );
}

function ExitSheet({ position, total, onKeep }: { position: number; total: number; onKeep: () => void }) {
  const router = useRouter();
  return (
    <>
      <div className="scrim" onClick={onKeep} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="exitTitle" style={{ background: "#F4EDE4", border: "3px solid #2B2523", borderBottom: "none" }}>
        <span className="grip" aria-hidden="true" />
        <h2 id="exitTitle" className="big" style={{ fontSize: 26, marginTop: 8 }}>Stop studying?</h2>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "#5a4e48" }}>
          Your progress is saved. Next time you’ll pick up at card {position} of {total}.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
          <CrayonButton fill="#DDA5AC" onClick={onKeep}>Keep going</CrayonButton>
          <CrayonButton shadow={false} onClick={() => router.replace("/")}>Stop for now</CrayonButton>
        </div>
      </div>
    </>
  );
}
