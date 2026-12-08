import { NextResponse } from "next/server";
import { getProfiles, PROFILE_COOKIE } from "../../../../lib/profiles";

export async function POST(req: Request) {
  const { id } = await req.json().catch(() => ({ id: "" }));
  const list = await getProfiles();
  if (!list.some((p) => p.id === id)) return NextResponse.json({ ok: false }, { status: 404 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PROFILE_COOKIE, String(id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
