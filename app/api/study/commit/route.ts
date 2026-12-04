import { NextResponse } from "next/server";
import { asDir, commit } from "../../../../lib/logic";

export async function POST(req: Request) {
  const { id, outcome, dir } = await req.json();
  if (outcome !== "done" && outcome !== "review") return NextResponse.json({ error: "bad outcome" }, { status: 400 });
  await commit(asDir(dir), String(id), outcome);
  return NextResponse.json({ ok: true });
}
