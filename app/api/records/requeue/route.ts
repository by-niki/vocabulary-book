import { NextResponse } from "next/server";
import { asDir, requeue, undoRequeue } from "../../../../lib/logic";

export async function POST(req: Request) {
  const { id, undo, dir } = await req.json();
  if (undo) await undoRequeue(asDir(dir), String(id));
  else await requeue(asDir(dir), String(id));
  return NextResponse.json({ ok: true });
}
