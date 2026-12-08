import { myView } from "../../lib/views";
import { currentProfile } from "../../lib/profiles";
import MyClient from "./my-client";

export const dynamic = "force-dynamic";

export default async function MyPage() {
  const [{ uploads, perSet }, profile] = await Promise.all([myView(), currentProfile()]);
  return <MyClient initial={{ uploads, perSet, profile: profile.name }} />;
}
