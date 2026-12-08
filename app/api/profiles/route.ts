import { NextResponse } from "next/server";
import { addProfile, getProfiles } from "../../../lib/profiles";

export async function GET() {
  return NextResponse.json({ profiles: await getProfiles() });
}

export async function POST(req: Request) {
  const { name } = await req.json().catch(() => ({ name: "" }));
  const profile = await addProfile(String(name ?? ""));
  if (!profile) return NextResponse.json({ ok: false }, { status: 400 });
  return NextResponse.json({ ok: true, profile });
}
