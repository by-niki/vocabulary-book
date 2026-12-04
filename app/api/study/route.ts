import { NextResponse } from "next/server";
import { asDir } from "../../../lib/logic";
import { studyView } from "../../../lib/views";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return NextResponse.json(await studyView(asDir(new URL(req.url).searchParams.get("dir"))));
}
