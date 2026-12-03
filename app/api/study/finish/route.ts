import { NextResponse } from "next/server";
import { finishSet } from "../../../../lib/logic";

export async function POST() {
  await finishSet();
  return NextResponse.json({ ok: true });
}
