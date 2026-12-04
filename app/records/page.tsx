import { recordsView } from "../../lib/views";
import RecordsClient from "./records-client";

export const dynamic = "force-dynamic";

export default async function RecordsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [initial, sp] = await Promise.all([recordsView(), searchParams]);
  return <RecordsClient initial={initial} initialTab={sp.tab === "review" ? "review" : "done"} />;
}
