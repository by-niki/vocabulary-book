import { NextResponse } from "next/server";
import { COOKIE, expectedToken, pin } from "../../../lib/auth";

export async function POST(req: Request) {
  const { code } = await req.json().catch(() => ({ code: "" }));
  if (String(code) !== pin()) return NextResponse.json({ ok: false }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await expectedToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
