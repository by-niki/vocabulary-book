import { recordsView } from "../../../lib/views";
import ListClient from "./list-client";

export const dynamic = "force-dynamic";

export default async function Page() {
  return <ListClient initial={await recordsView()} />;
}
