import { NextResponse } from "next/server";
import { addWords, getUploads, type Row } from "../../../lib/logic";

export async function POST(req: Request) {
  const { file, rows } = (await req.json()) as { file: string; rows: Row[] };
  if (!Array.isArray(rows) || rows.length === 0) return NextResponse.json({ error: "empty" }, { status: 400 });
  return NextResponse.json(await addWords(String(file || "upload"), rows.slice(0, 5000)));
}

export async function GET() {
  return NextResponse.json({ uploads: await getUploads() });
}
