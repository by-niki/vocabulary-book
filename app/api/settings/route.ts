import { NextResponse } from "next/server";
import { getSettings, setSettings } from "../../../lib/logic";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getSettings());
}
export async function POST(req: Request) {
  const { perSet } = await req.json();
  const n = Math.max(5, Math.min(50, Math.round(Number(perSet) || 20)));
  await setSettings({ perSet: n });
  return NextResponse.json({ perSet: n });
}
