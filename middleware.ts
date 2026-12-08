import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, expectedToken } from "./lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/login" || pathname === "/api/login") return NextResponse.next();
  const ok = req.cookies.get(COOKIE)?.value === (await expectedToken());
  if (!ok) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    return NextResponse.redirect(new URL("/login", req.url));
  }
  // Signed in but no profile picked yet → pick one first.
  if (pathname === "/profiles" || pathname.startsWith("/api/profiles")) return NextResponse.next();
  if (req.cookies.get("iw_profile")?.value) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "no-profile" }, { status: 401 });
  return NextResponse.redirect(new URL("/profiles", req.url));
}

export const config = {
  matcher: ["/((?!_next/|favicon|icon|apple-icon|manifest).*)"],
};
