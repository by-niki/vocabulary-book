import { NextResponse } from "next/server";
import { asDir, getWords, grade, gradeWord, otherWordWithSameMeaning, splitMeanings } from "../../../../lib/logic";

export async function POST(req: Request) {
  const { id, answer, dir: rawDir } = await req.json();
  const dir = asDir(rawDir);
  const words = await getWords();
  const w = words[id];
  if (!w) return NextResponse.json({ error: "not found" }, { status: 404 });
  const input = String(answer ?? "");
  const correct = dir === "koen" ? gradeWord(input, w.word) : grade(input, w.meaning);
  // KO→EN: another word from the bank with the same meaning isn't wrong, it's just not this card.
  if (dir === "koen" && !correct) {
    const other = otherWordWithSameMeaning(input, w, words);
    if (other) return NextResponse.json({ other });
  }
  return NextResponse.json({
    correct,
    word: w.word,
    meanings: splitMeanings(w.meaning),
    example: w.example ?? null,
    exampleKo: w.exampleKo ?? null,
    level: w.level ?? null,
    pos: w.pos ?? null,
  });
}
