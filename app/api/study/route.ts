import { NextResponse } from "next/server";
import { ensureSet, getProg, getWords, stageOf, nextStage } from "../../../lib/logic";

export const dynamic = "force-dynamic";

export async function GET() {
  const set = await ensureSet();
  if (!set) return NextResponse.json({ state: "none" });
  const total = set.ids.length;
  if (set.index >= total) {
    const done = Object.values(set.results).filter((r) => r === "done").length;
    return NextResponse.json({ state: "finished", total, done, review: total - done });
  }
  const id = set.ids[set.index];
  const [words, prog] = await Promise.all([getWords(), getProg()]);
  const w = words[id];
  const pass = prog[id]?.pass ?? 0;
  const stage = stageOf(pass);
  return NextResponse.json({
    state: "card",
    position: set.index + 1,
    total,
    card: { id, word: w?.word ?? "?", stage, next: nextStage(stage) },
  });
}
