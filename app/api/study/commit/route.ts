import { NextResponse } from "next/server";
import { commit } from "../../../../lib/logic";

export async function POST(req: Request) {
  const { id, outcome } = await req.json();
  if (outcome !== "done" && outcome !== "review") return NextResponse.json({ error: "bad outcome" }, { status: 400 });
  await commit(String(id), outcome);
  return NextResponse.json({ ok: true });
}
