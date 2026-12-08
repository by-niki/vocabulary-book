"use client";

import { useRef, useState } from "react";
import { Bird, CrayonButton, Grain } from "../../components/ui";
import type { Profile } from "../../lib/profiles";

const MAX = 6;

export default function ProfilesClient({ initial }: { initial: Profile[] }) {
  const [profiles, setProfiles] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function pick(id: string) {
    if (busy) return;
    setBusy(id);
    const res = await fetch("/api/profiles/select", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
    if (res.ok) window.location.href = "/";
    else setBusy(null);
  }

  async function add() {
    if (!name.trim() || busy) return;
    setBusy("new");
    const res = await fetch("/api/profiles", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
    setBusy(null);
    if (!res.ok) return;
    const { profile } = await res.json();
    setProfiles((p) => [...p, profile]);
    setName("");
    setAdding(false);
  }

  return (
    <main className="screen fit-visible">
      <Grain />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 24, padding: "46px 24px 24px", minHeight: 0, overflowY: "auto" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="label">IELTS WORDS</span>
          <h1 className="big" style={{ fontSize: 40 }}>Who’s studying?</h1>
        </div>

        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          {profiles.map((p) => (
            <li key={p.id}>
              <CrayonButton onClick={() => pick(p.id)} disabled={!!busy} style={{ height: 76, justifyContent: "flex-start", gap: 16, padding: "0 20px", fontSize: 22 }}>
                <span style={{ position: "relative", width: 52, display: "flex", justifyContent: "center" }}>
                  <Bird kind={p.bird} width={p.bird === "ibis" ? 44 : 52} />
                </span>
                <span style={{ position: "relative" }}>{busy === p.id ? "Opening…" : p.name}</span>
              </CrayonButton>
            </li>
          ))}
        </ul>

        {profiles.length < MAX &&
          (adding ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                add();
              }}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <label htmlFor="pname" className="label">NEW PROFILE</label>
              <input
                ref={input}
                id="pname"
                autoFocus
                maxLength={20}
                value={name}
                placeholder="Name"
                onChange={(e) => setName(e.target.value)}
                style={{ height: 56, padding: "0 18px", fontSize: 18, fontWeight: 600, border: "2.5px solid #2B2523", borderRadius: 15, background: "#f7f0e7", color: "#2B2523", outline: "none" }}
              />
              <div style={{ display: "flex", gap: 10 }}>
                <CrayonButton shadow={false} onClick={() => { setAdding(false); setName(""); }} style={{ height: 52, fontSize: 17 }}>
                  Cancel
                </CrayonButton>
                <CrayonButton type="submit" fill="#DDA5AC" disabled={!name.trim() || !!busy} style={{ height: 52, fontSize: 17 }}>
                  {busy === "new" ? "Adding…" : "Add"}
                </CrayonButton>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              style={{ position: "relative", height: 64, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 17, fontWeight: 700, color: "#5a4e48", background: "none", border: "none", cursor: "pointer" }}
            >
              <svg aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
                <rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="15" fill="none" stroke="#BFAA92" strokeWidth="2" strokeDasharray="9 7" filter="url(#crayonBtn)" />
              </svg>
              <span style={{ position: "relative", fontSize: 22, lineHeight: 1 }}>+</span>
              <span style={{ position: "relative" }}>Add profile</span>
            </button>
          ))}
      </div>
    </main>
  );
}
