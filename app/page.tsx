import { redirect } from "next/navigation";
import { STAGES } from "../lib/stages";
import type { BirdKey } from "../lib/birds";
import { homeView } from "../lib/views";
import HomeClient from "./home-client";

export const dynamic = "force-dynamic";

function pickTwo(): [BirdKey, BirdKey] {
  const pool = [...STAGES];
  const a = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const b = pool[Math.floor(Math.random() * pool.length)];
  return [a, b];
}

export default async function HomePage() {
  const data = await homeView();
  // A finished set that was never closed goes straight to its summary.
  if (data.state === "ready") {
    if (data.enko.state === "finished") redirect("/study?dir=enko");
    if (data.koen.state === "finished") redirect("/study?dir=koen");
  }
  return <HomeClient data={data} birds={pickTwo()} />;
}
