import { NextResponse } from "next/server";
import { asDir, finishSet } from "../../../../lib/logic";

export async function POST(req: Request) {
  const { dir } = await req.json().catch(() => ({ dir: "enko" }));
  await finishSet(asDir(dir));
  return NextResponse.json({ ok: true });
}
