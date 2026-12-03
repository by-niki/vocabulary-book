import { NextResponse } from "next/server";
import { getRecords } from "../../../lib/logic";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getRecords());
}
