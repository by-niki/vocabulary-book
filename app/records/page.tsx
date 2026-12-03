import { GNB, Grain } from "../../components/ui";

// Stage 2: Done archive, level chart and In review by bird.
export default function RecordsPage() {
  return (
    <main className="screen">
      <Grain />
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "30px 24px 20px" }}>
        <h1 className="big" style={{ fontSize: 26 }}>Records</h1>
        <p style={{ margin: "auto", color: "#5a4e48", fontSize: 15 }}>Coming in the next update.</p>
      </div>
      <GNB />
    </main>
  );
}
