import { redirect } from "next/navigation";
import { asDir } from "../../lib/logic";
import { studyView } from "../../lib/views";
import StudyClient from "./study-client";

export const dynamic = "force-dynamic";

export default async function StudyPage({ searchParams }: { searchParams: Promise<{ dir?: string }> }) {
  const dir = asDir((await searchParams).dir);
  const initial = await studyView(dir);
  if (initial.state === "none") redirect("/");
  return <StudyClient dir={dir} initial={initial} />;
}
