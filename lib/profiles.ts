import { cookies } from "next/headers";
import { getJSON, setJSON } from "./store";
import type { BirdKey } from "./birds";

// Profiles share one PIN (like Netflix profiles). Each profile has its own words,
// records and sets. The first profile, "main", keeps the original un-prefixed keys,
// so the data from before profiles needed no migration.
export const PROFILE_COOKIE = "iw_profile";
export const MAIN = "main";
const LIST_KEY = "profiles";

export type Profile = { id: string; name: string; bird: BirdKey };
const BIRD_CYCLE: BirdKey[] = ["ibis", "cockatoo", "kookaburra", "magpie", "gull"];

export async function getProfiles(): Promise<Profile[]> {
  const list = await getJSON<Profile[]>(LIST_KEY);
  return list && list.length ? list : [{ id: MAIN, name: "Niki", bird: "ibis" }];
}

export async function addProfile(rawName: string): Promise<Profile | null> {
  const name = rawName.trim().slice(0, 20);
  if (!name) return null;
  const list = await getProfiles();
  if (list.length >= 6) return null;
  const id = Math.random().toString(36).slice(2, 10);
  const profile: Profile = { id, name, bird: BIRD_CYCLE[list.length % BIRD_CYCLE.length] };
  await setJSON(LIST_KEY, [...list, profile]);
  return profile;
}

export async function currentProfileId(): Promise<string> {
  return (await cookies()).get(PROFILE_COOKIE)?.value || MAIN;
}

export async function currentProfile(): Promise<Profile> {
  const [id, list] = await Promise.all([currentProfileId(), getProfiles()]);
  return list.find((p) => p.id === id) ?? list[0];
}

export async function profilePrefix(): Promise<string> {
  const id = await currentProfileId();
  return id === MAIN ? "" : `u:${id}:`;
}
