import { NextResponse } from "next/server";
import { asDir, ensureSet, getProg, getWords, letterGroups, splitMeanings, stageOf, nextStage } from "../../../lib/logic";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const dir = asDir(new URL(req.url).searchParams.get("dir"));
  const set = await ensureSet(dir);
  if (!set) return NextResponse.json({ state: "none" });
  const total = set.ids.length;
  if (set.index >= total) {
    const done = Object.values(set.results).filter((r) => r === "done").length;
    return NextResponse.json({ state: "finished", total, done, review: total - done });
  }
  const id = set.ids[set.index];
  const [words, prog] = await Promise.all([getWords(), getProg(dir)]);
  const w = words[id];
  const pass = prog[id]?.pass ?? 0;
  const stage = stageOf(pass);
  // EN→KO shows the word; KO→EN shows the meaning and offers a letter-count hint.
  const prompt = dir === "koen" ? (w ? splitMeanings(w.meaning).join(", ") : "?") : (w?.word ?? "?");
  return NextResponse.json({
    state: "card",
    position: set.index + 1,
    total,
    card: { id, prompt, stage, next: nextStage(stage), hint: dir === "koen" && w ? letterGroups(w.word) : null },
  });
}
