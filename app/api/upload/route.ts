import { NextResponse } from "next/server";
import { addWords, getUploads, getWords, type Row } from "../../../lib/logic";

export async function POST(req: Request) {
  const { file, rows } = (await req.json()) as { file: string; rows: Row[] };
  if (!Array.isArray(rows) || rows.length === 0) return NextResponse.json({ error: "empty" }, { status: 400 });
  return NextResponse.json(await addWords(String(file || "upload"), rows.slice(0, 5000)));
}

export async function GET() {
  const [uploads, words] = await Promise.all([getUploads(), getWords()]);
  return NextResponse.json({ uploads, total: Object.keys(words ?? {}).length });
}
