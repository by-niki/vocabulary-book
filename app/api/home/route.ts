import { NextResponse } from "next/server";
import { homeView } from "../../../lib/views";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await homeView());
}
