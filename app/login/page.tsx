"use client";

import { useRef, useState } from "react";
import { Bird, CrayonButton, Grain } from "../../components/ui";

export default function LoginPage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function submit(value = code) {
    if (value.length !== 4 || busy) return;
    setBusy(true);
    const res = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: value }) });
    setBusy(false);
    if (res.ok) {
      window.location.href = "/";
    } else {
      setError(true);
      setCode("");
      input.current?.focus();
    }
  }

  return (
    <main className="screen">
      <Grain />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "30px 24px 20px", minHeight: 0 }}>
        <div className="lane" style={{ height: 150, margin: "16px -24px 0", flexShrink: 1, minHeight: 0 }}>
          <div className="walker" style={{ left: 92 }}>
            <Bird kind="egg" flip width={80} />
          </div>
          <div className="walker pace" style={{ right: 70 }}>
            <Bird kind="ibis" width={120} />
          </div>
        </div>
        <div style={{ marginTop: 38, display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="label">IELTS WORDS</span>
          <h1 className="big" style={{ fontSize: 44 }}>Welcome back</h1>
        </div>

        <form
          className="kb-lift"
          style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 12, paddingTop: 24, ["--kb-gap" as string]: "8px" }}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div style={{ position: "relative" }} onClick={() => input.current?.focus()}>
            <label htmlFor="pin" className="sr-only">4-digit password</label>
            <input
              ref={input}
              id="pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="current-password"
              maxLength={4}
              value={code}
              aria-invalid={error || undefined}
              aria-describedby={error ? "pinErr" : undefined}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                setCode(v);
                if (error) setError(false);
                if (v.length === 4) submit(v);
              }}
              style={{ position: "absolute", inset: 0, opacity: 0, width: "100%", height: "100%", fontSize: 16 }}
            />
            <div aria-hidden="true" style={{ display: "flex", justifyContent: "center", gap: 14 }}>
              {[0, 1, 2, 3].map((i) => {
                const active = focused && i === code.length;
                return (
                  <span
                    key={i}
                    style={{
                      width: 64,
                      height: 64,
                      border: `2.5px solid ${error ? "#EA6331" : active ? "#DDA5AC" : "#2B2523"}`,
                      borderRadius: 16,
                      background: "#f7f0e7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: active ? "0 0 0 4px rgba(221,165,172,0.35)" : undefined,
                    }}
                  >
                    {i < code.length && <span style={{ width: 14, height: 14, borderRadius: 999, background: "#2B2523" }} />}
                  </span>
                );
              })}
            </div>
          </div>
          {error && (
            <p id="pinErr" role="alert" style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#a8401c", textAlign: "center" }}>
              Wrong password. Try again.
            </p>
          )}
          <CrayonButton type="submit" fill="#DDA5AC" large disabled={code.length !== 4 || busy}>
            Enter
          </CrayonButton>
        </form>
      </div>
    </main>
  );
}
