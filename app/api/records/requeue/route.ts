import { NextResponse } from "next/server";
import { requeue, undoRequeue } from "../../../../lib/logic";

export async function POST(req: Request) {
  const { id, undo } = await req.json();
  if (undo) await undoRequeue(String(id));
  else await requeue(String(id));
  return NextResponse.json({ ok: true });
}
