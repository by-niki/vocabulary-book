import { NextResponse } from "next/server";
import { ensureSet, getWords, prettyDate } from "../../../lib/logic";

export const dynamic = "force-dynamic";

export async function GET() {
  const words = await getWords();
  const date = prettyDate();
  if (Object.keys(words).length === 0) return NextResponse.json({ state: "empty", date });
  const set = await ensureSet();
  if (!set) return NextResponse.json({ state: "caughtup", date });
  const left = set.ids.length - set.index;
  if (left <= 0) return NextResponse.json({ state: "finished", date });
  return NextResponse.json({ state: set.index > 0 ? "resume" : "next", total: set.ids.length, left, date });
}
