import { NextResponse } from "next/server";
import { DIRS, ensureSet, getWords, prettyDate, type Dir } from "../../../lib/logic";

export const dynamic = "force-dynamic";

export type DirHome = { state: "caughtup" | "next" | "resume" | "finished"; total?: number; left?: number };

async function dirHome(d: Dir): Promise<DirHome> {
  const set = await ensureSet(d);
  if (!set) return { state: "caughtup" };
  const left = set.ids.length - set.index;
  if (left <= 0) return { state: "finished" };
  return { state: set.index > 0 ? "resume" : "next", total: set.ids.length, left };
}

export async function GET() {
  const words = await getWords();
  const date = prettyDate();
  if (Object.keys(words).length === 0) return NextResponse.json({ state: "empty", date });
  const [enko, koen] = await Promise.all(DIRS.map(dirHome));
  return NextResponse.json({ state: "ready", date, enko, koen });
}
