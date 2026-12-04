import { myView } from "../../lib/views";
import MyClient from "./my-client";

export const dynamic = "force-dynamic";

export default async function MyPage() {
  const { uploads, perSet } = await myView();
  return <MyClient initial={{ uploads, perSet }} />;
}
