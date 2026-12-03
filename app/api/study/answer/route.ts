import { NextResponse } from "next/server";
import { getWords, grade, splitMeanings } from "../../../../lib/logic";

export async function POST(req: Request) {
  const { id, answer } = await req.json();
  const w = (await getWords())[id];
  if (!w) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({
    correct: grade(String(answer ?? ""), w.meaning),
    word: w.word,
    meanings: splitMeanings(w.meaning),
    example: w.example ?? null,
    exampleKo: w.exampleKo ?? null,
    level: w.level ?? null,
    pos: w.pos ?? null,
  });
}
