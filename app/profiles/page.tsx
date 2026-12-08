import { getProfiles } from "../../lib/profiles";
import ProfilesClient from "./profiles-client";

export const dynamic = "force-dynamic";

export default async function ProfilesPage() {
  return <ProfilesClient initial={await getProfiles()} />;
}
